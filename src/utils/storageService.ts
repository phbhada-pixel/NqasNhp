import { EvidenceFile, NQAS_RECORDS_2026, NqasMisalRecord } from '../data/nqasData';
import { uploadToGoogleDriveDirect } from './directDriveService';

export const HARDCODED_DRIVE_EMAIL = 'nhpbhada@gmail.com';
export const HARDCODED_DRIVE_LABEL = 'NHP Bhada Official Drive (nhpbhada@gmail.com)';
export const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

const DRIVE_MIRROR_DB_NAME = 'nqas_2026_drive_sync_mirror_v3';
const DRIVE_MIRROR_STORE_NAME = 'synced_files';
const DRIVE_META_STORAGE_KEY = 'nqas_2026_drive_sync_meta_v3';

export interface GoogleDriveAccountProfile {
  id: string;
  label: string;
  email: string;
  folderUrl: string;
  folderId: string;
  appsScriptUrl: string;
}

export interface CloudSyncConfig {
  githubRepoUrl: string;
  githubBranch: string;
  githubToken: string;
  targetDriveEmail: string;
  targetDriveLabel: string;
  googleDriveFolderUrl: string;
  googleDriveFolderId: string;
  googleAppsScriptUrl: string;
  googleAccessToken: string;
  googleClientId: string;
  isDriveVerified: boolean;
  autoUploadToDrive: boolean;
  savedDriveAccounts: GoogleDriveAccountProfile[];
  lastSyncedAt: string | null;
}

type RecordMetaOverride = {
  department?: string;
  fileNo?: string;
  startDate?: string;
  endDate?: string;
  year?: string;
};

interface LocalDriveSyncMeta {
  manifestFileId: string;
  updatedAt: string;
  recordsMeta: Record<string, RecordMetaOverride>;
  pointNotes: Record<string, string>;
  deletedFileIds: string[];
  filesIndexByPoint: Record<string, EvidenceFile[]>;
}

function isStaticGitHubPagesHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.endsWith('github.io') ||
    Boolean((window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__)
  );
}

function readLocalDriveSyncMeta(): LocalDriveSyncMeta {
  const fallback: LocalDriveSyncMeta = {
    manifestFileId: '',
    updatedAt: '',
    recordsMeta: {},
    pointNotes: {},
    deletedFileIds: [],
    filesIndexByPoint: {},
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(DRIVE_META_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalDriveSyncMeta>;
    return {
      manifestFileId: parsed.manifestFileId || '',
      updatedAt: parsed.updatedAt || '',
      recordsMeta: parsed.recordsMeta || {},
      pointNotes: parsed.pointNotes || {},
      deletedFileIds: Array.isArray(parsed.deletedFileIds) ? parsed.deletedFileIds : [],
      filesIndexByPoint: parsed.filesIndexByPoint || {},
    };
  } catch {
    return fallback;
  }
}

function writeLocalDriveSyncMeta(meta: LocalDriveSyncMeta): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    // Try saving full meta with dataUrls intact first for instant synchronous hydration on refresh
    window.localStorage.setItem(DRIVE_META_STORAGE_KEY, JSON.stringify(meta));
    return;
  } catch {
    // Fallback if quota exceeded: strip oversized dataUrls in localStorage (IndexedDB holds full binary payloads)
  }
  try {
    const compactIndex: Record<string, EvidenceFile[]> = {};
    for (const pid of Object.keys(meta.filesIndexByPoint || {})) {
      compactIndex[pid] = (meta.filesIndexByPoint[pid] || []).map((f) => ({
        ...f,
        dataUrl:
          f.dataUrl && f.dataUrl.length > 180_000
            ? isStaticGitHubPagesHost()
              ? f.remoteUrl || ''
              : `/api/drive/file/${encodeURIComponent(f.id)}?mimeType=${encodeURIComponent(
                  f.mimeType
                )}&name=${encodeURIComponent(f.name)}`
            : f.dataUrl,
      }));
    }
    window.localStorage.setItem(
      DRIVE_META_STORAGE_KEY,
      JSON.stringify({
        ...meta,
        filesIndexByPoint: compactIndex,
      })
    );
  } catch {
    // ignore quota errors; IndexedDB stores full binary payloads
  }
}

function openDriveMirrorIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DRIVE_MIRROR_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DRIVE_MIRROR_STORE_NAME)) {
          db.createObjectStore(DRIVE_MIRROR_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveFileToMirrorIdb(file: EvidenceFile): Promise<void> {
  const db = await openDriveMirrorIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRIVE_MIRROR_STORE_NAME, 'readwrite');
      tx.objectStore(DRIVE_MIRROR_STORE_NAME).put(file);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function deleteFileFromMirrorIdb(fileId: string): Promise<void> {
  const db = await openDriveMirrorIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRIVE_MIRROR_STORE_NAME, 'readwrite');
      tx.objectStore(DRIVE_MIRROR_STORE_NAME).delete(fileId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function loadAllFilesFromMirrorIdb(): Promise<Record<string, EvidenceFile[]>> {
  const db = await openDriveMirrorIdb();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRIVE_MIRROR_STORE_NAME, 'readonly');
      const req = tx.objectStore(DRIVE_MIRROR_STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result || []) as EvidenceFile[];
        const grouped: Record<string, EvidenceFile[]> = {};
        for (const r of rows) {
          if (!r || !r.pointId) continue;
          if (!grouped[r.pointId]) grouped[r.pointId] = [];
          grouped[r.pointId].push(r);
        }
        db.close();
        resolve(grouped);
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    } catch {
      db.close();
      resolve({});
    }
  });
}

export function purgeAllLocalBrowserStorage(): void {
  // Intentionally no-op so synced Google Drive state and cached PDFs remain available across page refreshes
}

export interface DriveSyncedState {
  filesByPoint: Record<string, EvidenceFile[]>;
  records: NqasMisalRecord[];
  pointNotes: Record<string, string>;
  updatedAt: string | null;
}

function applyRecordsMetaMap(
  recordsMeta?: Record<string, RecordMetaOverride>
): NqasMisalRecord[] {
  if (!recordsMeta) return NQAS_RECORDS_2026;
  return NQAS_RECORDS_2026.map((r) => {
    const custom = recordsMeta[r.recordNo];
    if (!custom) return r;
    return {
      ...r,
      department: custom.department ?? r.department,
      fileNo: custom.fileNo ?? r.fileNo,
      startDate: custom.startDate ?? r.startDate,
      endDate: custom.endDate ?? r.endDate,
      year: '2026',
    };
  });
}

function mergeFilesByPointMaps(
  primary: Record<string, EvidenceFile[]>,
  secondary: Record<string, EvidenceFile[]>,
  deletedFileIds: Set<string>
): Record<string, EvidenceFile[]> {
  const merged: Record<string, EvidenceFile[]> = {};
  const allPointIds = new Set([
    ...Object.keys(primary || {}),
    ...Object.keys(secondary || {}),
  ]);

  for (const pid of allPointIds) {
    const byId = new Map<string, EvidenceFile>();
    for (const f of secondary[pid] || []) {
      if (!f || deletedFileIds.has(f.id)) continue;
      byId.set(f.id, f);
    }
    for (const f of primary[pid] || []) {
      if (!f || deletedFileIds.has(f.id)) continue;
      const existing = byId.get(f.id);
      // Prefer data: base64 URL if present in either source for instant inline PDF rendering
      const preferredDataUrl =
        existing?.dataUrl?.startsWith('data:')
          ? existing.dataUrl
          : f.dataUrl?.startsWith('data:')
          ? f.dataUrl
          : f.dataUrl || existing?.dataUrl || '';
      byId.set(f.id, {
        ...(existing || {}),
        ...f,
        dataUrl: preferredDataUrl,
      });
    }
    if (byId.size > 0) {
      merged[pid] = Array.from(byId.values());
    }
  }

  return merged;
}

