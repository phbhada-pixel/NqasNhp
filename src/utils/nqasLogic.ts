import {
  ALL_NQAS_POINTS,
  AREAS_OF_CONCERN,
  EvidenceFile,
  NQAS_RECORDS_2026,
  NqasMisalRecord,
  NqasReferencePoint,
} from '../data/nqasData';

export type PointStatusFilter = 'all' | 'pending' | 'completed';

export interface NqasProgressStats {
  totalRecords: number;
  totalPoints: number;
  completedPoints: number;
  pendingPoints: number;
  completionPercentage: number;
  totalFilesUploaded: number;
  byArea: {
    areaCode: string;
    title: string;
    marathiTitle: string;
    total: number;
    completed: number;
    pending: number;
    percentage: number;
  }[];
}

export function isPointCompleted(
  pointId: string,
  filesByPoint: Record<string, EvidenceFile[]>,
  pointNotes?: Record<string, string>
): boolean {
  const files = filesByPoint[pointId];
  const hasFile = Array.isArray(files) && files.length > 0;
  const hasNote = Boolean(pointNotes && pointNotes[pointId] && pointNotes[pointId].trim().length > 0);
  return hasFile || hasNote;
}

export function computeNqasStats(
  records: NqasMisalRecord[],
  filesByPoint: Record<string, EvidenceFile[]>,
  pointNotes?: Record<string, string>
): NqasProgressStats {
  const allPoints = records.flatMap((r) => r.points);
  const totalPoints = allPoints.length;
  let completedPoints = 0;
  let totalFilesUploaded = 0;

  for (const pt of allPoints) {
    const files = filesByPoint[pt.id] || [];
    totalFilesUploaded += files.length;
    if (isPointCompleted(pt.id, filesByPoint, pointNotes)) {
      completedPoints += 1;
    }
  }

  const pendingPoints = totalPoints - completedPoints;
  const completionPercentage =
    totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;

  const byArea = AREAS_OF_CONCERN.map((area) => {
    const areaPoints = allPoints.filter((p) => p.areaCode === area.code);
    const areaCompleted = areaPoints.filter((p) =>
      isPointCompleted(p.id, filesByPoint, pointNotes)
    ).length;
    const areaTotal = areaPoints.length;
    const areaPending = areaTotal - areaCompleted;
    return {
      areaCode: area.code,
      title: area.title,
      marathiTitle: area.marathiTitle,
      total: areaTotal,
      completed: areaCompleted,
      pending: areaPending,
      percentage: areaTotal > 0 ? Math.round((areaCompleted / areaTotal) * 100) : 0,
    };
  });

  return {
    totalRecords: records.length,
    totalPoints,
    completedPoints,
    pendingPoints,
    completionPercentage,
    totalFilesUploaded,
    byArea,
  };
}

export interface FilterPointsParams {
  points?: NqasReferencePoint[];
  areaCode?: string; // 'ALL' or 'A'..'H'
  recordNo?: string; // 'ALL' or e.g. 'ME A4.1'
  subPointId?: string; // 'ALL' or e.g. 'ME_A4.1_1'
  status?: PointStatusFilter;
  searchQuery?: string;
  filesByPoint: Record<string, EvidenceFile[]>;
  pointNotes?: Record<string, string>;
}

