import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

import {
  DriveLockState,
  decodeBase64Utf8Json,
  embedLocksIntoRecordsMeta,
  extractLocksFromManifestPayload,
  normalizeLockState,
  type ManifestLockPayloadLike,
} from './src/utils/nqasLogic';

const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

const POINTER_FILE = path.resolve(process.cwd(), '.drive-manifest-pointer.json');
const memoryFileBufferCache = new Map<
  string,
  { buffer: Buffer; mimeType: string; fileName: string }
>();

export interface DriveSyncedFileMeta {
  id: string;
  driveFileId: string;
  pointId: string;
  recordNo: string;
  rrNo: string;
  name: string;
  mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
  sizeBytes: number;
  uploadedAt: string;
  storageLocation: 'cloud-drive';
  remoteUrl?: string;
}

export interface DriveManifestState {
  version: number;
  updatedAt: string;
  filesByPoint: Record<string, DriveSyncedFileMeta[]>;
  deletedFileIds?: string[];
  pointNotes?: Record<string, string>;
  recordsMeta: Record<string, Record<string, unknown>>;
  lockedPoints?: Record<string, boolean>;
  lockedRecords?: Record<string, boolean>;
  lockedFileIds?: Record<string, boolean>;
}

function readPointerManifestId(): string {
  try {
    if (fs.existsSync(POINTER_FILE)) {
      const raw = JSON.parse(fs.readFileSync(POINTER_FILE, 'utf-8'));
      if (raw && typeof raw.manifestFileId === 'string' && raw.manifestFileId.length > 5) {
        return raw.manifestFileId;
      }
    }
  } catch {
    // ignore pointer read errors
  }
  return '';
}

let currentManifestFileId: string = readPointerManifestId();
let hasHydratedFromDrive = false;
let activeMutations = 0;
let authoritativeServerState: DriveManifestState = {
  version: 1,
  updatedAt: '',
  filesByPoint: {},
  deletedFileIds: [],
  pointNotes: {},
  recordsMeta: {},
  lockedPoints: {},
  lockedRecords: {},
  lockedFileIds: {},
};

function persistPointerManifestId(): void {
  try {
    fs.writeFileSync(
      POINTER_FILE,
      JSON.stringify({
        manifestFileId: currentManifestFileId,
        updatedAt: authoritativeServerState.updatedAt || new Date().toISOString(),
      }),
      'utf-8'
    );
  } catch {
    // ignore pointer write errors
  }
}

function pruneMemoryCacheToActiveFiles(): void {
  const activeIds = new Set<string>();
  for (const pid of Object.keys(authoritativeServerState.filesByPoint || {})) {
    for (const item of authoritativeServerState.filesByPoint[pid] || []) {
      const fid = item.driveFileId || item.id;
      if (fid) activeIds.add(fid);
    }
  }
  for (const cachedId of memoryFileBufferCache.keys()) {
    if (!activeIds.has(cachedId)) {
      memoryFileBufferCache.delete(cachedId);
    }
  }
}

let inFlightManifestSync: Promise<void> | null = null;
let pendingManifestSync = false;

