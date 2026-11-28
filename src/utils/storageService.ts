import { ALL_NQAS_POINTS, EvidenceFile, NQAS_RECORDS_2026, NqasMisalRecord } from '../data/nqasData';
import {
  buildDriveDownloadUrl,
  extractDriveFileId,
  uploadToGoogleDriveDirect,
} from './directDriveService';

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

function sanitizeDataUrlForHost(file: EvidenceFile): string {
  const raw = file.dataUrl || '';
  if (raw.startsWith('data:')) return raw;
  if (isStaticGitHubPagesHost() && raw.startsWith('/api/drive/file/')) {
    return '';
  }
  return raw;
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
      compactIndex[pid] = (meta.filesIndexByPoint[pid] || []).map((f) => {
        const driveId = f.driveFileId || extractDriveFileId(f.remoteUrl || f.dataUrl || f.id);
        return {
          ...f,
          driveFileId: driveId || f.driveFileId,
          dataUrl:
            f.dataUrl && f.dataUrl.length > 180_000
              ? isStaticGitHubPagesHost()
                ? ''
                : `/api/drive/file/${encodeURIComponent(
                    driveId || f.id
                  )}?mimeType=${encodeURIComponent(f.mimeType)}&name=${encodeURIComponent(
                    f.name
                  )}`
              : sanitizeDataUrlForHost(f),
        };
      });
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

function resolveCanonicalPointId(
  rawPointId: string,
  fileMeta: Partial<EvidenceFile> & { recordNo?: string; rrNo?: string }
): string {
  if (rawPointId && ALL_NQAS_POINTS.some((p) => p.id === rawPointId)) {
    return rawPointId;
  }
  const recNo = (fileMeta.recordNo || '').trim();
  const rrNo = (fileMeta.rrNo || '').trim();
  if (recNo && rrNo) {
    const matched = ALL_NQAS_POINTS.find(
      (p) => p.recordNo === recNo && p.rrNo.toLowerCase() === rrNo.toLowerCase()
    );
    if (matched) return matched.id;
  }
  if (rawPointId) {
    const rrMatch = rawPointId.match(/(RR-\d+)/i);
    if (rrMatch) {
      const matched = ALL_NQAS_POINTS.find(
        (p) => p.rrNo.toLowerCase() === rrMatch[1].toLowerCase()
      );
      if (matched) return matched.id;
    }
  }
  return rawPointId;
}

function normalizeRemoteFilesMap(
  rawMap: Record<string, Array<EvidenceFile & { recordNo?: string; rrNo?: string }>> | undefined,
  deletedFileIds: Set<string>
): Record<string, EvidenceFile[]> {
  const normalized: Record<string, EvidenceFile[]> = {};
  if (!rawMap) return normalized;

  for (const rawPid of Object.keys(rawMap)) {
    for (const item of rawMap[rawPid] || []) {
      if (!item) continue;
      const driveId =
        item.driveFileId || extractDriveFileId(item.remoteUrl || item.dataUrl || item.id);
      const canonicalId = driveId || item.id;
      if (!canonicalId || deletedFileIds.has(canonicalId) || deletedFileIds.has(item.id)) {
        continue;
      }
      const canonicalPointId = resolveCanonicalPointId(item.pointId || rawPid, item);
      if (!canonicalPointId) continue;

      const cleanDataUrl =
        item.dataUrl && item.dataUrl.startsWith('data:')
          ? item.dataUrl
          : isStaticGitHubPagesHost()
          ? ''
          : driveId
          ? `/api/drive/file/${encodeURIComponent(driveId)}?mimeType=${encodeURIComponent(
              item.mimeType || 'application/pdf'
            )}&name=${encodeURIComponent(item.name || 'evidence.pdf')}`
          : '';

      const normalizedItem: EvidenceFile = {
        id: canonicalId,
        driveFileId: driveId || undefined,
        pointId: canonicalPointId,
        name: item.name || 'Evidence_2026.pdf',
        mimeType:
          item.mimeType === 'image/png' || item.mimeType === 'image/jpeg'
            ? item.mimeType
            : 'application/pdf',
        sizeBytes: Number(item.sizeBytes) || 0,
        dataUrl: cleanDataUrl,
        uploadedAt: item.uploadedAt || new Date().toISOString(),
        storageLocation: 'cloud-drive',
        remoteUrl:
          item.remoteUrl ||
          (driveId ? `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/view` : undefined),
      };

      if (!normalized[canonicalPointId]) normalized[canonicalPointId] = [];
      if (!normalized[canonicalPointId].some((x) => x.id === normalizedItem.id)) {
        normalized[canonicalPointId].push(normalizedItem);
      }
    }
  }
  return normalized;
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
      if (!f) continue;
      const fid = f.driveFileId || extractDriveFileId(f.remoteUrl || f.dataUrl || f.id) || f.id;
      if (deletedFileIds.has(fid) || deletedFileIds.has(f.id)) continue;
      byId.set(fid, {
        ...f,
        id: fid,
        driveFileId: f.driveFileId || extractDriveFileId(f.remoteUrl || f.dataUrl || f.id) || undefined,
        dataUrl: sanitizeDataUrlForHost(f),
      });
    }
    for (const f of primary[pid] || []) {
      if (!f) continue;
      const fid = f.driveFileId || extractDriveFileId(f.remoteUrl || f.dataUrl || f.id) || f.id;
      if (deletedFileIds.has(fid) || deletedFileIds.has(f.id)) continue;
      const existing = byId.get(fid);
      // Prefer data: base64 URL if present in either source for instant inline PDF rendering
      const cleanPrimaryDataUrl = sanitizeDataUrlForHost(f);
      const cleanExistingDataUrl = existing ? sanitizeDataUrlForHost(existing) : '';
      const preferredDataUrl = cleanExistingDataUrl.startsWith('data:')
        ? cleanExistingDataUrl
        : cleanPrimaryDataUrl.startsWith('data:')
        ? cleanPrimaryDataUrl
        : cleanPrimaryDataUrl || cleanExistingDataUrl || '';
      byId.set(fid, {
        ...(existing || {}),
        ...f,
        id: fid,
        driveFileId:
          f.driveFileId ||
          existing?.driveFileId ||
          extractDriveFileId(f.remoteUrl || f.dataUrl || fid) ||
          undefined,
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
  pointNotes: Record<string, string>,
  deletedFileIds: string[] = []
): Promise<string | null> {
  try {
    const strippedFilesByPoint: Record<string, Array<Omit<EvidenceFile, 'dataUrl'>>> = {};
    for (const pid of Object.keys(filesByPoint)) {
      strippedFilesByPoint[pid] = (filesByPoint[pid] || []).map(({ dataUrl: _omit, ...rest }) => ({
        ...rest,
        driveFileId: rest.driveFileId || extractDriveFileId(rest.remoteUrl || rest.id) || undefined,
      }));
    }
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      filesByPoint: strippedFilesByPoint,
      deletedFileIds,
      recordsMeta,
      pointNotes,
    };
    const manifestJson = JSON.stringify(payload);
    const base64Data = btoa(unescape(encodeURIComponent(manifestJson)));

    const res = await fetch(HARDCODED_APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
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
 * Fetches an evidence PDF or Photo's real dataUrl directly from Google Drive (via local AI Studio proxy
 * or cross-origin Apps Script `getNqasFile`), caches it in IndexedDB, and returns the resolved dataUrl.
 */
export async function resolveAndCacheEvidenceDataUrl(
  file: EvidenceFile
): Promise<string | null> {
  if (file.dataUrl && file.dataUrl.startsWith('data:')) {
    return file.dataUrl;
  }

  const driveId =
    file.driveFileId || extractDriveFileId(file.remoteUrl || file.dataUrl || file.id);

  // 1. If on AI Studio backend, try local proxy JSON endpoint
  if (!isStaticGitHubPagesHost() && (driveId || file.dataUrl.startsWith('/api/drive/file/'))) {
    try {
      const proxyUrl = file.dataUrl.startsWith('/api/drive/file/')
        ? `${file.dataUrl}${file.dataUrl.includes('?') ? '&' : '?'}format=dataUrl`
        : `/api/drive/file/${encodeURIComponent(driveId)}?mimeType=${encodeURIComponent(
            file.mimeType
          )}&name=${encodeURIComponent(file.name)}&format=dataUrl`;
      const res = await fetch(proxyUrl, { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; dataUrl?: string };
        if (json.ok && json.dataUrl && json.dataUrl.startsWith('data:')) {
          await saveFileToMirrorIdb({ ...file, driveFileId: driveId || file.driveFileId, dataUrl: json.dataUrl });
          return json.dataUrl;
        }
      }
    } catch {
      // fall through to Apps Script direct fetch
    }
  }

  // 2. Cross-origin fetch via hardcoded Apps Script `getNqasFile` (works on GitHub Pages & everywhere)
  if (driveId) {
    try {
      const scriptRes = await fetch(
        `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(driveId)}`,
        { method: 'GET', redirect: 'follow' }
      );
      if (scriptRes.ok) {
        const scriptJson = (await scriptRes.json()) as {
          ok?: boolean;
          dataUrl?: string;
          base64Data?: string;
          mimeType?: string;
        };
        const resolvedDataUrl =
          scriptJson.dataUrl && scriptJson.dataUrl.startsWith('data:')
            ? scriptJson.dataUrl
            : scriptJson.base64Data
            ? `data:${scriptJson.mimeType || file.mimeType || 'application/pdf'};base64,${scriptJson.base64Data}`
            : '';
        if (scriptJson.ok && resolvedDataUrl) {
          await saveFileToMirrorIdb({
            ...file,
            driveFileId: driveId,
            dataUrl: resolvedDataUrl,
          });
          return resolvedDataUrl;
        }
      }
    } catch {
      // ignore if Apps Script hasn't been updated yet
    }
  }

  return null;
}

/**
 * Triggers a reliable download of any EvidenceFile on both AI Studio and GitHub Pages.
 */
export async function downloadEvidenceFile(file: EvidenceFile): Promise<void> {
  const driveId =
    file.driveFileId || extractDriveFileId(file.remoteUrl || file.dataUrl || file.id);

  let href = file.dataUrl && file.dataUrl.startsWith('data:') ? file.dataUrl : '';
  if (!href) {
    const resolved = await resolveAndCacheEvidenceDataUrl(file);
    if (resolved) href = resolved;
  }

  if (href) {
    const a = document.createElement('a');
    a.href = href;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  if (!isStaticGitHubPagesHost() && file.dataUrl) {
    const a = document.createElement('a');
    a.href = file.dataUrl;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  if (driveId) {
    const a = document.createElement('a');
    a.href = buildDriveDownloadUrl(driveId);
    a.download = file.name;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

/**
 * Directly syncs all uploaded evidence files, point data entry notes, and Misal Cover 2026 metadata
 * from Google Drive and merges with the browser's Google Drive Sync Mirror so data persists 100% across
 * both AI Studio and GitHub Pages.
 */
export async function syncStateDirectlyFromDrive(forceSync = false): Promise<DriveSyncedState> {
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
  let manifestFileId = localMeta.manifestFileId || '';

  const localTime = Date.parse(localMeta.updatedAt || '') || 0;

  // 1. Server-side Google Drive proxy endpoint (/api/drive/state) when running inside AI Studio
  if (!isStaticGitHubPagesHost()) {
    try {
      const params = new URLSearchParams();
      if (localMeta.manifestFileId) params.set('manifestFileId', localMeta.manifestFileId);
      if (forceSync) params.set('forceSync', '1');
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/drive/state${query}`, { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json = (await res.json()) as {
          ok: boolean;
          manifestFileId?: string;
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          deletedFileIds?: string[];
          recordsMeta?: Record<string, RecordMetaOverride>;
          pointNotes?: Record<string, string>;
        };
        if (json.ok) {
          for (const dId of json.deletedFileIds || []) deletedSet.add(dId);
          const remoteTime = Date.parse(json.updatedAt || '') || 0;
          const remoteIsNewer = remoteTime >= localTime || !localMeta.updatedAt;

          const normalizedRemoteFiles = normalizeRemoteFilesMap(json.filesByPoint, deletedSet);
          combinedFilesByPoint = mergeFilesByPointMaps(
            combinedFilesByPoint,
            normalizedRemoteFiles,
            deletedSet
          );
          combinedRecordsMeta = remoteIsNewer
            ? { ...combinedRecordsMeta, ...(json.recordsMeta || {}) }
            : { ...(json.recordsMeta || {}), ...combinedRecordsMeta };
          combinedPointNotes = remoteIsNewer
            ? { ...combinedPointNotes, ...(json.pointNotes || {}) }
            : { ...(json.pointNotes || {}), ...combinedPointNotes };
          latestUpdatedAt = json.updatedAt || latestUpdatedAt;
          manifestFileId = json.manifestFileId || manifestFileId;

          writeLocalDriveSyncMeta({
            manifestFileId,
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

  // 2. Direct browser sync from hardcoded Google Apps Script URL (GitHub Pages & static hosts)
  try {
    const scriptRes = await fetch(
      `${HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles&_t=${Date.now()}`,
      {
        method: 'GET',
        redirect: 'follow',
      }
    );
    if (scriptRes.ok) {
      const scriptJson = (await scriptRes.json()) as {
        ok?: boolean;
        supportsListAndRead?: boolean;
        manifestFileId?: string;
        updatedAt?: string;
        filesByPoint?: Record<string, EvidenceFile[]>;
        deletedFileIds?: string[];
        recordsMeta?: Record<string, RecordMetaOverride>;
        pointNotes?: Record<string, string>;
        manifest?: {
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          deletedFileIds?: string[];
          recordsMeta?: Record<string, RecordMetaOverride>;
          pointNotes?: Record<string, string>;
        };
      };
      const source = scriptJson.manifest || scriptJson;
      if (scriptJson.ok && (scriptJson.supportsListAndRead || source.filesByPoint || source.pointNotes || source.recordsMeta)) {
        for (const dId of source.deletedFileIds || []) deletedSet.add(dId);
        const remoteTime = Date.parse(source.updatedAt || '') || 0;
        const remoteIsNewer = remoteTime >= localTime || !localMeta.updatedAt;

        if (source.filesByPoint) {
          const normalizedRemoteFiles = normalizeRemoteFilesMap(source.filesByPoint, deletedSet);
          combinedFilesByPoint = mergeFilesByPointMaps(
            normalizedRemoteFiles,
            combinedFilesByPoint,
            deletedSet
          );
        }
        if (source.recordsMeta) {
          combinedRecordsMeta = remoteIsNewer
            ? { ...combinedRecordsMeta, ...source.recordsMeta }
            : { ...source.recordsMeta, ...combinedRecordsMeta };
        }
        if (source.pointNotes) {
          combinedPointNotes = remoteIsNewer
            ? { ...combinedPointNotes, ...source.pointNotes }
            : { ...source.pointNotes, ...combinedPointNotes };
        }
        latestUpdatedAt = source.updatedAt || latestUpdatedAt;
        manifestFileId = scriptJson.manifestFileId || manifestFileId;

        writeLocalDriveSyncMeta({
          manifestFileId,
          updatedAt: latestUpdatedAt || new Date().toISOString(),
          recordsMeta: combinedRecordsMeta,
          pointNotes: combinedPointNotes,
          deletedFileIds: Array.from(deletedSet),
          filesIndexByPoint: combinedFilesByPoint,
        });
      }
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

    const driveId = directRes.fileId || `drive_${params.pointId}_${Date.now()}`;
    uploadedFile = {
      id: driveId,
      driveFileId: directRes.fileId || undefined,
      pointId: params.pointId,
      name: params.fileName,
      mimeType: params.mimeType,
      sizeBytes: params.sizeBytes,
      dataUrl: params.dataUrl,
      uploadedAt: new Date().toISOString(),
      storageLocation: 'cloud-drive',
      remoteUrl:
        directRes.driveViewUrl ||
        (directRes.fileId ? `https://drive.google.com/file/d/${directRes.fileId}/view` : undefined),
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
      meta.pointNotes,
      updatedDeletedIds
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
    updatedIndex[pointId] = updatedIndex[pointId].filter(
      (f) => f.id !== fileId && f.driveFileId !== fileId
    );
    if (updatedIndex[pointId].length === 0) {
      delete updatedIndex[pointId];
    }
  } else {
    for (const pid of Object.keys(updatedIndex)) {
      updatedIndex[pid] = (updatedIndex[pid] || []).filter(
        (f) => f.id !== fileId && f.driveFileId !== fileId
      );
      if (updatedIndex[pid].length === 0) {
        delete updatedIndex[pid];
      }
    }
  }

  const deletedSet = new Set(meta.deletedFileIds || []);
  deletedSet.add(fileId);
  const deletedList = Array.from(deletedSet);

  writeLocalDriveSyncMeta({
    ...meta,
    updatedAt: new Date().toISOString(),
    deletedFileIds: deletedList,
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
      redirect: 'follow',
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

  void pushUpdatedManifestToGoogleDriveFromClient(
    updatedIndex,
    meta.recordsMeta,
    meta.pointNotes,
    deletedList
  );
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
      latestMeta.pointNotes,
      latestMeta.deletedFileIds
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
    meta.pointNotes,
    meta.deletedFileIds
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