async function pushUpdatedManifestToGoogleDriveFromClient(
  filesByPoint: Record<string, EvidenceFile[]>,
  recordsMeta: Record<string, RecordMetaOverride>,
  pointNotes: Record<string, string>
): Promise<string | null> {
  try {
    const strippedFilesByPoint: Record<string, Array<Omit<EvidenceFile, 'dataUrl'>>> = {};
    for (const pid of Object.keys(filesByPoint)) {
      strippedFilesByPoint[pid] = (filesByPoint[pid] || []).map(({ dataUrl: _omit, ...rest }) => rest);
    }
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      filesByPoint: strippedFilesByPoint,
      recordsMeta,
      pointNotes,
    };
    const jsonStr = JSON.stringify(payload);
    const base64Data = btoa(unescape(encodeURIComponent(jsonStr)));

    const res = await fetch(HARDCODED_APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'uploadNqasFile',
        recordNo: 'NQAS_2026_SYNC_INDEX',
        rrNo: 'INDEX',
        fileName: '_NQAS_2026_DRIVE_MANIFEST.json',
        mimeType: 'application/json',
        base64Data,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { ok?: boolean; fileId?: string };
      if (json && json.ok && json.fileId) {
        return json.fileId;
      }
    }
  } catch {
    // ignore client manifest push errors
  }
  return null;
}

/**
 * Directly syncs all uploaded evidence files, point data entry notes, and Misal Cover 2026 metadata
 * from Google Drive and merges with the browser's Google Drive Sync Mirror so data persists 100% across page refreshes.
 */