export function filterNqasPoints({
  points = ALL_NQAS_POINTS,
  areaCode = 'ALL',
  recordNo = 'ALL',
  subPointId = 'ALL',
  status = 'all',
  searchQuery = '',
  filesByPoint,
  pointNotes,
}: FilterPointsParams): NqasReferencePoint[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return points.filter((pt) => {
    if (areaCode !== 'ALL' && pt.areaCode !== areaCode) {
      return false;
    }
    if (recordNo !== 'ALL' && pt.recordNo !== recordNo) {
      return false;
    }
    if (subPointId !== 'ALL' && pt.id !== subPointId) {
      return false;
    }
    const completed = isPointCompleted(pt.id, filesByPoint, pointNotes);
    if (status === 'completed' && !completed) {
      return false;
    }
    if (status === 'pending' && completed) {
      return false;
    }
    if (normalizedQuery) {
      const noteText = pointNotes?.[pt.id] || '';
      const hay = `${pt.recordNo} ${pt.rrNo} ${pt.description} ${pt.marathiCheckpoint} ${pt.meansOfVerification} ${pt.marathiMeansOfVerification} ${pt.assessmentMethod} ${pt.marathiAssessmentMethod} ${pt.measurableElement} ${pt.marathiMeasurableElement} ${pt.areaOfConcern} ${pt.srNo} ${noteText}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });
}

export function getRecordProgress(
  record: NqasMisalRecord,
  filesByPoint: Record<string, EvidenceFile[]>,
  pointNotes?: Record<string, string>
): { total: number; completed: number; pending: number; percentage: number } {
  const total = record.points.length;
  const completed = record.points.filter((pt) =>
    isPointCompleted(pt.id, filesByPoint, pointNotes)
  ).length;
  const pending = total - completed;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, pending, percentage };
}

export function generateGitHubRepoReadme(
  stats: NqasProgressStats,
  facilityName = 'प्राथमिक आरोग्य केंद्र भादा (PHC Bhada)',
  year = '2026'
): string {
  const areaRows = stats.byArea
    .map(
      (a) =>
        `| Area ${a.areaCode} | ${a.title} | ${a.total} | ${a.completed} | **${a.pending}** | ${a.percentage}% |`
    )
    .join('\n');

  return `# NQAS ${year} Misal Cover & Evidence Repository — ${facilityName}

National Quality Assurance Standards (NQAS) Digital Misal Cover & Evidence Management Project for **Year ${year}** (01/04/${year} – 31/03/${Number(year) + 1}).

## Summary Metrics (${year})
- **Total Misal Cover Records**: ${stats.totalRecords} (ME A4.1 to ME H3.1)
- **Total Checklist Reference Points**: ${stats.totalPoints}
- **Completed Points (पूर्ण मुद्दे)**: ${stats.completedPoints} (${stats.completionPercentage}%)
- **Pending Points (राहिलेले मुद्दे)**: ${stats.pendingPoints}
- **Total Uploaded Evidence Files (PDF/Photo)**: ${stats.totalFilesUploaded}

## Area of Concern Breakdown
| Code | Area of Concern | Total Points | Completed | Pending (राहिलेले) | Progress |
| :--- | :--- | :---: | :---: | :---: | :---: |
${areaRows}
`;
}

export function getDefaultRecords2026(): NqasMisalRecord[] {
  return NQAS_RECORDS_2026;
}

export interface NqasPieSlice {
  name: string;
  marathiLabel: string;
  statusKey: 'completed' | 'pending';
  value: number;
  percentage: number;
  fill: string;
}

export interface NqasAreaBarDatum {
  areaCode: string;
  name: string;
  title: string;
  marathiTitle: string;
  Completed: number;
  Pending: number;
  total: number;
  percentage: number;
}

export interface NqasChartData {
  pieData: NqasPieSlice[];
  areaBarData: NqasAreaBarDatum[];
}

export function buildChartDataFromStats(stats: NqasProgressStats): NqasChartData {
  const completedPct = stats.completionPercentage;
  const pendingPct =
    stats.totalPoints > 0 ? Math.max(0, 100 - completedPct) : 0;

  const pieData: NqasPieSlice[] = [
    {
      name: 'Completed (पूर्ण)',
      marathiLabel: 'पूर्ण मुद्दे',
      statusKey: 'completed',
      value: stats.completedPoints,
      percentage: completedPct,
      fill: '#047857', // emerald-700
    },
    {
      name: 'Pending (राहिलेले)',
      marathiLabel: 'राहिलेले मुद्दे',
      statusKey: 'pending',
      value: stats.pendingPoints,
      percentage: pendingPct,
      fill: '#d97706', // amber-600
    },
  ];

  const areaBarData: NqasAreaBarDatum[] = stats.byArea.map((a) => ({
    areaCode: a.areaCode,
    name: `Area ${a.areaCode}`,
    title: a.title,
    marathiTitle: a.marathiTitle,
    Completed: a.completed,
    Pending: a.pending,
    total: a.total,
    percentage: a.percentage,
  }));

  return { pieData, areaBarData };
}

export const LOCK_META_KEY = '__NQAS_LOCKS_V1__';

export interface DriveLockState {
  lockedPoints: Record<string, boolean>;
  lockedRecords: Record<string, boolean>;
  lockedFileIds: Record<string, boolean>;
}

export type LockTargetType = 'point' | 'record' | 'file';

export const EMPTY_LOCK_STATE: DriveLockState = {
  lockedPoints: {},
  lockedRecords: {},
  lockedFileIds: {},
};

export const SAFE_DELETE_CONFIRM_WORD = 'DELETE';

function cleanBooleanMap(raw?: Record<string, unknown> | null): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const key of Object.keys(raw)) {
    if (raw[key] === true) {
      out[key] = true;
    }
  }
  return out;
}

export function normalizeLockState(input?: Partial<DriveLockState> | null): DriveLockState {
  return {
    lockedPoints: cleanBooleanMap(input?.lockedPoints),
    lockedRecords: cleanBooleanMap(input?.lockedRecords),
    lockedFileIds: cleanBooleanMap(input?.lockedFileIds),
  };
}

export interface ManifestLockPayloadLike {
  lockedPoints?: Record<string, boolean>;
  lockedRecords?: Record<string, boolean>;
  lockedFileIds?: Record<string, boolean>;
  recordsMeta?: Record<string, unknown>;
}

export function hasExplicitTopLevelLocks(
  payload?: ManifestLockPayloadLike | null
): boolean {
  if (!payload || typeof payload !== 'object') return false;
  return (
    payload.lockedPoints !== undefined ||
    payload.lockedRecords !== undefined ||
    payload.lockedFileIds !== undefined
  );
}

export function hasEmbeddedLocksInRecordsMeta(
  recordsMeta?: Record<string, unknown> | null
): boolean {
  if (!recordsMeta || typeof recordsMeta !== 'object') return false;
  const embedded = recordsMeta[LOCK_META_KEY];
  return Boolean(embedded && typeof embedded === 'object');
}

export function extractLocksFromManifestPayload(
  payload?: ManifestLockPayloadLike | null,
  fallbackLocks?: Partial<DriveLockState> | null
): { locks: DriveLockState; hasAuthoritativeLocks: boolean } {
  const hasTop = hasExplicitTopLevelLocks(payload);
  const hasEmbedded = hasEmbeddedLocksInRecordsMeta(payload?.recordsMeta);

  if (hasTop) {
    return {
      locks: normalizeLockState({
        lockedPoints: payload?.lockedPoints,
        lockedRecords: payload?.lockedRecords,
        lockedFileIds: payload?.lockedFileIds,
      }),
      hasAuthoritativeLocks: true,
    };
  }

  if (hasEmbedded) {
    const embedded = payload?.recordsMeta?.[LOCK_META_KEY] as Partial<DriveLockState>;
    return {
      locks: normalizeLockState(embedded),
      hasAuthoritativeLocks: true,
    };
  }

  return {
    locks: normalizeLockState(fallbackLocks),
    hasAuthoritativeLocks: false,
  };
}

export function embedLocksIntoRecordsMeta<T extends Record<string, unknown>>(
  recordsMeta: T | null | undefined,
  locks: Partial<DriveLockState> | null | undefined
): T & { [LOCK_META_KEY]: DriveLockState } {
  const cleanLocks = normalizeLockState(locks);
  return {
    ...(recordsMeta || ({} as T)),
    [LOCK_META_KEY]: cleanLocks,
  };
}

export function decodeBase64Utf8Json(base64OrDataUrl: string): Record<string, unknown> | null {
  try {
    if (!base64OrDataUrl || typeof base64OrDataUrl !== 'string') return null;
    const cleanBase64 = base64OrDataUrl.includes(',')
      ? base64OrDataUrl.split(',')[1]
      : base64OrDataUrl;
    if (!cleanBase64) return null;

    let jsonText = '';
    if (typeof Buffer !== 'undefined') {
      jsonText = Buffer.from(cleanBase64, 'base64').toString('utf-8');
    } else if (typeof atob === 'function') {
      const bin = atob(cleanBase64);
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      jsonText = new TextDecoder().decode(bytes);
    } else {
      return null;
    }

    const parsed = JSON.parse(jsonText);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function isPointLocked(
  pointId: string,
  lockState?: Partial<DriveLockState> | null
): boolean {
  if (!pointId || !lockState?.lockedPoints) return false;
  return Boolean(lockState.lockedPoints[pointId]);
}

export function isRecordLocked(
  recordNo: string,
  lockState?: Partial<DriveLockState> | null
): boolean {
  if (!recordNo || !lockState?.lockedRecords) return false;
  return Boolean(lockState.lockedRecords[recordNo]);
}

export function isFileLocked(
  fileId: string,
  pointId: string,
  lockState?: Partial<DriveLockState> | null
): boolean {
  if (!lockState) return false;
  if (fileId && lockState.lockedFileIds && lockState.lockedFileIds[fileId]) {
    return true;
  }
  if (pointId && lockState.lockedPoints && lockState.lockedPoints[pointId]) {
    return true;
  }
  return false;
}

export function canEditPoint(
  pointId: string,
  lockState?: Partial<DriveLockState> | null
): boolean {
  return !isPointLocked(pointId, lockState);
}

export function canEditRecord(
  recordNo: string,
  lockState?: Partial<DriveLockState> | null
): boolean {
  return !isRecordLocked(recordNo, lockState);
}

export function canDeleteFile(
  fileId: string,
  pointId: string,
  lockState?: Partial<DriveLockState> | null
): boolean {
  return !isFileLocked(fileId, pointId, lockState);
}

export function applyLockToggle(
  lockState: Partial<DriveLockState> | null | undefined,
  targetType: LockTargetType,
  targetId: string,
  locked: boolean
): DriveLockState {
  const next = normalizeLockState(lockState);
  if (!targetId) return next;

  if (targetType === 'point') {
    if (locked) next.lockedPoints[targetId] = true;
    else delete next.lockedPoints[targetId];
  } else if (targetType === 'record') {
    if (locked) next.lockedRecords[targetId] = true;
    else delete next.lockedRecords[targetId];
  } else if (targetType === 'file') {
    if (locked) next.lockedFileIds[targetId] = true;
    else delete next.lockedFileIds[targetId];
  }

  return next;
}

export function isDeleteConfirmationValid(
  inputText: string,
  isAcknowledged: boolean,
  expectedConfirmWord: string = SAFE_DELETE_CONFIRM_WORD
): boolean {
  if (!isAcknowledged) return false;
  return inputText.trim().toUpperCase() === expectedConfirmWord.trim().toUpperCase();
}

export type DriveSyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface UploadProgressSnapshot {
  pointId: string;
  recordNo: string;
  rrNo: string;
  totalFiles: number;
  completedFiles: number;
  failedFiles: number;
  currentFileName: string;
  percent: number;
}

export function normalizeSelectedFiles<T>(files: ArrayLike<T> | null | undefined): T[] {
  if (!files) return [];
  return Array.from(files);
}

export function computeUploadProgress(params: {
  pointId: string;
  recordNo: string;
  rrNo: string;
  totalFiles: number;
  completedFiles: number;
  failedFiles?: number;
  currentFileName: string;
}): UploadProgressSnapshot {
  const totalFiles = Math.max(0, Math.floor(params.totalFiles));
  const completedFiles = Math.min(totalFiles, Math.max(0, Math.floor(params.completedFiles)));
  const failedFiles = Math.min(totalFiles, Math.max(0, Math.floor(params.failedFiles || 0)));
  const processed = Math.min(totalFiles, completedFiles + failedFiles);
  const percent = totalFiles > 0 ? Math.round((processed / totalFiles) * 100) : 0;

  return {
    pointId: params.pointId,
    recordNo: params.recordNo,
    rrNo: params.rrNo,
    totalFiles,
    completedFiles,
    failedFiles,
    currentFileName: params.currentFileName,
    percent,
  };
}

export function nextDriveSyncStatus(
  activeWriteCount: number,
  lastWriteSucceeded = true
): DriveSyncStatus {
  if (activeWriteCount > 0) return 'saving';
  return lastWriteSucceeded ? 'saved' : 'error';
}

export type AttentionLevel = 'critical' | 'moderate' | 'strong';

export interface NqasAreaRadarDatum {
  areaCode: string;
  subject: string;
  title: string;
  marathiTitle: string;
  completionPercentage: number;
  targetPercentage: number;
  completed: number;
  pending: number;
  total: number;
  attentionLevel: AttentionLevel;
}

export function classifyAreaAttention(percentage: number): AttentionLevel {
  if (percentage < 40) return 'critical';
  if (percentage < 80) return 'moderate';
  return 'strong';
}

export function buildAreaRadarData(stats: NqasProgressStats): NqasAreaRadarDatum[] {
  return stats.byArea.map((area) => ({
    areaCode: area.areaCode,
    subject: `Area ${area.areaCode}`,
    title: area.title,
    marathiTitle: area.marathiTitle,
    completionPercentage: area.percentage,
    targetPercentage: 100,
    completed: area.completed,
    pending: area.pending,
    total: area.total,
    attentionLevel: classifyAreaAttention(area.percentage),
  }));
}

export function rankAreasNeedingAttention(stats: NqasProgressStats): NqasAreaRadarDatum[] {
  return [...buildAreaRadarData(stats)].sort((a, b) => {
    if (a.completionPercentage !== b.completionPercentage) {
      return a.completionPercentage - b.completionPercentage;
    }
    if (b.pending !== a.pending) {
      return b.pending - a.pending;
    }
    return a.areaCode.localeCompare(b.areaCode);
  });
}
