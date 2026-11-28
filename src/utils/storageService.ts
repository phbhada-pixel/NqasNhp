import { ALL_NQAS_POINTS, EvidenceFile, NQAS_RECORDS_2026, NqasMisalRecord } from '../data/nqasData';
import {
  buildDriveDownloadUrl,
  extractDriveFileId,
  uploadToGoogleDriveDirect,
} from './directDriveService';
import {
  DriveLockState,
  DriveSyncStatus,
  EMPTY_LOCK_STATE,
  LockTargetType,
  ManifestLockPayloadLike,
  applyLockToggle,
  decodeBase64Utf8Json,
  embedLocksIntoRecordsMeta,
  extractLocksFromManifestPayload,
  isFileLocked,
  isPointLocked,
  isRecordLocked,
  nextDriveSyncStatus,
  normalizeLockState,
} from './nqasLogic';

export const HARDCODED_DRIVE_EMAIL = 'nhpbhada@gmail.com';
export const HARDCODED_DRIVE_LABEL = 'NHP Bhada Official Drive (nhpbhada@gmail.com)';
export const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

const DRIVE_MIRROR_DB_NAME = 'nqas_2026_drive_sync_mirror_v3';
const DRIVE_MIRROR_STORE_NAME = 'synced_files';
const DRIVE_META_STORAGE_KEY = 'nqas_2026_drive_sync_meta_v3';

const LEGACY_LOCAL_STORAGE_KEYS = [
  DRIVE_META_STORAGE_KEY,
  'nqas_2026_files_v1',
  'nqas_2026_notes_v1',
  'nqas_2026_records_meta_v1',
  'nqas_cloud_config_v1',
];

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

type RecordMetaMap = Record<string, RecordMetaOverride | Record<string, unknown>>;

interface InMemoryDriveState {
  manifestFileId: string;
  updatedAt: string;
  recordsMeta: RecordMetaMap;
  pointNotes: Record<string, string>;
  deletedFileIds: string[];
  filesIndexByPoint: Record<string, EvidenceFile[]>;
  locks: DriveLockState;
}

let inMemoryDriveState: InMemoryDriveState = {
  manifestFileId: '',
  updatedAt: '',
  recordsMeta: {},
  pointNotes: {},
  deletedFileIds: [],
  filesIndexByPoint: {},
  locks: {
    lockedPoints: {},
    lockedRecords: {},
    lockedFileIds: {},
  },
};

type DriveSyncStatusListener = (status: DriveSyncStatus) => void;
const driveSyncStatusListeners = new Set<DriveSyncStatusListener>();
const pendingDebouncePointIds = new Set<string>();
let activeDriveWriteCount = 0;
let currentDriveSyncStatus: DriveSyncStatus = 'idle';
let savedStatusResetTimer: ReturnType<typeof setTimeout> | null = null;

function setAndBroadcastDriveSyncStatus(status: DriveSyncStatus): void {
  if (currentDriveSyncStatus === status) return;
  currentDriveSyncStatus = status;
  for (const listener of driveSyncStatusListeners) {
    try {
      listener(status);
    } catch {
      // ignore listener errors
    }
  }
}

function updateDriveSyncProgress(lastWriteSucceeded = true): void {
  if (savedStatusResetTimer) {
    clearTimeout(savedStatusResetTimer);
    savedStatusResetTimer = null;
  }
  const totalActive = activeDriveWriteCount + pendingDebouncePointIds.size;
  const nextStatus = nextDriveSyncStatus(totalActive, lastWriteSucceeded);
  setAndBroadcastDriveSyncStatus(nextStatus);
  if (nextStatus === 'saved' || nextStatus === 'error') {
    savedStatusResetTimer = setTimeout(() => {
      savedStatusResetTimer = null;
      if (activeDriveWriteCount + pendingDebouncePointIds.size === 0) {
        setAndBroadcastDriveSyncStatus('idle');
      }
    }, 2600);
  }
}

