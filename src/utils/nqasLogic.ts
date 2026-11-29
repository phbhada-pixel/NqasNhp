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

export type SmartSearchScope =
  | 'all'
  | 'points'
  | 'registers'
  | 'records'
  | 'files'
  | 'pending';

export type SmartSearchResultType = 'point' | 'record' | 'file';

export type SmartSearchMatchReason =
  | 'rrNo'
  | 'recordNo'
  | 'registerMov'
  | 'checkpoint'
  | 'file'
  | 'note'
  | 'metadata'
  | 'area';

export interface SmartSearchResultItem {
  id: string;
  type: SmartSearchResultType;
  score: number;
  record: NqasMisalRecord;
  point?: NqasReferencePoint;
  file?: EvidenceFile;
  isCompleted: boolean;
  fileCount: number;
  hasNote: boolean;
  matchReasons: SmartSearchMatchReason[];
  matchedSnippet: string;
}

export interface SmartSearchParams {
  query: string;
  scope?: SmartSearchScope;
  records?: NqasMisalRecord[];
  filesByPoint: Record<string, EvidenceFile[]>;
  pointNotes?: Record<string, string>;
  maxResults?: number;
}

export function getSmartSearchReasonLabel(reason: SmartSearchMatchReason): string {
  switch (reason) {
    case 'rrNo':
      return 'RR क्रमांक';
    case 'recordNo':
      return 'ME रेकॉर्ड';
    case 'registerMov':
      return 'रजिस्टर / पुरावा (MOV)';
    case 'checkpoint':
      return 'तपासणीचा मुद्दा';
    case 'file':
      return 'अपलोड फाईल';
    case 'note':
      return 'नोंद (Note)';
    case 'metadata':
      return 'मिसल कव्हर माहिती';
    case 'area':
      return 'विभाग (Area)';
  }
}

