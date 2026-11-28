import { EvidenceFile, NQAS_RECORDS_2026, NqasMisalRecord } from '../data/nqasData';
import { createSampleEvidencePdf, createSampleEvidencePhoto } from './pdfMerger';

const DB_NAME = 'nqas_bhada_2026_db';
const DB_VERSION = 1;
const FILES_STORE = 'evidence_files';
const RECORDS_META_KEY = 'nqas_2026_records_meta_v1';
const SEEDED_FLAG_KEY = 'nqas_2026_initial_seed_v1';
const CLOUD_CONFIG_KEY = 'nqas_2026_cloud_config_nhpbhada_v2';

export const HARDCODED_DRIVE_EMAIL = 'nhpbhada@gmail.com';
export const HARDCODED_DRIVE_LABEL = 'NHP Bhada Official Drive (nhpbhada@gmail.com)';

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

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FILES_STORE)) {
        db.createObjectStore(FILES_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllEvidenceFiles(): Promise<Record<string, EvidenceFile[]>> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FILES_STORE, 'readonly');
      const store = tx.objectStore(FILES_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as EvidenceFile[];
        const grouped: Record<string, EvidenceFile[]> = {};
        for (const item of list) {
          if (!grouped[item.pointId]) {
            grouped[item.pointId] = [];
          }
          grouped[item.pointId].push(item);
        }
        resolve(grouped);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('IndexedDB load fallback:', err);
    return {};
  }
}

export async function saveEvidenceFileToDb(file: EvidenceFile): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FILES_STORE, 'readwrite');
    const store = tx.objectStore(FILES_STORE);
    store.put(file);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteEvidenceFileFromDb(fileId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FILES_STORE, 'readwrite');
    const store = tx.objectStore(FILES_STORE);
    store.delete(fileId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllEvidenceFilesFromDb(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FILES_STORE, 'readwrite');
    const store = tx.objectStore(FILES_STORE);
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Seeds initial 2026 sample PDF + Photo evidence on first run so the user immediately sees
 * working combined PDF merging (PDF + Photo together) and Completed vs Pending ("राहिलेले मुद्दे") tracking.
 */
export async function ensureInitialSeedFiles(): Promise<Record<string, EvidenceFile[]>> {
  const existing = await loadAllEvidenceFiles();
  const alreadySeeded = localStorage.getItem(SEEDED_FLAG_KEY);

  if (alreadySeeded || Object.keys(existing).length > 0) {
    return existing;
  }

  try {
    const firstRecord = NQAS_RECORDS_2026[0]; // ME A4.1
    const pt1 = firstRecord.points[0]; // RR-001
    const pt2 = firstRecord.points[1]; // RR-002

    const samplePdfDataUrl = await createSampleEvidencePdf(pt1, '2026');
    const samplePhotoDataUrl = createSampleEvidencePhoto(pt1, '2026');
    const samplePdf2DataUrl = await createSampleEvidencePdf(pt2, '2026');

    const seedFiles: EvidenceFile[] = [
      {
        id: 'seed_rr001_pdf',
        pointId: pt1.id,
        name: 'RR-001_Malaria_Case_Detection_Register_2026.pdf',
        mimeType: 'application/pdf',
        sizeBytes: Math.round(samplePdfDataUrl.length * 0.75),
        dataUrl: samplePdfDataUrl,
        uploadedAt: '2026-04-05T10:30:00.000Z',
        storageLocation: 'local-indexeddb',
      },
      {
        id: 'seed_rr001_photo',
        pointId: pt1.id,
        name: 'RR-001_Lab_Register_Photo_2026.png',
        mimeType: 'image/png',
        sizeBytes: Math.round(samplePhotoDataUrl.length * 0.75),
        dataUrl: samplePhotoDataUrl,
        uploadedAt: '2026-04-05T10:32:00.000Z',
        storageLocation: 'local-indexeddb',
      },
      {
        id: 'seed_rr002_pdf',
        pointId: pt2.id,
        name: 'RR-002_Chemoprophylaxis_Protocol_2026.pdf',
        mimeType: 'application/pdf',
        sizeBytes: Math.round(samplePdf2DataUrl.length * 0.75),
        dataUrl: samplePdf2DataUrl,
        uploadedAt: '2026-04-06T11:15:00.000Z',
        storageLocation: 'local-indexeddb',
      },
    ];

    for (const f of seedFiles) {
      await saveEvidenceFileToDb(f);
    }
    localStorage.setItem(SEEDED_FLAG_KEY, 'true');
    return await loadAllEvidenceFiles();
  } catch (err) {
    console.error('Seed error:', err);
    return existing;
  }
}

export function loadSavedRecordsMeta(): NqasMisalRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_META_KEY);
    if (!raw) return NQAS_RECORDS_2026;
    const parsed = JSON.parse(raw) as Record<
      string,
      { department?: string; fileNo?: string; startDate?: string; endDate?: string; year?: string }
    >;
    return NQAS_RECORDS_2026.map((rec) => {
      const custom = parsed[rec.recordNo];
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
  } catch {
    return NQAS_RECORDS_2026;
  }
}

export function saveRecordsMeta(records: NqasMisalRecord[]): void {
  const map: Record<
    string,
    { department: string; fileNo: string; startDate: string; endDate: string; year: string }
  > = {};
  for (const r of records) {
    map[r.recordNo] = {
      department: r.department,
      fileNo: r.fileNo,
      startDate: r.startDate,
      endDate: r.endDate,
      year: r.year,
    };
  }
  localStorage.setItem(RECORDS_META_KEY, JSON.stringify(map));
}

export function loadCloudConfig(): CloudSyncConfig {
  const defaults: CloudSyncConfig = {
    githubRepoUrl: 'https://github.com/phc-bhada/nqas-2026-misal-cover',
    githubBranch: 'main',
    githubToken: '',
    targetDriveEmail: HARDCODED_DRIVE_EMAIL,
    targetDriveLabel: HARDCODED_DRIVE_LABEL,
    googleDriveFolderUrl: `https://drive.google.com/drive/my-drive?authuser=${HARDCODED_DRIVE_EMAIL}`,
    googleDriveFolderId: '',
    googleAppsScriptUrl: '',
    googleAccessToken: '',
    googleClientId: '',
    isDriveVerified: false,
    autoUploadToDrive: true,
    savedDriveAccounts: [
      {
        id: 'drive_nhpbhada_official',
        label: HARDCODED_DRIVE_LABEL,
        email: HARDCODED_DRIVE_EMAIL,
        folderUrl: `https://drive.google.com/drive/my-drive?authuser=${HARDCODED_DRIVE_EMAIL}`,
        folderId: '',
        appsScriptUrl: '',
      },
    ],
    lastSyncedAt: null,
  };
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<CloudSyncConfig>;
    return {
      ...defaults,
      ...parsed,
      targetDriveEmail: parsed.targetDriveEmail || HARDCODED_DRIVE_EMAIL,
      targetDriveLabel: parsed.targetDriveLabel || HARDCODED_DRIVE_LABEL,
      savedDriveAccounts:
        parsed.savedDriveAccounts && parsed.savedDriveAccounts.length > 0
          ? parsed.savedDriveAccounts
          : defaults.savedDriveAccounts,
    };
  } catch {
    return defaults;
  }
}

export function saveCloudConfig(config: CloudSyncConfig): void {
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(config));
}