function beginTrackedDriveWrite(): void {
  activeDriveWriteCount += 1;
  updateDriveSyncProgress(true);
}

function finishTrackedDriveWrite(succeeded = true): void {
  activeDriveWriteCount = Math.max(0, activeDriveWriteCount - 1);
  updateDriveSyncProgress(succeeded);
}

export function getCurrentDriveSyncStatus(): DriveSyncStatus {
  return currentDriveSyncStatus;
}

export function subscribeDriveSyncStatus(listener: DriveSyncStatusListener): () => void {
  driveSyncStatusListeners.add(listener);
  return () => {
    driveSyncStatusListeners.delete(listener);
  };
}

function isStaticGitHubPagesHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.endsWith('github.io') ||
    Boolean((window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__)
  );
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
  if (!file.dataUrl || !file.dataUrl.startsWith('data:')) return;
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

async function pruneMirrorIdbToActiveIds(activeIds: Set<string>): Promise<void> {
  const db = await openDriveMirrorIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRIVE_MIRROR_STORE_NAME, 'readwrite');
      const store = tx.objectStore(DRIVE_MIRROR_STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const keys = req.result || [];
        for (const k of keys) {
          if (typeof k === 'string' && !activeIds.has(k)) {
            store.delete(k);
          }
        }
      };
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

async function loadCachedDataUrlsFromMirrorIdb(): Promise<Map<string, string>> {
  const db = await openDriveMirrorIdb();
  const map = new Map<string, string>();
  if (!db) return map;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRIVE_MIRROR_STORE_NAME, 'readonly');
      const req = tx.objectStore(DRIVE_MIRROR_STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result || []) as EvidenceFile[];
        for (const r of rows) {
          if (!r || !r.dataUrl || !r.dataUrl.startsWith('data:')) continue;
          const canonicalId =
            r.driveFileId || extractDriveFileId(r.remoteUrl || r.dataUrl || r.id) || r.id;
          if (canonicalId) {
            map.set(canonicalId, r.dataUrl);
          }
        }
        db.close();
        resolve(map);
      };
      req.onerror = () => {
        db.close();
        resolve(map);
      };
    } catch {
      db.close();
      resolve(map);
    }
  });
}

export function purgeAllLocalBrowserStorage(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore localStorage cleanup errors
  }
}

export interface DriveSyncedState {
  filesByPoint: Record<string, EvidenceFile[]>;
  records: NqasMisalRecord[];
  pointNotes: Record<string, string>;
  locks: DriveLockState;
  updatedAt: string | null;
}

