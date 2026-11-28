import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

const POINTER_FILE = path.resolve(process.cwd(), '.drive-manifest-pointer.json');
const INITIAL_DRIVE_MANIFEST_FILE_ID = '12FgkCfshpODdtZfSYCDabBakRH2gwXBb';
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
  recordsMeta: Record<
    string,
    {
      department?: string;
      fileNo?: string;
      startDate?: string;
      endDate?: string;
      year?: string;
    }
  >;
}

function readPointerDiskData(): {
  manifestFileId: string;
  cachedState: DriveManifestState | null;
} {
  try {
    if (fs.existsSync(POINTER_FILE)) {
      const raw = JSON.parse(fs.readFileSync(POINTER_FILE, 'utf-8'));
      const manifestFileId =
        raw && typeof raw.manifestFileId === 'string' && raw.manifestFileId.length > 5
          ? raw.manifestFileId
          : INITIAL_DRIVE_MANIFEST_FILE_ID;
      const cachedState =
        raw && raw.cachedState && typeof raw.cachedState === 'object'
          ? (raw.cachedState as DriveManifestState)
          : null;
      return { manifestFileId, cachedState };
    }
  } catch {
    // ignore pointer read errors
  }
  return { manifestFileId: INITIAL_DRIVE_MANIFEST_FILE_ID, cachedState: null };
}

const initialDisk = readPointerDiskData();
let currentManifestFileId: string = initialDisk.manifestFileId;
let authoritativeServerState: DriveManifestState = initialDisk.cachedState || {
  version: 1,
  updatedAt: new Date().toISOString(),
  filesByPoint: {},
  deletedFileIds: [],
  pointNotes: {},
  recordsMeta: {},
};

function persistAuthoritativeStateToDisk(): void {
  try {
    authoritativeServerState.updatedAt = new Date().toISOString();
    fs.writeFileSync(
      POINTER_FILE,
      JSON.stringify({
        manifestFileId: currentManifestFileId,
        updatedAt: authoritativeServerState.updatedAt,
        cachedState: authoritativeServerState,
      }),
      'utf-8'
    );
  } catch {
    // ignore pointer write errors
  }
}

function mergeManifestStates(
  base: DriveManifestState,
  incoming: Partial<DriveManifestState> | null
): DriveManifestState {
  if (!incoming) return base;
  const deletedSet = new Set<string>([
    ...(base.deletedFileIds || []),
    ...(incoming.deletedFileIds || []),
  ]);

  const mergedFiles: Record<string, DriveSyncedFileMeta[]> = {};
  const allPointIds = new Set<string>([
    ...Object.keys(base.filesByPoint || {}),
    ...Object.keys(incoming.filesByPoint || {}),
  ]);

  for (const pointId of allPointIds) {
    const existingList = (base.filesByPoint || {})[pointId] || [];
    const incomingList = (incoming.filesByPoint || {})[pointId] || [];
    const byId = new Map<string, DriveSyncedFileMeta>();
    for (const f of incomingList) {
      const fid = f.driveFileId || f.id;
      if (!deletedSet.has(fid)) byId.set(fid, f);
    }
    for (const f of existingList) {
      const fid = f.driveFileId || f.id;
      if (!deletedSet.has(fid)) byId.set(fid, f);
    }
    if (byId.size > 0) {
      mergedFiles[pointId] = Array.from(byId.values());
    }
  }

  const baseTime = Date.parse(base.updatedAt || '') || 0;
  const incomingTime = Date.parse(incoming.updatedAt || '') || 0;
  const incomingIsNewer = incomingTime > baseTime;

  return {
    version: 1,
    updatedAt: new Date(Math.max(baseTime, incomingTime, Date.now())).toISOString(),
    filesByPoint: mergedFiles,
    deletedFileIds: Array.from(deletedSet),
    pointNotes: incomingIsNewer
      ? {
          ...(base.pointNotes || {}),
          ...(incoming.pointNotes || {}),
        }
      : {
          ...(incoming.pointNotes || {}),
          ...(base.pointNotes || {}),
        },
    recordsMeta: incomingIsNewer
      ? {
          ...(base.recordsMeta || {}),
          ...(incoming.recordsMeta || {}),
        }
      : {
          ...(incoming.recordsMeta || {}),
          ...(base.recordsMeta || {}),
        },
  };
}

let isSyncingManifestToDrive = false;
let pendingManifestSync = false;

async function syncManifestToGoogleDriveInBackground(): Promise<void> {
  if (isSyncingManifestToDrive) {
    pendingManifestSync = true;
    return;
  }
  isSyncingManifestToDrive = true;
  try {
    do {
      pendingManifestSync = false;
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
          persistAuthoritativeStateToDisk();
        }
      }
    } while (pendingManifestSync);
  } catch {
    // ignore background manifest upload errors
  } finally {
    isSyncingManifestToDrive = false;
  }
}