export async function syncStateDirectlyFromDrive(): Promise<DriveSyncedState> {
  const localMeta = readLocalDriveSyncMeta();
  const idbFilesByPoint = await loadAllFilesFromMirrorIdb();
  const deletedSet = new Set(localMeta.deletedFileIds || []);

  let combinedFilesByPoint = mergeFilesByPointMaps(
    idbFilesByPoint,
    localMeta.filesIndexByPoint || {},
    deletedSet
  );
  let combinedRecordsMeta: Record<string, RecordMetaOverride> = {
    ...(localMeta.recordsMeta || {}),
  };
  let combinedPointNotes: Record<string, string> = {
    ...(localMeta.pointNotes || {}),
  };
  let latestUpdatedAt: string | null = localMeta.updatedAt || null;

  // 1. Server-side Google Drive proxy endpoint (/api/drive/state)
  if (!isStaticGitHubPagesHost()) {
    try {
      const query = localMeta.manifestFileId
        ? `?manifestFileId=${encodeURIComponent(localMeta.manifestFileId)}`
        : '';
      const res = await fetch(`/api/drive/state${query}`, { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json = (await res.json()) as {
          ok: boolean;
          manifestFileId?: string;
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          recordsMeta?: Record<string, RecordMetaOverride>;
          pointNotes?: Record<string, string>;
        };
        if (json.ok) {
          combinedFilesByPoint = mergeFilesByPointMaps(
            combinedFilesByPoint,
            json.filesByPoint || {},
            deletedSet
          );
          combinedRecordsMeta = {
            ...(json.recordsMeta || {}),
            ...combinedRecordsMeta,
          };
          combinedPointNotes = {
            ...(json.pointNotes || {}),
            ...combinedPointNotes,
          };
          latestUpdatedAt = json.updatedAt || latestUpdatedAt;

          writeLocalDriveSyncMeta({
            manifestFileId: json.manifestFileId || localMeta.manifestFileId,
            updatedAt: latestUpdatedAt || new Date().toISOString(),
            recordsMeta: combinedRecordsMeta,
            pointNotes: combinedPointNotes,
            deletedFileIds: Array.from(deletedSet),
            filesIndexByPoint: combinedFilesByPoint,
          });

          return {
            filesByPoint: combinedFilesByPoint,
            records: applyRecordsMetaMap(combinedRecordsMeta),
            pointNotes: combinedPointNotes,
            updatedAt: latestUpdatedAt,
          };
        }
      }
    } catch {
      // fall through to direct Apps Script / mirror sync
    }
  }

  // 2. Direct browser sync from hardcoded Google Apps Script URL
  try {
    const scriptRes = await fetch(`${HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (scriptRes.ok) {
      const scriptJson = (await scriptRes.json()) as {
        ok?: boolean;
        updatedAt?: string;
        filesByPoint?: Record<string, EvidenceFile[]>;
        recordsMeta?: Record<string, RecordMetaOverride>;
        pointNotes?: Record<string, string>;
        manifest?: {
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          recordsMeta?: Record<string, RecordMetaOverride>;
          pointNotes?: Record<string, string>;
        };
      };
      const source = scriptJson.manifest || scriptJson;
      if (source.filesByPoint) {
        combinedFilesByPoint = mergeFilesByPointMaps(
          combinedFilesByPoint,
          source.filesByPoint,
          deletedSet
        );
      }
      if (source.recordsMeta) {
        combinedRecordsMeta = {
          ...source.recordsMeta,
          ...combinedRecordsMeta,
        };
      }
      if (source.pointNotes) {
        combinedPointNotes = {
          ...source.pointNotes,
          ...combinedPointNotes,
        };
      }
      latestUpdatedAt = source.updatedAt || latestUpdatedAt;
    }
  } catch {
    // ignore network errors on initial check
  }

  return {
    filesByPoint: combinedFilesByPoint,
    records: applyRecordsMetaMap(combinedRecordsMeta),
    pointNotes: combinedPointNotes,
    updatedAt: latestUpdatedAt,
  };
}

/**
 * Uploads an evidence PDF or Photo directly to Google Drive via the hardcoded Apps Script URL,
 * persists it in the Google Drive Sync Mirror, and returns the synced EvidenceFile.
 */
export async function uploadEvidenceFileDirectlyToDrive(params: {
  pointId: string;
  recordNo: string;
  rrNo: string;
  fileName: string;
  mimeType: EvidenceFile['mimeType'];
  sizeBytes: number;
  dataUrl: string;
}): Promise<EvidenceFile> {
  let uploadedFile: EvidenceFile | null = null;

  if (!isStaticGitHubPagesHost()) {
    try {
      const res = await fetch('/api/drive/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json = (await res.json()) as {
          ok: boolean;
          file?: EvidenceFile;
          error?: string;
        };
        if (json.ok && json.file) {
          uploadedFile = {
            ...json.file,
            dataUrl: params.dataUrl || json.file.dataUrl,
          };
        }
      }
    } catch {
      // fall through to direct Apps Script upload
    }
  }

  if (!uploadedFile) {
    // Direct POST from browser to hardcoded Apps Script URL (works on GitHub Pages & everywhere)
    const directRes = await uploadToGoogleDriveDirect({
      appsScriptUrl: HARDCODED_APPS_SCRIPT_URL,
      fileName: `NQAS2026_${params.recordNo.replace(/\s+/g, '_')}_${params.rrNo}_${params.fileName}`,
      mimeType: params.mimeType,
      dataUrl: params.dataUrl,
      recordNo: params.recordNo,
      rrNo: params.rrNo,
    });

    uploadedFile = {
      id: directRes.fileId || `drive_${params.pointId}_${Date.now()}`,
      pointId: params.pointId,
      name: params.fileName,
      mimeType: params.mimeType,
      sizeBytes: params.sizeBytes,
      dataUrl: params.dataUrl,
      uploadedAt: new Date().toISOString(),
      storageLocation: 'cloud-drive',
      remoteUrl: directRes.driveViewUrl,
    };
  }

  // Persist immediately in browser IndexedDB + localStorage mirror so page refresh always retains it
  await saveFileToMirrorIdb(uploadedFile);
  const meta = readLocalDriveSyncMeta();
  const existingForPoint = (meta.filesIndexByPoint[params.pointId] || []).filter(
    (f) => f.id !== uploadedFile!.id
  );
  const updatedFilesIndex: Record<string, EvidenceFile[]> = {
    ...meta.filesIndexByPoint,
    [params.pointId]: [...existingForPoint, uploadedFile],
  };
  const updatedDeletedIds = (meta.deletedFileIds || []).filter((id) => id !== uploadedFile!.id);

  writeLocalDriveSyncMeta({
    ...meta,
    updatedAt: new Date().toISOString(),
    deletedFileIds: updatedDeletedIds,
    filesIndexByPoint: updatedFilesIndex,
  });

  if (isStaticGitHubPagesHost()) {
    void pushUpdatedManifestToGoogleDriveFromClient(
      updatedFilesIndex,
      meta.recordsMeta,
      meta.pointNotes
    ).then((newManifestId) => {
      if (newManifestId) {
        const latest = readLocalDriveSyncMeta();
        writeLocalDriveSyncMeta({
          ...latest,
          manifestFileId: newManifestId,
        });
      }
    });
  }

  return uploadedFile;
}

/**
 * Deletes an evidence file directly from the Google Drive synced manifest and mirror.
 */
export async function deleteEvidenceFileDirectlyFromDrive(
  fileId: string,
  pointId: string
): Promise<void> {
  await deleteFileFromMirrorIdb(fileId);
  const meta = readLocalDriveSyncMeta();
  const updatedIndex: Record<string, EvidenceFile[]> = { ...meta.filesIndexByPoint };
  if (pointId && updatedIndex[pointId]) {
    updatedIndex[pointId] = updatedIndex[pointId].filter((f) => f.id !== fileId);
    if (updatedIndex[pointId].length === 0) {
      delete updatedIndex[pointId];
    }
  } else {
    for (const pid of Object.keys(updatedIndex)) {
      updatedIndex[pid] = (updatedIndex[pid] || []).filter((f) => f.id !== fileId);
      if (updatedIndex[pid].length === 0) {
        delete updatedIndex[pid];
      }
    }
  }

  const deletedSet = new Set(meta.deletedFileIds || []);
  deletedSet.add(fileId);

  writeLocalDriveSyncMeta({
    ...meta,
    updatedAt: new Date().toISOString(),
    deletedFileIds: Array.from(deletedSet),
    filesIndexByPoint: updatedIndex,
  });

  if (!isStaticGitHubPagesHost()) {
    try {
      const res = await fetch(
        `/api/drive/file/${encodeURIComponent(fileId)}?pointId=${encodeURIComponent(
          pointId
        )}`,
        {
          method: 'DELETE',
        }
      );
      if (res.ok) return;
    } catch {
      // fall through
    }
  }

  try {
    await fetch(HARDCODED_APPS_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'deleteNqasFile',
        fileId,
        pointId,
      }),
    });
  } catch {
    // ignore
  }
}

const pointNoteSyncTimers = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Syncs per-point data entry / observation notes directly to Google Drive and local mirror.
 */
export async function syncPointNoteDirectlyToDrive(
  pointId: string,
  note: string,
  immediate = false
): Promise<void> {
  const meta = readLocalDriveSyncMeta();
  const updatedPointNotes: Record<string, string> = { ...(meta.pointNotes || {}) };
  const trimmed = (note || '').trim();
  if (trimmed) {
    updatedPointNotes[pointId] = trimmed;
  } else {
    delete updatedPointNotes[pointId];
  }

  writeLocalDriveSyncMeta({
    ...meta,
    updatedAt: new Date().toISOString(),
    pointNotes: updatedPointNotes,
  });

  const pushNow = async () => {
    const latestMeta = readLocalDriveSyncMeta();
    const latestNote = (latestMeta.pointNotes || {})[pointId] || '';
    if (!isStaticGitHubPagesHost()) {
      try {
        const res = await fetch('/api/drive/point-note', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ pointId, note: latestNote }),
        });
        if (res.ok) return;
      } catch {
        // fall through
      }
    }

    await pushUpdatedManifestToGoogleDriveFromClient(
      latestMeta.filesIndexByPoint,
      latestMeta.recordsMeta,
      latestMeta.pointNotes
    );
  };

  const prevTimer = pointNoteSyncTimers.get(pointId);
  if (prevTimer) {
    clearTimeout(prevTimer);
    pointNoteSyncTimers.delete(pointId);
  }

  if (immediate) {
    await pushNow();
    return;
  }

  const timer = setTimeout(() => {
    pointNoteSyncTimers.delete(pointId);
    void pushNow();
  }, 350);
  pointNoteSyncTimers.set(pointId, timer);
}

/**
 * Syncs updated Misal Cover 2026 record metadata directly to Google Drive and local mirror.
 */
export async function syncRecordMetaDirectlyToDrive(
  recordNo: string,
  updates: Partial<
    Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
  >
): Promise<void> {
  const meta = readLocalDriveSyncMeta();
  const updatedRecordsMeta: Record<string, RecordMetaOverride> = {
    ...meta.recordsMeta,
    [recordNo]: {
      ...(meta.recordsMeta[recordNo] || {}),
      ...updates,
      year: '2026',
    },
  };

  writeLocalDriveSyncMeta({
    ...meta,
    updatedAt: new Date().toISOString(),
    recordsMeta: updatedRecordsMeta,
  });

  if (!isStaticGitHubPagesHost()) {
    try {
      const res = await fetch('/api/drive/records-meta', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ recordNo, updates }),
      });
      if (res.ok) return;
    } catch {
      // fall through
    }
  }

  void pushUpdatedManifestToGoogleDriveFromClient(
    meta.filesIndexByPoint,
    updatedRecordsMeta,
    meta.pointNotes
  );
}

export function loadSavedRecordsMeta(): NqasMisalRecord[] {
  const meta = readLocalDriveSyncMeta();
  return applyRecordsMetaMap(meta.recordsMeta);
}

export function loadSavedFilesByPoint(): Record<string, EvidenceFile[]> {
  const meta = readLocalDriveSyncMeta();
  const deletedSet = new Set(meta.deletedFileIds || []);
  return mergeFilesByPointMaps(meta.filesIndexByPoint || {}, {}, deletedSet);
}

export function loadSavedPointNotes(): Record<string, string> {
  const meta = readLocalDriveSyncMeta();
  return meta.pointNotes || {};
}

export function loadCloudConfig(): CloudSyncConfig {
  return {
    githubRepoUrl: 'https://github.com/phc-bhada/nqas-2026-misal-cover',
    githubBranch: 'main',
    githubToken: '',
    targetDriveEmail: HARDCODED_DRIVE_EMAIL,
    targetDriveLabel: HARDCODED_DRIVE_LABEL,
    googleDriveFolderUrl: `https://drive.google.com/drive/my-drive?authuser=${HARDCODED_DRIVE_EMAIL}`,
    googleDriveFolderId: '',
    googleAppsScriptUrl: HARDCODED_APPS_SCRIPT_URL,
    googleAccessToken: '',
    googleClientId: '',
    isDriveVerified: true,
    autoUploadToDrive: true,
    savedDriveAccounts: [
      {
        id: 'drive_nhpbhada_official',
        label: HARDCODED_DRIVE_LABEL,
        email: HARDCODED_DRIVE_EMAIL,
        folderUrl: `https://drive.google.com/drive/my-drive?authuser=${HARDCODED_DRIVE_EMAIL}`,
        folderId: '',
        appsScriptUrl: HARDCODED_APPS_SCRIPT_URL,
      },
    ],
    lastSyncedAt: null,
  };
}

export function saveCloudConfig(_config: CloudSyncConfig): void {
  // No-op: Google Apps Script URL is hardcoded
}