function applyRecordsMetaMap(
  recordsMeta?: RecordMetaMap
): NqasMisalRecord[] {
  if (!recordsMeta) return NQAS_RECORDS_2026;
  return NQAS_RECORDS_2026.map((r) => {
    const custom = recordsMeta[r.recordNo] as RecordMetaOverride | undefined;
    if (!custom || typeof custom !== 'object') return r;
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
  deletedFileIds: Set<string>,
  cachedDataUrls: Map<string, string>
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

      const cachedDataUrl = cachedDataUrls.get(canonicalId);
      const cleanDataUrl =
        item.dataUrl && item.dataUrl.startsWith('data:')
          ? item.dataUrl
          : cachedDataUrl && cachedDataUrl.startsWith('data:')
          ? cachedDataUrl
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

async function pushUpdatedManifestToGoogleDriveFromClient(
  filesByPoint: Record<string, EvidenceFile[]>,
  recordsMeta: RecordMetaMap,
  pointNotes: Record<string, string>,
  deletedFileIds: string[] = [],
  locks: DriveLockState = inMemoryDriveState.locks
): Promise<string | null> {
  try {
    const strippedFilesByPoint: Record<string, Array<Omit<EvidenceFile, 'dataUrl'>>> = {};
    for (const pid of Object.keys(filesByPoint)) {
      strippedFilesByPoint[pid] = (filesByPoint[pid] || []).map(({ dataUrl: _omit, ...rest }) => ({
        ...rest,
        driveFileId: rest.driveFileId || extractDriveFileId(rest.remoteUrl || rest.id) || undefined,
      }));
    }
    const cleanLocks = normalizeLockState(locks);
    const mergedRecordsMeta = embedLocksIntoRecordsMeta(recordsMeta, cleanLocks);
    inMemoryDriveState.recordsMeta = mergedRecordsMeta;
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      filesByPoint: strippedFilesByPoint,
      deletedFileIds,
      recordsMeta: mergedRecordsMeta,
      pointNotes,
      lockedPoints: cleanLocks.lockedPoints,
      lockedRecords: cleanLocks.lockedRecords,
      lockedFileIds: cleanLocks.lockedFileIds,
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
 * or cross-origin Apps Script `getNqasFile`), caches binary payload for the active fileId, and returns dataUrl.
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
        `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(driveId)}&_t=${Date.now()}`,
        { method: 'GET', redirect: 'follow' }
      );
      if (scriptRes.ok) {
        const scriptJson = (await scriptRes.json()) as {
          ok?: boolean;
          trashed?: boolean;
          dataUrl?: string;
          base64Data?: string;
          mimeType?: string;
        };
        if (scriptJson.trashed) {
          await deleteFileFromMirrorIdb(driveId);
          return null;
        }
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

async function applyAuthoritativeRemoteSnapshot(
  remote: {
    manifestFileId?: string;
    updatedAt?: string;
    filesByPoint?: Record<string, EvidenceFile[]>;
    deletedFileIds?: string[];
    recordsMeta?: RecordMetaMap;
    pointNotes?: Record<string, string>;
    lockedPoints?: Record<string, boolean>;
    lockedRecords?: Record<string, boolean>;
    lockedFileIds?: Record<string, boolean>;
  },
  cachedDataUrls: Map<string, string>
): Promise<DriveSyncedState> {
  const deletedSet = new Set<string>(remote.deletedFileIds || []);
  const normalizedFiles = normalizeRemoteFilesMap(
    remote.filesByPoint || {},
    deletedSet,
    cachedDataUrls
  );

  const activeIds = new Set<string>();
  for (const pid of Object.keys(normalizedFiles)) {
    for (const f of normalizedFiles[pid] || []) {
      activeIds.add(f.id);
      if (f.driveFileId) activeIds.add(f.driveFileId);
    }
  }
  await pruneMirrorIdbToActiveIds(activeIds);

  const recordsMeta = remote.recordsMeta || {};
  const pointNotes = remote.pointNotes || {};
  const lockResolution = extractLocksFromManifestPayload(remote, inMemoryDriveState.locks);
  const locks = lockResolution.locks;
  const updatedAt = remote.updatedAt || new Date().toISOString();

  inMemoryDriveState = {
    manifestFileId: remote.manifestFileId || inMemoryDriveState.manifestFileId,
    updatedAt,
    recordsMeta,
    pointNotes,
    deletedFileIds: Array.from(deletedSet),
    filesIndexByPoint: normalizedFiles,
    locks,
  };

  return {
    filesByPoint: normalizedFiles,
    records: applyRecordsMetaMap(recordsMeta),
    pointNotes,
    locks,
    updatedAt,
  };
}

/**
 * Directly syncs all uploaded evidence files, point data entry notes, and Misal Cover 2026 metadata
 * strictly from Google Drive as the single source of truth (never stores or resurrects deleted files locally).
 */
export async function syncStateDirectlyFromDrive(forceSync = false): Promise<DriveSyncedState> {
  purgeAllLocalBrowserStorage();

  const cachedDataUrls = await loadCachedDataUrlsFromMirrorIdb();
  for (const pid of Object.keys(inMemoryDriveState.filesIndexByPoint || {})) {
    for (const f of inMemoryDriveState.filesIndexByPoint[pid] || []) {
      if (f && f.dataUrl && f.dataUrl.startsWith('data:')) {
        const fid = f.driveFileId || extractDriveFileId(f.remoteUrl || f.id) || f.id;
        if (fid && !cachedDataUrls.has(fid)) {
          cachedDataUrls.set(fid, f.dataUrl);
        }
      }
    }
  }

  // 1. Server-side Google Drive proxy endpoint (/api/drive/state) when running inside AI Studio
  if (!isStaticGitHubPagesHost()) {
    try {
      const params = new URLSearchParams();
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
          recordsMeta?: RecordMetaMap;
          pointNotes?: Record<string, string>;
          lockedPoints?: Record<string, boolean>;
          lockedRecords?: Record<string, boolean>;
          lockedFileIds?: Record<string, boolean>;
        };
        if (json.ok) {
          return await applyAuthoritativeRemoteSnapshot(json, cachedDataUrls);
        }
      }
    } catch {
      // fall through to direct Apps Script sync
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
        recordsMeta?: RecordMetaMap;
        pointNotes?: Record<string, string>;
        lockedPoints?: Record<string, boolean>;
        lockedRecords?: Record<string, boolean>;
        lockedFileIds?: Record<string, boolean>;
        manifest?: {
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          deletedFileIds?: string[];
          recordsMeta?: RecordMetaMap;
          pointNotes?: Record<string, string>;
          lockedPoints?: Record<string, boolean>;
          lockedRecords?: Record<string, boolean>;
          lockedFileIds?: Record<string, boolean>;
        };
      };
      const source = scriptJson.manifest || scriptJson;
      if (
        scriptJson.ok &&
        (scriptJson.supportsListAndRead ||
          source.filesByPoint !== undefined ||
          source.pointNotes !== undefined ||
          source.recordsMeta !== undefined)
      ) {
        let lockResolution = extractLocksFromManifestPayload(source, inMemoryDriveState.locks);
        const manifestIdToRead =
          (scriptJson.manifestFileId && scriptJson.manifestFileId.length > 5
            ? scriptJson.manifestFileId
            : inMemoryDriveState.manifestFileId) || '';

        if (!lockResolution.hasAuthoritativeLocks && manifestIdToRead) {
          try {
            const manifestRes = await fetch(
              `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(
                manifestIdToRead
              )}&_t=${Date.now()}`,
              { method: 'GET', redirect: 'follow' }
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

        return await applyAuthoritativeRemoteSnapshot(
          {
            manifestFileId: scriptJson.manifestFileId,
            updatedAt: source.updatedAt,
            filesByPoint: source.filesByPoint || {},
            deletedFileIds: source.deletedFileIds || [],
            recordsMeta: source.recordsMeta || {},
            pointNotes: source.pointNotes || {},
            lockedPoints: lockResolution.locks.lockedPoints,
            lockedRecords: lockResolution.locks.lockedRecords,
            lockedFileIds: lockResolution.locks.lockedFileIds,
          },
          cachedDataUrls
        );
      }
    }
  } catch {
    // ignore network errors on initial check
  }

  return {
    filesByPoint: inMemoryDriveState.filesIndexByPoint,
    records: applyRecordsMetaMap(inMemoryDriveState.recordsMeta),
    pointNotes: inMemoryDriveState.pointNotes,
    locks: inMemoryDriveState.locks,
    updatedAt: inMemoryDriveState.updatedAt || null,
  };
}

/**
 * Uploads an evidence PDF or Photo directly to Google Drive via the hardcoded Apps Script URL,
 * updates the Drive manifest, and returns the synced EvidenceFile.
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
  if (isPointLocked(params.pointId, inMemoryDriveState.locks)) {
    throw new Error('हा मुद्दा लॉक केलेला आहे. अपलोड करण्यासाठी आधी अनलॉक करा.');
  }
  beginTrackedDriveWrite();
  let succeeded = false;
  try {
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

    await saveFileToMirrorIdb(uploadedFile);
    const existingForPoint = (inMemoryDriveState.filesIndexByPoint[params.pointId] || []).filter(
      (f) => f.id !== uploadedFile!.id
    );
    const updatedFilesIndex: Record<string, EvidenceFile[]> = {
      ...inMemoryDriveState.filesIndexByPoint,
      [params.pointId]: [...existingForPoint, uploadedFile],
    };
    const updatedDeletedIds = (inMemoryDriveState.deletedFileIds || []).filter(
      (id) => id !== uploadedFile!.id
    );

    inMemoryDriveState = {
      ...inMemoryDriveState,
      updatedAt: new Date().toISOString(),
      deletedFileIds: updatedDeletedIds,
      filesIndexByPoint: updatedFilesIndex,
    };

    if (isStaticGitHubPagesHost()) {
      const newManifestId = await pushUpdatedManifestToGoogleDriveFromClient(
        updatedFilesIndex,
        inMemoryDriveState.recordsMeta,
        inMemoryDriveState.pointNotes,
        updatedDeletedIds
      );
      if (newManifestId) {
        inMemoryDriveState.manifestFileId = newManifestId;
      }
    }

    succeeded = true;
    return uploadedFile;
  } finally {
    finishTrackedDriveWrite(succeeded);
  }
}

/**
 * Deletes an evidence file directly from Google Drive and updates the Drive manifest.
 */
export async function deleteEvidenceFileDirectlyFromDrive(
  fileId: string,
  pointId: string
): Promise<boolean> {
  if (isFileLocked(fileId, pointId, inMemoryDriveState.locks)) {
    return false;
  }
  beginTrackedDriveWrite();
  let succeeded = false;
  try {
    await deleteFileFromMirrorIdb(fileId);
    const updatedIndex: Record<string, EvidenceFile[]> = {
      ...inMemoryDriveState.filesIndexByPoint,
    };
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

    const deletedSet = new Set(inMemoryDriveState.deletedFileIds || []);
    deletedSet.add(fileId);
    const deletedList = Array.from(deletedSet);

    inMemoryDriveState = {
      ...inMemoryDriveState,
      updatedAt: new Date().toISOString(),
      deletedFileIds: deletedList,
      filesIndexByPoint: updatedIndex,
    };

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
        if (res.ok) {
          succeeded = true;
          return true;
        }
        if (res.status === 403) {
          succeeded = false;
          return false;
        }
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

    await pushUpdatedManifestToGoogleDriveFromClient(
      updatedIndex,
      inMemoryDriveState.recordsMeta,
      inMemoryDriveState.pointNotes,
      deletedList
    );
    succeeded = true;
    return true;
  } finally {
    finishTrackedDriveWrite(succeeded);
  }
}

const pointNoteSyncTimers = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Syncs per-point data entry / observation notes directly to Google Drive.
 */
export async function syncPointNoteDirectlyToDrive(
  pointId: string,
  note: string,
  immediate = false
): Promise<void> {
  if (isPointLocked(pointId, inMemoryDriveState.locks)) {
    return;
  }
  const updatedPointNotes: Record<string, string> = { ...(inMemoryDriveState.pointNotes || {}) };
  const trimmed = (note || '').trim();
  if (trimmed) {
    updatedPointNotes[pointId] = trimmed;
  } else {
    delete updatedPointNotes[pointId];
  }

  inMemoryDriveState = {
    ...inMemoryDriveState,
    updatedAt: new Date().toISOString(),
    pointNotes: updatedPointNotes,
  };

  const pushNow = async () => {
    beginTrackedDriveWrite();
    pendingDebouncePointIds.delete(pointId);
    let succeeded = false;
    try {
      const latestNote = (inMemoryDriveState.pointNotes || {})[pointId] || '';
      if (!isStaticGitHubPagesHost()) {
        try {
          const res = await fetch('/api/drive/point-note', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pointId, note: latestNote }),
          });
          if (res.ok) {
            succeeded = true;
            return;
          }
        } catch {
          // fall through
        }
      }

      await pushUpdatedManifestToGoogleDriveFromClient(
        inMemoryDriveState.filesIndexByPoint,
        inMemoryDriveState.recordsMeta,
        inMemoryDriveState.pointNotes,
        inMemoryDriveState.deletedFileIds
      );
      succeeded = true;
    } finally {
      finishTrackedDriveWrite(succeeded);
    }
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

  pendingDebouncePointIds.add(pointId);
  updateDriveSyncProgress(true);
  const timer = setTimeout(() => {
    pointNoteSyncTimers.delete(pointId);
    void pushNow();
  }, 350);
  pointNoteSyncTimers.set(pointId, timer);
}

/**
 * Syncs updated Misal Cover 2026 record metadata directly to Google Drive.
 */
export async function syncRecordMetaDirectlyToDrive(
  recordNo: string,
  updates: Partial<
    Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
  >
): Promise<void> {
  if (isRecordLocked(recordNo, inMemoryDriveState.locks)) {
    return;
  }
  beginTrackedDriveWrite();
  let succeeded = false;
  try {
    const prevMeta = (inMemoryDriveState.recordsMeta[recordNo] || {}) as RecordMetaOverride;
    const updatedRecordsMeta: RecordMetaMap = {
      ...inMemoryDriveState.recordsMeta,
      [recordNo]: {
        ...prevMeta,
        ...updates,
        year: '2026',
      },
    };

    inMemoryDriveState = {
      ...inMemoryDriveState,
      updatedAt: new Date().toISOString(),
      recordsMeta: updatedRecordsMeta,
    };

    if (!isStaticGitHubPagesHost()) {
      try {
        const res = await fetch('/api/drive/records-meta', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ recordNo, updates }),
        });
        if (res.ok) {
          succeeded = true;
          return;
        }
      } catch {
        // fall through
      }
    }

    await pushUpdatedManifestToGoogleDriveFromClient(
      inMemoryDriveState.filesIndexByPoint,
      updatedRecordsMeta,
      inMemoryDriveState.pointNotes,
      inMemoryDriveState.deletedFileIds
    );
    succeeded = true;
  } finally {
    finishTrackedDriveWrite(succeeded);
  }
}

