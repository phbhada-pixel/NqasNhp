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

