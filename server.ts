import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

const POINTER_FILE = path.resolve(process.cwd(), '.drive-manifest-pointer.json');
const INITIAL_DRIVE_MANIFEST_FILE_ID = '12FgkCfshpODdtZfSYCDabBakRH2gwXBb';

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

function getLatestManifestFileId(): string {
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
  return INITIAL_DRIVE_MANIFEST_FILE_ID;
}

function setLatestManifestFileId(manifestFileId: string): void {
  try {
    fs.writeFileSync(
      POINTER_FILE,
      JSON.stringify({ manifestFileId, updatedAt: new Date().toISOString() }),
      'utf-8'
    );
  } catch {
    // ignore pointer write errors
  }
}

async function fetchManifestFromGoogleDrive(): Promise<DriveManifestState> {
  const emptyState: DriveManifestState = {
    version: 1,
    updatedAt: new Date().toISOString(),
    filesByPoint: {},
    recordsMeta: {},
  };

  // 1. Check if Apps Script doGet directly returns a files array or manifest
  try {
    const scriptRes = await fetch(`${HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (scriptRes.ok) {
      const scriptJson = (await scriptRes.json()) as Record<string, unknown>;
      if (
        scriptJson &&
        scriptJson.manifest &&
        typeof scriptJson.manifest === 'object'
      ) {
        const m = scriptJson.manifest as Partial<DriveManifestState>;
        return {
          version: 1,
          updatedAt: m.updatedAt || new Date().toISOString(),
          filesByPoint: m.filesByPoint || {},
          recordsMeta: m.recordsMeta || {},
        };
      }
    }
  } catch {
    // proceed to Drive manifest file download
  }

  // 2. Fetch live _NQAS_2026_DRIVE_MANIFEST.json directly from Google Drive
  const manifestFileId = getLatestManifestFileId();
  if (!manifestFileId) {
    return emptyState;
  }

  try {
    const driveUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
      manifestFileId
    )}`;
    const res = await fetch(driveUrl, { redirect: 'follow' });
    if (!res.ok) {
      return emptyState;
    }
    const text = await res.text();
    const parsed = JSON.parse(text) as Partial<DriveManifestState>;
    return {
      version: 1,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      filesByPoint: parsed.filesByPoint || {},
      recordsMeta: parsed.recordsMeta || {},
    };
  } catch {
    return emptyState;
  }
}

async function saveManifestToGoogleDrive(state: DriveManifestState): Promise<string | null> {
  const payload: DriveManifestState = {
    ...state,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  const base64Data = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64');

  const res = await fetch(HARDCODED_APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'uploadNqasFile',
      recordNo: 'NQAS_2026_SYNC_INDEX',
      rrNo: 'INDEX',
      fileName: '_NQAS_2026_DRIVE_MANIFEST.json',
      mimeType: 'application/json',
      base64Data,
    }),
  });

  if (!res.ok) {
    return null;
  }

  const json = (await res.json()) as Record<string, unknown>;
  if (json && json.ok && typeof json.fileId === 'string' && json.fileId.length > 5) {
    setLatestManifestFileId(json.fileId);
    return json.fileId;
  }
  return null;
}

async function verifyDriveFileExists(driveFileId: string): Promise<boolean> {
  if (!driveFileId) return false;
  try {
    const res = await fetch(
      `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileId)}`,
      {
        method: 'HEAD',
        redirect: 'follow',
      }
    );
    return res.status === 200;
  } catch {
    return true;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // GET /api/drive/state -> Directly syncs all uploaded NQAS 2026 files and record metadata from Google Drive
  app.get('/api/drive/state', async (req, res) => {
    try {
      const verifyFiles = req.query.verify === 'true';
      const manifest = await fetchManifestFromGoogleDrive();

      const hydratedFilesByPoint: Record<
        string,
        Array<DriveSyncedFileMeta & { dataUrl: string }>
      > = {};
      let manifestChanged = false;

      const pointIds = Object.keys(manifest.filesByPoint || {});
      for (const pointId of pointIds) {
        const list = manifest.filesByPoint[pointId] || [];
        const validItems: Array<DriveSyncedFileMeta & { dataUrl: string }> = [];
        for (const item of list) {
          const fileId = item.driveFileId || item.id;
          if (verifyFiles && fileId) {
            const exists = await verifyDriveFileExists(fileId);
            if (!exists) {
              manifestChanged = true;
              continue;
            }
          }
          validItems.push({
            ...item,
            id: fileId,
            driveFileId: fileId,
            storageLocation: 'cloud-drive',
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

      if (manifestChanged) {
        const cleanedFilesByPoint: Record<string, DriveSyncedFileMeta[]> = {};
        for (const pid of Object.keys(hydratedFilesByPoint)) {
          cleanedFilesByPoint[pid] = hydratedFilesByPoint[pid].map(
            ({ dataUrl: _omit, ...rest }) => rest
          );
        }
        await saveManifestToGoogleDrive({
          ...manifest,
          filesByPoint: cleanedFilesByPoint,
        });
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        updatedAt: manifest.updatedAt,
        filesByPoint: hydratedFilesByPoint,
        recordsMeta: manifest.recordsMeta || {},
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

      const manifest = await fetchManifestFromGoogleDrive();
      const existingForPoint = manifest.filesByPoint[pointId] || [];
      manifest.filesByPoint[pointId] = [...existingForPoint, newMeta];

      await saveManifestToGoogleDrive(manifest);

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

  // GET /api/drive/file/:fileId -> Streams PDF or Photo directly from Google Drive
  app.get('/api/drive/file/:fileId', async (req, res) => {
    try {
      const { fileId } = req.params;
      const mimeType =
        (typeof req.query.mimeType === 'string' && req.query.mimeType) ||
        'application/octet-stream';
      const fileName =
        (typeof req.query.name === 'string' && req.query.name) || `${fileId}`;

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
      const buffer = Buffer.from(arrayBuf);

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

      const manifest = await fetchManifestFromGoogleDrive();
      if (pointId && manifest.filesByPoint[pointId]) {
        manifest.filesByPoint[pointId] = manifest.filesByPoint[pointId].filter(
          (f) => f.id !== fileId && f.driveFileId !== fileId
        );
        if (manifest.filesByPoint[pointId].length === 0) {
          delete manifest.filesByPoint[pointId];
        }
      } else {
        for (const pid of Object.keys(manifest.filesByPoint)) {
          manifest.filesByPoint[pid] = (manifest.filesByPoint[pid] || []).filter(
            (f) => f.id !== fileId && f.driveFileId !== fileId
          );
          if (manifest.filesByPoint[pid].length === 0) {
            delete manifest.filesByPoint[pid];
          }
        }
      }

      await saveManifestToGoogleDrive(manifest);
      res.json({ ok: true, deletedFileId: fileId });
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

      const manifest = await fetchManifestFromGoogleDrive();
      manifest.recordsMeta = manifest.recordsMeta || {};
      manifest.recordsMeta[recordNo] = {
        ...(manifest.recordsMeta[recordNo] || {}),
        ...updates,
      };

      await saveManifestToGoogleDrive(manifest);
      res.json({ ok: true, recordsMeta: manifest.recordsMeta });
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