/**
 * Toggles lock state for a Point, Misal Cover Record, or individual Evidence File and syncs to Google Drive.
 */
export async function syncLockStateDirectlyToDrive(
  targetType: LockTargetType,
  targetId: string,
  locked: boolean
): Promise<DriveLockState> {
  beginTrackedDriveWrite();
  let succeeded = false;
  try {
    const nextLocks = applyLockToggle(inMemoryDriveState.locks, targetType, targetId, locked);
    inMemoryDriveState = {
      ...inMemoryDriveState,
      updatedAt: new Date().toISOString(),
      recordsMeta: embedLocksIntoRecordsMeta(inMemoryDriveState.recordsMeta, nextLocks),
      locks: nextLocks,
    };

    if (!isStaticGitHubPagesHost()) {
      try {
        const res = await fetch('/api/drive/locks', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ targetType, targetId, locked }),
        });
        if (res.ok) {
          succeeded = true;
          return nextLocks;
        }
      } catch {
        // fall through to direct manifest push
      }
    }

    await pushUpdatedManifestToGoogleDriveFromClient(
      inMemoryDriveState.filesIndexByPoint,
      inMemoryDriveState.recordsMeta,
      inMemoryDriveState.pointNotes,
      inMemoryDriveState.deletedFileIds,
      nextLocks
    );
    succeeded = true;
    return nextLocks;
  } finally {
    finishTrackedDriveWrite(succeeded);
  }
}

export function loadSavedRecordsMeta(): NqasMisalRecord[] {
  return applyRecordsMetaMap(inMemoryDriveState.recordsMeta);
}

export function loadSavedFilesByPoint(): Record<string, EvidenceFile[]> {
  return inMemoryDriveState.filesIndexByPoint || {};
}

export function loadSavedPointNotes(): Record<string, string> {
  return inMemoryDriveState.pointNotes || {};
}

export function loadSavedLocks(): DriveLockState {
  return inMemoryDriveState.locks || EMPTY_LOCK_STATE;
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