async function syncManifestToGoogleDrive(): Promise<void> {
  if (inFlightManifestSync) {
    pendingManifestSync = true;
    await inFlightManifestSync;
    if (!pendingManifestSync) return;
  }

  inFlightManifestSync = (async () => {
    try {
      do {
        pendingManifestSync = false;
        authoritativeServerState.updatedAt = new Date().toISOString();
        const cleanLocks: DriveLockState = normalizeLockState({
          lockedPoints: authoritativeServerState.lockedPoints,
          lockedRecords: authoritativeServerState.lockedRecords,
          lockedFileIds: authoritativeServerState.lockedFileIds,
        });
        authoritativeServerState.lockedPoints = cleanLocks.lockedPoints;
        authoritativeServerState.lockedRecords = cleanLocks.lockedRecords;
        authoritativeServerState.lockedFileIds = cleanLocks.lockedFileIds;
        authoritativeServerState.recordsMeta = embedLocksIntoRecordsMeta(
          authoritativeServerState.recordsMeta,
          cleanLocks
        );
        const snapshot: DriveManifestState = JSON.parse(
          JSON.stringify(authoritativeServerState)
        );
        const manifestJson = JSON.stringify(snapshot);
        const base64Data = Buffer.from(manifestJson, 'utf-8').toString('base64');
        const res = await fetch(HARDCODED_APPS_SCRIPT_URL, {
          method: 'POST',
          redirect: 'follow',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body: JSON.stringify({
            action: 'saveManifest',
            manifestJson,
            recordNo: 'NQAS_2026_SYNC_INDEX',
            rrNo: 'INDEX',
            fileName: '_NQAS_2026_DRIVE_MANIFEST.json',
            mimeType: 'application/json',
            base64Data,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as Record<string, unknown>;
          if (json && json.ok && typeof json.fileId === 'string' && json.fileId.length > 5) {
            currentManifestFileId = json.fileId;
            persistPointerManifestId();
          }
        }
      } while (pendingManifestSync);
    } catch {
      // ignore transient manifest upload errors
    } finally {
      inFlightManifestSync = null;
    }
  })();

  await inFlightManifestSync;
}

async function hydrateFromRemoteGoogleDriveOnce(preferredManifestId?: string): Promise<void> {
  if (activeMutations > 0 || inFlightManifestSync || pendingManifestSync) {
    return;
  }

  // 1. Always fetch authoritative live state from Google Apps Script `listNqasFiles`
  try {
    const scriptRes = await fetch(
      `${HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles&_t=${Date.now()}`,
      {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
      }
    );
    if (scriptRes.ok) {
      const scriptJson = (await scriptRes.json()) as {
        ok?: boolean;
        supportsListAndRead?: boolean;
        manifestFileId?: string;
        updatedAt?: string;
        filesByPoint?: Record<string, DriveSyncedFileMeta[]>;
        deletedFileIds?: string[];
        pointNotes?: Record<string, string>;
        recordsMeta?: DriveManifestState['recordsMeta'];
        lockedPoints?: Record<string, boolean>;
        lockedRecords?: Record<string, boolean>;
        lockedFileIds?: Record<string, boolean>;
      };
      if (
        scriptJson &&
        scriptJson.ok &&
        (scriptJson.supportsListAndRead || scriptJson.filesByPoint !== undefined)
      ) {
        if (activeMutations > 0 || inFlightManifestSync || pendingManifestSync) {
          return;
        }
        if (scriptJson.manifestFileId && scriptJson.manifestFileId.length > 5) {
          currentManifestFileId = scriptJson.manifestFileId;
        }

        const previousLocks: DriveLockState = hasHydratedFromDrive
          ? normalizeLockState({
              lockedPoints: authoritativeServerState.lockedPoints,
              lockedRecords: authoritativeServerState.lockedRecords,
              lockedFileIds: authoritativeServerState.lockedFileIds,
            })
          : normalizeLockState(undefined);

        let lockResolution = extractLocksFromManifestPayload(scriptJson, previousLocks);

        // Deployed older Apps Script `listNqasFiles` omits top-level lock fields;
        // recover directly from `_NQAS_2026_DRIVE_MANIFEST.json` via `getNqasFile` when needed.
        const manifestIdToRead =
          (scriptJson.manifestFileId && scriptJson.manifestFileId.length > 5
            ? scriptJson.manifestFileId
            : preferredManifestId && preferredManifestId.length > 5
            ? preferredManifestId
            : currentManifestFileId) || '';

        if (!lockResolution.hasAuthoritativeLocks && manifestIdToRead) {
          try {
            const manifestRes = await fetch(
              `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(
                manifestIdToRead
              )}&_t=${Date.now()}`,
              {
                method: 'GET',
                redirect: 'follow',
                cache: 'no-store',
              }
            );
            if (manifestRes.ok) {
              const manifestFileJson = (await manifestRes.json()) as {
                ok?: boolean;
                trashed?: boolean;
                base64Data?: string;
                dataUrl?: string;
              };
              if (manifestFileJson.ok && !manifestFileJson.trashed) {
                const decoded = decodeBase64Utf8Json(
                  manifestFileJson.base64Data || manifestFileJson.dataUrl || ''
                );
                if (decoded) {
                  const recovered = extractLocksFromManifestPayload(
                    decoded as ManifestLockPayloadLike,
                    lockResolution.locks
                  );
                  if (recovered.hasAuthoritativeLocks) {
                    lockResolution = recovered;
                  }
                }
              }
            }
          } catch {
            // ignore fallback manifest read errors
          }
        }

        if (activeMutations > 0 || inFlightManifestSync || pendingManifestSync) {
          return;
        }

        authoritativeServerState = {
          version: 1,
          updatedAt: scriptJson.updatedAt || new Date().toISOString(),
          filesByPoint: scriptJson.filesByPoint || {},
          deletedFileIds: scriptJson.deletedFileIds || [],
          pointNotes: scriptJson.pointNotes || {},
          recordsMeta: scriptJson.recordsMeta || {},
          lockedPoints: lockResolution.locks.lockedPoints,
          lockedRecords: lockResolution.locks.lockedRecords,
          lockedFileIds: lockResolution.locks.lockedFileIds,
        };
        hasHydratedFromDrive = true;
        pruneMemoryCacheToActiveFiles();
        persistPointerManifestId();
        return;
      }
    }
  } catch {
    // ignore Apps Script list check errors
  }

  // 2. Fallback direct download ONLY if Apps Script did not respond and server hasn't hydrated yet
  if (hasHydratedFromDrive) return;
  const targetId =
    preferredManifestId && preferredManifestId.length > 5
      ? preferredManifestId
      : currentManifestFileId;
  if (!targetId) return;
  try {
    const driveUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
      targetId
    )}`;
    const res = await fetch(driveUrl, { redirect: 'follow' });
    if (!res.ok) return;
    const text = await res.text();
    const parsed = JSON.parse(text) as Partial<DriveManifestState>;
    const fallbackLocks = extractLocksFromManifestPayload(parsed);
    authoritativeServerState = {
      version: 1,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      filesByPoint: parsed.filesByPoint || {},
      deletedFileIds: parsed.deletedFileIds || [],
      pointNotes: parsed.pointNotes || {},
      recordsMeta: parsed.recordsMeta || {},
      lockedPoints: fallbackLocks.locks.lockedPoints,
      lockedRecords: fallbackLocks.locks.lockedRecords,
      lockedFileIds: fallbackLocks.locks.lockedFileIds,
    };
    hasHydratedFromDrive = true;
    pruneMemoryCacheToActiveFiles();
    persistPointerManifestId();
  } catch {
    // ignore remote hydration errors
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  let lastRemoteHydrateAt = 0;

  // GET /api/drive/state -> Directly syncs all uploaded NQAS 2026 files, point notes, and record metadata
  app.get('/api/drive/state', async (req, res) => {
    try {
      const preferredManifestId =
        typeof req.query.manifestFileId === 'string' ? req.query.manifestFileId : undefined;
      const forceSync = req.query.forceSync === '1';
      const now = Date.now();

      if (forceSync || !hasHydratedFromDrive || now - lastRemoteHydrateAt > 2500) {
        await hydrateFromRemoteGoogleDriveOnce(preferredManifestId);
        lastRemoteHydrateAt = Date.now();
      }

      const deletedSet = new Set<string>(authoritativeServerState.deletedFileIds || []);
      const hydratedFilesByPoint: Record<
        string,
        Array<DriveSyncedFileMeta & { dataUrl: string }>
      > = {};

      const pointIds = Object.keys(authoritativeServerState.filesByPoint || {});
      for (const pointId of pointIds) {
        const list = authoritativeServerState.filesByPoint[pointId] || [];
        const validItems: Array<DriveSyncedFileMeta & { dataUrl: string }> = [];
        for (const item of list) {
          const fileId = item.driveFileId || item.id;
          if (!fileId || deletedSet.has(fileId)) continue;
          validItems.push({
            ...item,
            id: fileId,
            driveFileId: fileId,
            storageLocation: 'cloud-drive',
            remoteUrl:
              item.remoteUrl || `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`,
            dataUrl: `/api/drive/file/${encodeURIComponent(
              fileId
            )}?mimeType=${encodeURIComponent(item.mimeType)}&name=${encodeURIComponent(
              item.name
            )}`,
          });
        }
        if (validItems.length > 0) {
          hydratedFilesByPoint[pointId] = validItems;
        }
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        manifestFileId: currentManifestFileId,
        updatedAt: authoritativeServerState.updatedAt || new Date().toISOString(),
        filesByPoint: hydratedFilesByPoint,
        deletedFileIds: authoritativeServerState.deletedFileIds || [],
        recordsMeta: authoritativeServerState.recordsMeta || {},
        pointNotes: authoritativeServerState.pointNotes || {},
        lockedPoints: authoritativeServerState.lockedPoints || {},
        lockedRecords: authoritativeServerState.lockedRecords || {},
        lockedFileIds: authoritativeServerState.lockedFileIds || {},
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // POST /api/drive/upload -> Directly uploads PDF/Photo to Google Drive via hardcoded Apps Script URL and updates Drive manifest
  app.post('/api/drive/upload', async (req, res) => {
    activeMutations++;
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const {
        pointId,
        recordNo,
        rrNo,
        fileName,
        mimeType,
        sizeBytes,
        dataUrl,
      } = req.body as {
        pointId: string;
        recordNo: string;
        rrNo: string;
        fileName: string;
        mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
        sizeBytes?: number;
        dataUrl: string;
      };

      if (!pointId || !dataUrl || !fileName) {
        res.status(400).json({ ok: false, error: 'Missing required file upload parameters.' });
        return;
      }

      if (authoritativeServerState.lockedPoints?.[pointId]) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'हा मुद्दा लॉक केलेला आहे. अपलोड करण्यासाठी आधी अनलॉक करा.',
        });
        return;
      }

      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const standardizedName = `NQAS2026_${(recordNo || 'Record').replace(
        /\s+/g,
        '_'
      )}_${rrNo || 'RR'}_${fileName}`;

      const uploadRes = await fetch(HARDCODED_APPS_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'uploadNqasFile',
          recordNo: recordNo || 'General',
          rrNo: rrNo || '',
          fileName: standardizedName,
          mimeType: mimeType || 'application/pdf',
          base64Data,
        }),
      });

      const uploadJson = (await uploadRes.json()) as Record<string, unknown>;
      if (!uploadJson || !uploadJson.ok || typeof uploadJson.fileId !== 'string') {
        res.status(502).json({
          ok: false,
          error: String(
            (uploadJson && uploadJson.error) || 'Failed to upload file to Google Drive.'
          ),
        });
        return;
      }

      const driveFileId = uploadJson.fileId;
      try {
        memoryFileBufferCache.set(driveFileId, {
          buffer: Buffer.from(base64Data, 'base64'),
          mimeType: mimeType || 'application/pdf',
          fileName,
        });
      } catch {
        // ignore cache error
      }
      const newMeta: DriveSyncedFileMeta = {
        id: driveFileId,
        driveFileId,
        pointId,
        recordNo: recordNo || 'General',
        rrNo: rrNo || '',
        name: fileName,
        mimeType: mimeType || 'application/pdf',
        sizeBytes: sizeBytes || Math.round(base64Data.length * 0.75),
        uploadedAt: new Date().toISOString(),
        storageLocation: 'cloud-drive',
        remoteUrl:
          typeof uploadJson.viewUrl === 'string' ? uploadJson.viewUrl : undefined,
      };

      authoritativeServerState.filesByPoint = authoritativeServerState.filesByPoint || {};
      const existingForPoint = (authoritativeServerState.filesByPoint[pointId] || []).filter(
        (f) => f.id !== driveFileId && f.driveFileId !== driveFileId
      );
      authoritativeServerState.filesByPoint[pointId] = [...existingForPoint, newMeta];
      authoritativeServerState.deletedFileIds = (
        authoritativeServerState.deletedFileIds || []
      ).filter((id) => id !== driveFileId);

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({
        ok: true,
        file: {
          ...newMeta,
          dataUrl: `/api/drive/file/${encodeURIComponent(
            driveFileId
          )}?mimeType=${encodeURIComponent(newMeta.mimeType)}&name=${encodeURIComponent(
            newMeta.name
          )}`,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // GET /api/drive/file/:fileId -> Streams PDF or Photo directly from Google Drive (rejects trashed/deleted files)
  app.get('/api/drive/file/:fileId', async (req, res) => {
    try {
      const { fileId } = req.params;
      if ((authoritativeServerState.deletedFileIds || []).includes(fileId)) {
        res.status(404).json({ ok: false, error: 'File was deleted from Google Drive.' });
        return;
      }
      const cached = memoryFileBufferCache.get(fileId);
      const mimeType =
        (typeof req.query.mimeType === 'string' && req.query.mimeType) ||
        cached?.mimeType ||
        'application/octet-stream';
      const fileName =
        (typeof req.query.name === 'string' && req.query.name) ||
        cached?.fileName ||
        `${fileId}`;

      let buffer: Buffer | null = cached ? cached.buffer : null;

      if (!buffer) {
        // Prefer Apps Script `getNqasFile` which checks `isTrashed()` cleanly
        try {
          const scriptRes = await fetch(
            `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(fileId)}`,
            { method: 'GET', redirect: 'follow', cache: 'no-store' }
          );
          if (scriptRes.ok) {
            const scriptJson = (await scriptRes.json()) as {
              ok?: boolean;
              trashed?: boolean;
              base64Data?: string;
            };
            if (scriptJson.trashed) {
              memoryFileBufferCache.delete(fileId);
              res.status(404).json({ ok: false, error: 'File was deleted in Google Drive.' });
              return;
            }
            if (scriptJson.ok && scriptJson.base64Data) {
              buffer = Buffer.from(scriptJson.base64Data, 'base64');
              memoryFileBufferCache.set(fileId, { buffer, mimeType, fileName });
            }
          }
        } catch {
          // fall through to direct Drive download
        }
      }

      if (!buffer) {
        const driveDownloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
          fileId
        )}`;
        const driveRes = await fetch(driveDownloadUrl, { redirect: 'follow' });
        const driveContentType = driveRes.headers.get('content-type') || '';

        if (!driveRes.ok || (driveContentType.includes('text/html') && !mimeType.includes('html'))) {
          res.status(404).json({
            ok: false,
            error: `Could not fetch file ${fileId} from Google Drive (${driveRes.status})`,
          });
          return;
        }

        const arrayBuf = await driveRes.arrayBuffer();
        buffer = Buffer.from(arrayBuf);
        memoryFileBufferCache.set(fileId, { buffer, mimeType, fileName });
      }

      if (req.query.format === 'dataUrl') {
        const base64 = buffer.toString('base64');
        res.json({
          ok: true,
          fileId,
          mimeType,
          dataUrl: `data:${mimeType};base64,${base64}`,
        });
        return;
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
      );
      res.send(buffer);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // DELETE /api/drive/file/:fileId -> Trashes file in Google Drive and updates Drive manifest
  app.delete('/api/drive/file/:fileId', async (req, res) => {
    activeMutations++;
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { fileId } = req.params;
      let pointId = typeof req.query.pointId === 'string' ? req.query.pointId : '';
      if (!pointId) {
        for (const pid of Object.keys(authoritativeServerState.filesByPoint || {})) {
          if (
            (authoritativeServerState.filesByPoint[pid] || []).some(
              (f) => f.id === fileId || f.driveFileId === fileId
            )
          ) {
            pointId = pid;
            break;
          }
        }
      }

      if (
        authoritativeServerState.lockedFileIds?.[fileId] ||
        (pointId && authoritativeServerState.lockedPoints?.[pointId])
      ) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'ही फाईल किंवा मुद्दा लॉक केलेला आहे. डिलीट करण्यासाठी आधी अनलॉक करा.',
        });
        return;
      }

      memoryFileBufferCache.delete(fileId);

      try {
        await fetch(HARDCODED_APPS_SCRIPT_URL, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'deleteNqasFile',
            fileId,
          }),
        });
      } catch {
        // ignore network errors
      }

      authoritativeServerState.filesByPoint = authoritativeServerState.filesByPoint || {};
      if (pointId && authoritativeServerState.filesByPoint[pointId]) {
        authoritativeServerState.filesByPoint[pointId] = authoritativeServerState.filesByPoint[
          pointId
        ].filter((f) => f.id !== fileId && f.driveFileId !== fileId);
        if (authoritativeServerState.filesByPoint[pointId].length === 0) {
          delete authoritativeServerState.filesByPoint[pointId];
        }
      } else {
        for (const pid of Object.keys(authoritativeServerState.filesByPoint)) {
          authoritativeServerState.filesByPoint[pid] = (
            authoritativeServerState.filesByPoint[pid] || []
          ).filter((f) => f.id !== fileId && f.driveFileId !== fileId);
          if (authoritativeServerState.filesByPoint[pid].length === 0) {
            delete authoritativeServerState.filesByPoint[pid];
          }
        }
      }
      const deletedSet = new Set<string>(authoritativeServerState.deletedFileIds || []);
      deletedSet.add(fileId);
      authoritativeServerState.deletedFileIds = Array.from(deletedSet);

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({ ok: true, deletedFileId: fileId });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/drive/point-note -> Syncs per-point data entry / observation note directly to Google Drive
  app.post('/api/drive/point-note', async (req, res) => {
    activeMutations++;
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { pointId, note } = req.body as {
        pointId: string;
        note: string;
      };
      if (!pointId) {
        res.status(400).json({ ok: false, error: 'Missing pointId' });
        return;
      }
      if (authoritativeServerState.lockedPoints?.[pointId]) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'हा मुद्दा लॉक केलेला आहे. माहिती बदलण्यासाठी आधी अनलॉक करा.',
        });
        return;
      }
      authoritativeServerState.pointNotes = authoritativeServerState.pointNotes || {};
      const trimmed = (note || '').trim();
      if (trimmed) {
        authoritativeServerState.pointNotes[pointId] = trimmed;
      } else {
        delete authoritativeServerState.pointNotes[pointId];
      }
      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({ ok: true, pointNotes: authoritativeServerState.pointNotes });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/drive/records-meta -> Syncs Misal Cover 2026 record header metadata directly to Google Drive
  app.post('/api/drive/records-meta', async (req, res) => {
    activeMutations++;
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { recordNo, updates } = req.body as {
        recordNo: string;
        updates: {
          department?: string;
          fileNo?: string;
          startDate?: string;
          endDate?: string;
          year?: string;
        };
      };

      if (!recordNo || !updates) {
        res.status(400).json({ ok: false, error: 'Missing recordNo or updates' });
        return;
      }
      if (authoritativeServerState.lockedRecords?.[recordNo]) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'हे मिसल कव्हर रेकॉर्ड लॉक केलेले आहे.',
        });
        return;
      }

      authoritativeServerState.recordsMeta = authoritativeServerState.recordsMeta || {};
      authoritativeServerState.recordsMeta[recordNo] = {
        ...(authoritativeServerState.recordsMeta[recordNo] || {}),
        ...updates,
      };

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({ ok: true, recordsMeta: authoritativeServerState.recordsMeta });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/drive/locks -> Toggles permanent data lock on a Point, Misal Cover Record, or File
  app.post('/api/drive/locks', async (req, res) => {
    activeMutations++;
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { targetType, targetId, locked } = req.body as {
        targetType: 'point' | 'record' | 'file';
        targetId: string;
        locked: boolean;
      };

      if (!targetType || !targetId || typeof locked !== 'boolean') {
        res.status(400).json({ ok: false, error: 'Missing targetType, targetId, or locked' });
        return;
      }

      authoritativeServerState.lockedPoints = authoritativeServerState.lockedPoints || {};
      authoritativeServerState.lockedRecords = authoritativeServerState.lockedRecords || {};
      authoritativeServerState.lockedFileIds = authoritativeServerState.lockedFileIds || {};

      if (targetType === 'point') {
        if (locked) authoritativeServerState.lockedPoints[targetId] = true;
        else delete authoritativeServerState.lockedPoints[targetId];
      } else if (targetType === 'record') {
        if (locked) authoritativeServerState.lockedRecords[targetId] = true;
        else delete authoritativeServerState.lockedRecords[targetId];
      } else if (targetType === 'file') {
        if (locked) authoritativeServerState.lockedFileIds[targetId] = true;
        else delete authoritativeServerState.lockedFileIds[targetId];
      } else {
        res.status(400).json({ ok: false, error: 'Invalid targetType' });
        return;
      }

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({
        ok: true,
        lockedPoints: authoritativeServerState.lockedPoints,
        lockedRecords: authoritativeServerState.lockedRecords,
        lockedFileIds: authoritativeServerState.lockedFileIds,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NQAS 2026 Direct Drive Sync server running on http://localhost:${PORT}`);
  });
}

startServer();
