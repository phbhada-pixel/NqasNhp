import { EvidenceFile, NQAS_RECORDS_2026, NqasMisalRecord } from '../data/nqasData';
import { uploadToGoogleDriveDirect } from './directDriveService';

const LEGACY_DB_NAME = 'nqas_bhada_2026_db';
const LEGACY_LOCAL_KEYS = [
  'nqas_2026_records_meta_v1',
  'nqas_2026_initial_seed_v1',
  'nqas_2026_cloud_config_nhpbhada_v2',
];

export const HARDCODED_DRIVE_EMAIL = 'nhpbhada@gmail.com';
export const HARDCODED_DRIVE_LABEL = 'NHP Bhada Official Drive (nhpbhada@gmail.com)';
export const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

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

function isStaticGitHubPagesHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.endsWith('github.io') ||
    Boolean((window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__)
  );
}

/**
 * Purges any previously saved browser localStorage, sessionStorage, or IndexedDB data
 * so zero application data is ever stored locally in the browser.
 */
export function purgeAllLocalBrowserStorage(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (const key of LEGACY_LOCAL_KEYS) {
        window.localStorage.removeItem(key);
      }
      window.localStorage.clear();
    }
  } catch {
    // ignore storage errors
  }

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.clear();
    }
  } catch {
    // ignore storage errors
  }

  try {
    if (typeof window !== 'undefined' && window.indexedDB) {
      window.indexedDB.deleteDatabase(LEGACY_DB_NAME);
    }
  } catch {
    // ignore indexedDB errors
  }
}

export function applyRecordsMetaMap(
  recordsMeta?: Record<
    string,
    {
      department?: string;
      fileNo?: string;
      startDate?: string;
      endDate?: string;
      year?: string;
    }
  >
): NqasMisalRecord[] {
  if (!recordsMeta) return NQAS_RECORDS_2026;
  return NQAS_RECORDS_2026.map((rec) => {
    const custom = recordsMeta[rec.recordNo];
    if (!custom) return rec;
    return {
      ...rec,
      department: custom.department ?? rec.department,
      fileNo: custom.fileNo ?? rec.fileNo,
      startDate: custom.startDate ?? rec.startDate,
      endDate: custom.endDate ?? rec.endDate,
      year: custom.year ?? rec.year,
    };
  });
}

/**
 * Directly syncs all uploaded NQAS 2026 evidence files and Misal Cover record metadata from Google Drive.
 * Works both with the Express backend (/api/drive/state) and on static GitHub Pages (github.io)
 * by querying HARDCODED_APPS_SCRIPT_URL directly.
 */
export async function syncStateDirectlyFromDrive(verifyFiles = false): Promise<{
  filesByPoint: Record<string, EvidenceFile[]>;
  records: NqasMisalRecord[];
  updatedAt: string | null;
}> {
  purgeAllLocalBrowserStorage();

  // 1. Try server API route when not on static GitHub Pages
  if (!isStaticGitHubPagesHost()) {
    try {
      const res = await fetch(
        `/api/drive/state${verifyFiles ? '?verify=true' : ''}`,
        {
          method: 'GET',
          cache: 'no-store',
        }
      );
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json = (await res.json()) as {
          ok: boolean;
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          recordsMeta?: Record<
            string,
            {
              department?: string;
              fileNo?: string;
              startDate?: string;
              endDate?: string;
              year?: string;
            }
          >;
        };
        if (json && json.ok) {
          return {
            filesByPoint: json.filesByPoint || {},
            records: applyRecordsMetaMap(json.recordsMeta),
            updatedAt: json.updatedAt || null,
          };
        }
      }
    } catch {
      // fall through to direct Apps Script sync
    }
  }

  // 2. Direct browser sync from hardcoded Google Apps Script URL (for GitHub Pages / static hosting)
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
        recordsMeta?: Record<
          string,
          {
            department?: string;
            fileNo?: string;
            startDate?: string;
            endDate?: string;
            year?: string;
          }
        >;
        manifest?: {
          updatedAt?: string;
          filesByPoint?: Record<string, EvidenceFile[]>;
          recordsMeta?: Record<
            string,
            {
              department?: string;
              fileNo?: string;
              startDate?: string;
              endDate?: string;
              year?: string;
            }
          >;
        };
      };
      const source = scriptJson.manifest || scriptJson;
      return {
        filesByPoint: source.filesByPoint || {},
        records: applyRecordsMetaMap(source.recordsMeta),
        updatedAt: source.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // ignore network errors on initial check
  }

  return {
    filesByPoint: {},
    records: NQAS_RECORDS_2026,
    updatedAt: null,
  };
}

/**
 * Uploads an evidence PDF or Photo directly to Google Drive via the hardcoded Apps Script URL
 * and returns the synced EvidenceFile backed by Google Drive.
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
          return json.file;
        }
      }
    } catch {
      // fall through to direct Apps Script upload
    }
  }

  // Direct POST from browser to hardcoded Apps Script URL (works on GitHub Pages & everywhere)
  const directRes = await uploadToGoogleDriveDirect({
    appsScriptUrl: HARDCODED_APPS_SCRIPT_URL,
    fileName: `NQAS2026_${params.recordNo.replace(/\s+/g, '_')}_${params.rrNo}_${params.fileName}`,
    mimeType: params.mimeType,
    dataUrl: params.dataUrl,
    recordNo: params.recordNo,
    rrNo: params.rrNo,
  });

  return {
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

/**
 * Deletes an evidence file directly from the Google Drive synced manifest.
 */
export async function deleteEvidenceFileDirectlyFromDrive(
  fileId: string,
  pointId: string
): Promise<void> {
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

/**
 * Syncs updated Misal Cover 2026 record metadata directly to Google Drive.
 */
export async function syncRecordMetaDirectlyToDrive(
  recordNo: string,
  updates: Partial<
    Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
  >
): Promise<void> {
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

  try {
    await fetch(HARDCODED_APPS_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'updateRecordMeta',
        recordNo,
        updates,
      }),
    });
  } catch {
    // ignore
  }
}

export function loadSavedRecordsMeta(): NqasMisalRecord[] {
  return NQAS_RECORDS_2026;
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
  // No-op: local storage is disabled by user request
}