function normalizeCompactCode(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function fieldContainsToken(fieldLower: string, token: string, tokenCompact: string): boolean {
  if (!fieldLower) return false;
  if (fieldLower.includes(token)) return true;
  if (tokenCompact.length >= 2) {
    const fieldCompact = normalizeCompactCode(fieldLower);
    if (fieldCompact.includes(tokenCompact)) return true;
  }
  return false;
}

export function smartSearchNqas(params: SmartSearchParams): SmartSearchResultItem[] {
  const {
    query,
    scope = 'all',
    records = NQAS_RECORDS_2026,
    filesByPoint,
    pointNotes = {},
    maxResults = 32,
  } = params;

  const trimmed = query.trim();
  const queryLower = trimmed.toLowerCase();
  const queryCompact = normalizeCompactCode(trimmed);
  const tokens = queryLower
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const results: SmartSearchResultItem[] = [];

  const includePoints =
    scope === 'all' || scope === 'points' || scope === 'registers' || scope === 'pending';
  const includeRecords = scope === 'all' || scope === 'records' || scope === 'registers';
  const includeFiles = scope === 'all' || scope === 'files';

  // 1. Evaluate Misal Records (54 ME Registers / Covers)
  if (includeRecords) {
    for (let recIdx = 0; recIdx < records.length; recIdx++) {
      const rec = records[recIdx];
      const prog = getRecordProgress(rec, filesByPoint, pointNotes);
      const recordFilesCount = rec.points.reduce(
        (sum, p) => sum + (filesByPoint[p.id]?.length || 0),
        0
      );
      const hasAnyNote = rec.points.some((p) => Boolean(pointNotes[p.id]?.trim()));

      if (tokens.length === 0) {
        if (scope === 'records') {
          results.push({
            id: `record:${rec.recordNo}`,
            type: 'record',
            score: 100 - recIdx * 0.1,
            record: rec,
            isCompleted: prog.completed === prog.total && prog.total > 0,
            fileCount: recordFilesCount,
            hasNote: hasAnyNote,
            matchReasons: ['recordNo'],
            matchedSnippet: `${rec.marathiMeasurableElement} · ${rec.fileNo || rec.department}`,
          });
        }
        continue;
      }

      const recNoLower = rec.recordNo.toLowerCase();
      const recNoCompact = normalizeCompactCode(rec.recordNo);
      const metaCorpus = [
        rec.measurableElement,
        rec.marathiMeasurableElement,
        rec.department,
        rec.fileNo,
        rec.subject,
        rec.year,
        rec.officeName,
        rec.branchName,
      ]
        .join(' ')
        .toLowerCase();
      const areaCorpus = `area ${rec.areaCode} ${rec.subject}`.toLowerCase();
      const fullCorpus = `${recNoLower} ${metaCorpus} ${areaCorpus}`;

      const allTokensMatch = tokens.every((tok) => {
        const tokCompact = normalizeCompactCode(tok);
        return (
          fieldContainsToken(fullCorpus, tok, tokCompact) ||
          (tokCompact.length >= 2 && recNoCompact.includes(tokCompact))
        );
      });

      if (!allTokensMatch) continue;

      let score = 120;
      const reasons = new Set<SmartSearchMatchReason>();
      let snippet = rec.marathiMeasurableElement || rec.measurableElement;

      if (
        recNoLower === queryLower ||
        (queryCompact.length >= 2 &&
          (recNoCompact === queryCompact || recNoCompact === `me${queryCompact}`))
      ) {
        score += 1150;
        reasons.add('recordNo');
      } else if (
        recNoLower.startsWith(queryLower) ||
        (queryCompact.length >= 2 && recNoCompact.includes(queryCompact))
      ) {
        score += 620;
        reasons.add('recordNo');
      }

      for (const tok of tokens) {
        const tokCompact = normalizeCompactCode(tok);
        if (fieldContainsToken(recNoLower, tok, tokCompact)) {
          score += 220;
          reasons.add('recordNo');
        }
        if (fieldContainsToken(metaCorpus, tok, tokCompact)) {
          score += 210;
          reasons.add('metadata');
          if (rec.fileNo && rec.fileNo.toLowerCase().includes(tok)) {
            snippet = `फाईल क्र. ${rec.fileNo} · ${rec.marathiMeasurableElement}`;
          }
        }
        if (fieldContainsToken(areaCorpus, tok, tokCompact)) {
          score += 90;
          reasons.add('area');
        }
      }

      if (scope === 'records') {
        score += 100;
      }

      results.push({
        id: `record:${rec.recordNo}`,
        type: 'record',
        score,
        record: rec,
        isCompleted: prog.completed === prog.total && prog.total > 0,
        fileCount: recordFilesCount,
        hasNote: hasAnyNote,
        matchReasons: Array.from(reasons),
        matchedSnippet: snippet,
      });
    }
  }

  // 2. Evaluate Reference Points (279 Sub-Points & Registers/MOV) & Uploaded Files
  for (let recIdx = 0; recIdx < records.length; recIdx++) {
    const rec = records[recIdx];
    for (let ptIdx = 0; ptIdx < rec.points.length; ptIdx++) {
      const pt = rec.points[ptIdx];
      const ptFiles = filesByPoint[pt.id] || [];
      const ptNote = pointNotes[pt.id] || '';
      const completed = isPointCompleted(pt.id, filesByPoint, pointNotes);

      // 2a. Uploaded Files as standalone direct results
      if (includeFiles && ptFiles.length > 0) {
        for (const file of ptFiles) {
          const fileNameLower = file.name.toLowerCase();
          const fileCorpus = [
            fileNameLower,
            pt.rrNo,
            pt.recordNo,
            pt.description,
            pt.marathiCheckpoint,
            pt.meansOfVerification,
            pt.marathiMeansOfVerification,
          ]
            .join(' ')
            .toLowerCase();

          if (tokens.length === 0) {
            if (scope === 'files') {
              results.push({
                id: `file:${file.id}`,
                type: 'file',
                score: 200,
                record: rec,
                point: pt,
                file,
                isCompleted: completed,
                fileCount: ptFiles.length,
                hasNote: Boolean(ptNote.trim()),
                matchReasons: ['file'],
                matchedSnippet: `${pt.recordNo} · ${pt.rrNo} · ${pt.marathiCheckpoint}`,
              });
            }
            continue;
          }

          const allMatch = tokens.every((tok) =>
            fieldContainsToken(fileCorpus, tok, normalizeCompactCode(tok))
          );
          if (!allMatch) continue;

          // Only surface as a dedicated 'file' result in 'all' scope if the file name itself matched at least one token (or scope is explicitly 'files')
          const fileNameMatched = tokens.some((tok) =>
            fieldContainsToken(fileNameLower, tok, normalizeCompactCode(tok))
          );
          if (scope !== 'files' && !fileNameMatched) continue;

          let fileScore = 240;
          const fileReasons = new Set<SmartSearchMatchReason>(['file']);
          if (fileNameLower === queryLower) fileScore += 1050;
          else if (fileNameLower.includes(queryLower)) fileScore += 650;
          else if (fileNameMatched) fileScore += 480;

          if (scope === 'files') fileScore += 150;

          results.push({
            id: `file:${file.id}`,
            type: 'file',
            score: fileScore,
            record: rec,
            point: pt,
            file,
            isCompleted: completed,
            fileCount: ptFiles.length,
            hasNote: Boolean(ptNote.trim()),
            matchReasons: Array.from(fileReasons),
            matchedSnippet: `${pt.recordNo} · ${pt.rrNo} — ${pt.marathiCheckpoint}`,
          });
        }
      }

      // 2b. Reference Point / Register item
      if (!includePoints) continue;
      if (scope === 'pending' && completed) continue;

      if (tokens.length === 0) {
        if (scope === 'registers') {
          const movText = `${pt.meansOfVerification} ${pt.marathiMeansOfVerification}`.toLowerCase();
          if (
            !movText.includes('register') &&
            !movText.includes('रजिस्टर') &&
            !movText.includes('नोंदवही') &&
            !movText.includes('record') &&
            !movText.includes('mf-')
          ) {
            continue;
          }
        }
        results.push({
          id: `point:${pt.id}`,
          type: 'point',
          score: (completed ? 50 : 80) - recIdx * 0.2 - ptIdx * 0.01,
          record: rec,
          point: pt,
          isCompleted: completed,
          fileCount: ptFiles.length,
          hasNote: Boolean(ptNote.trim()),
          matchReasons: [scope === 'registers' ? 'registerMov' : 'checkpoint'],
          matchedSnippet: pt.marathiMeansOfVerification || pt.meansOfVerification,
        });
        continue;
      }

      const rrLower = pt.rrNo.toLowerCase();
      const rrCompact = normalizeCompactCode(pt.rrNo);
      const recNoLower = pt.recordNo.toLowerCase();
      const recNoCompact = normalizeCompactCode(pt.recordNo);
      const movLower = `${pt.meansOfVerification} ${pt.marathiMeansOfVerification}`.toLowerCase();
      const checkpointLower = `${pt.description} ${pt.marathiCheckpoint} ${pt.assessmentMethod} ${pt.marathiAssessmentMethod}`.toLowerCase();
      const filesLower = ptFiles.map((f) => f.name).join(' ').toLowerCase();
      const noteLower = ptNote.toLowerCase();
      const metaLower = `${rec.measurableElement} ${rec.marathiMeasurableElement} ${rec.fileNo} ${rec.department} sr.${pt.srNo} page ${pt.pageNo}`.toLowerCase();
      const areaLower = `area ${pt.areaCode} ${pt.areaOfConcern}`.toLowerCase();

      const fullCorpus = `${rrLower} ${recNoLower} ${movLower} ${checkpointLower} ${filesLower} ${noteLower} ${metaLower} ${areaLower}`;

      const allTokensMatch = tokens.every((tok) => {
        const tokCompact = normalizeCompactCode(tok);
        return (
          fieldContainsToken(fullCorpus, tok, tokCompact) ||
          (tokCompact.length >= 2 &&
            (rrCompact.includes(tokCompact) || recNoCompact.includes(tokCompact)))
        );
      });

      if (!allTokensMatch) continue;

      let score = 100;
      const reasons = new Set<SmartSearchMatchReason>();
      let matchedMov = false;
      let matchedFile = false;
      let matchedNote = false;

      // Exact/prefix code boosts
      if (rrLower === queryLower || (queryCompact.length >= 2 && rrCompact === queryCompact)) {
        score += 1250;
        reasons.add('rrNo');
      } else if (
        rrLower.startsWith(queryLower) ||
        (queryCompact.length >= 2 && rrCompact.includes(queryCompact))
      ) {
        score += 720;
        reasons.add('rrNo');
      }

      if (
        recNoLower === queryLower ||
        (queryCompact.length >= 2 &&
          (recNoCompact === queryCompact || recNoCompact === `me${queryCompact}`))
      ) {
        score += 900;
        reasons.add('recordNo');
      } else if (
        recNoLower.startsWith(queryLower) ||
        (queryCompact.length >= 2 && recNoCompact.includes(queryCompact))
      ) {
        score += 480;
        reasons.add('recordNo');
      }

      // Full-phrase boosts
      if (queryLower.length >= 2 && movLower.includes(queryLower)) {
        score += 460;
        reasons.add('registerMov');
        matchedMov = true;
      }
      if (queryLower.length >= 2 && checkpointLower.includes(queryLower)) {
        score += 360;
        reasons.add('checkpoint');
      }
      if (queryLower.length >= 2 && filesLower.includes(queryLower)) {
        score += 500;
        reasons.add('file');
        matchedFile = true;
      }
      if (queryLower.length >= 2 && noteLower.includes(queryLower)) {
        score += 380;
        reasons.add('note');
        matchedNote = true;
      }

      // Per-token scoring
      for (const tok of tokens) {
        const tokCompact = normalizeCompactCode(tok);
        if (fieldContainsToken(rrLower, tok, tokCompact)) {
          score += 240;
          reasons.add('rrNo');
        }
        if (fieldContainsToken(recNoLower, tok, tokCompact)) {
          score += 180;
          reasons.add('recordNo');
        }
        if (fieldContainsToken(movLower, tok, tokCompact)) {
          score += 210;
          reasons.add('registerMov');
          matchedMov = true;
        }
        if (fieldContainsToken(checkpointLower, tok, tokCompact)) {
          score += 170;
          reasons.add('checkpoint');
        }
        if (filesLower && fieldContainsToken(filesLower, tok, tokCompact)) {
          score += 230;
          reasons.add('file');
          matchedFile = true;
        }
        if (noteLower && fieldContainsToken(noteLower, tok, tokCompact)) {
          score += 190;
          reasons.add('note');
          matchedNote = true;
        }
        if (fieldContainsToken(metaLower, tok, tokCompact)) {
          score += 110;
          reasons.add('metadata');
        }
        if (fieldContainsToken(areaLower, tok, tokCompact)) {
          score += 70;
          reasons.add('area');
        }
      }

      if (scope === 'registers' && !matchedMov) {
        continue;
      }

      let snippet = pt.marathiMeansOfVerification || pt.meansOfVerification;
      if (matchedNote && ptNote.trim()) {
        snippet = `नोंद: ${ptNote.trim()}`;
      } else if (matchedFile && ptFiles.length > 0) {
        snippet = `फाईल: ${ptFiles.map((f) => f.name).join(', ')}`;
      } else if (matchedMov) {
        snippet = `पुरावा / रजिस्टर: ${pt.marathiMeansOfVerification || pt.meansOfVerification}`;
      }

      results.push({
        id: `point:${pt.id}`,
        type: 'point',
        score,
        record: rec,
        point: pt,
        isCompleted: completed,
        fileCount: ptFiles.length,
        hasNote: Boolean(ptNote.trim()),
        matchReasons: Array.from(reasons),
        matchedSnippet: snippet,
      });
    }
  }

  const typeOrder: Record<SmartSearchResultType, number> = {
    point: 0,
    record: 1,
    file: 2,
  };

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (typeOrder[a.type] !== typeOrder[b.type]) {
      return typeOrder[a.type] - typeOrder[b.type];
    }
    const recCmp = a.record.recordNo.localeCompare(b.record.recordNo);
    if (recCmp !== 0) return recCmp;
    return (a.point?.srNo || 0) - (b.point?.srNo || 0);
  });

  return results.slice(0, maxResults);
}