async function hydrateFromRemoteGoogleDriveOnce(preferredManifestId?: string): Promise<void> {
  // 1. Check Apps Script listNqasFiles endpoint (shared source with GitHub Pages)
  try {
    const scriptRes = await fetch(`${HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles`, {
      method: 'GET',
      redirect: 'follow',
    });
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
      };
      if (scriptJson && scriptJson.ok && (scriptJson.supportsListAndRead || scriptJson.filesByPoint)) {
        if (scriptJson.manifestFileId && scriptJson.manifestFileId.length > 5) {
          currentManifestFileId = scriptJson.manifestFileId;
        }
        authoritativeServerState = mergeManifestStates(authoritativeServerState, {
          updatedAt: scriptJson.updatedAt,
          filesByPoint: scriptJson.filesByPoint || {},
          deletedFileIds: scriptJson.deletedFileIds || [],
          pointNotes: scriptJson.pointNotes || {},
          recordsMeta: scriptJson.recordsMeta || {},
        });
        persistAuthoritativeStateToDisk();
      }
    }
  } catch {
    // ignore Apps Script list check errors
  }

  // 2. Fallback direct download by known manifestFileId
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
    authoritativeServerState = mergeManifestStates(authoritativeServerState, parsed);
    persistAuthoritativeStateToDisk();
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

      if (
        forceSync ||
        now - lastRemoteHydrateAt > 3000 ||
        (preferredManifestId && preferredManifestId !== currentManifestFileId)
      ) {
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
        updatedAt: authoritativeServerState.updatedAt,
        filesByPoint: hydratedFilesByPoint,
        deletedFileIds: authoritativeServerState.deletedFileIds || [],
        recordsMeta: authoritativeServerState.recordsMeta || {},
        pointNotes: authoritativeServerState.pointNotes || {},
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
    try {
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

      persistAuthoritativeStateToDisk();
      void syncManifestToGoogleDriveInBackground();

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
    }
  });

  // GET /api/drive/file/:fileId -> Streams PDF or Photo directly from Google Drive (or instant memory cache)
  app.get('/api/drive/file/:fileId', async (req, res) => {
    try {
      const { fileId } = req.params;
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
        const driveDownloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
          fileId
        )}`;
        const driveRes = await fetch(driveDownloadUrl, { redirect: 'follow' });

        if (!driveRes.ok) {
          res.status(driveRes.status).json({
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

  // DELETE /api/drive/file/:fileId -> Removes file from Drive manifest and notifies Apps Script
  app.delete('/api/drive/file/:fileId', async (req, res) => {
    try {
      const { fileId } = req.params;
      const pointId = typeof req.query.pointId === 'string' ? req.query.pointId : '';

      // Best-effort notify Apps Script in case deleteNqasFile action is supported
      void fetch(HARDCODED_APPS_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'deleteNqasFile',
          fileId,
        }),
      }).catch(() => {});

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

      persistAuthoritativeStateToDisk();
      void syncManifestToGoogleDriveInBackground();

      res.json({ ok: true, deletedFileId: fileId });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // POST /api/drive/point-note -> Syncs per-point data entry / observation note directly to Google Drive
  app.post('/api/drive/point-note', async (req, res) => {
    try {
      const { pointId, note } = req.body as {
        pointId: string;
        note: string;
      };
      if (!pointId) {
        res.status(400).json({ ok: false, error: 'Missing pointId' });
        return;
      }
      authoritativeServerState.pointNotes = authoritativeServerState.pointNotes || {};
      const trimmed = (note || '').trim();
      if (trimmed) {
        authoritativeServerState.pointNotes[pointId] = trimmed;
      } else {
        delete authoritativeServerState.pointNotes[pointId];
      }
      persistAuthoritativeStateToDisk();
      void syncManifestToGoogleDriveInBackground();

      res.json({ ok: true, pointNotes: authoritativeServerState.pointNotes });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // POST /api/drive/records-meta -> Syncs Misal Cover 2026 record header metadata directly to Google Drive
  app.post('/api/drive/records-meta', async (req, res) => {
    try {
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

      authoritativeServerState.recordsMeta = authoritativeServerState.recordsMeta || {};
      authoritativeServerState.recordsMeta[recordNo] = {
        ...(authoritativeServerState.recordsMeta[recordNo] || {}),
        ...updates,
      };

      persistAuthoritativeStateToDisk();
      void syncManifestToGoogleDriveInBackground();

      res.json({ ok: true, recordsMeta: authoritativeServerState.recordsMeta });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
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
