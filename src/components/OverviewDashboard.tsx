import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileCheck2,
  Layers,
  Target,
} from 'lucide-react';
import {
  NqasAreaRadarDatum,
  NqasProgressStats,
  buildAreaRadarData,
  rankAreasNeedingAttention,
} from '../utils/nqasLogic';

interface OverviewDashboardProps {
  stats: NqasProgressStats;
  onJumpToArea: (areaCode: string, status?: 'all' | 'pending' | 'completed') => void;
  onOpenMisalCoverForArea: (areaCode: string) => void;
}

const ATTENTION_BADGE: Record<
  NqasAreaRadarDatum['attentionLevel'],
  { label: string; badgeClass: string; barClass: string }
> = {
  critical: {
    label: 'तातडीचे लक्ष आवश्यक',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    barClass: 'bg-amber-600',
  },
  moderate: {
    label: 'प्रगतीपथावर',
    badgeClass: 'bg-blue-50 text-blue-900 border-blue-300',
    barClass: 'bg-blue-700',
  },
  strong: {
    label: 'पूर्ण / उत्तम',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    barClass: 'bg-emerald-700',
  },
};

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  stats,
  onJumpToArea,
  onOpenMisalCoverForArea,
}) => {
  const radarData = useMemo(() => buildAreaRadarData(stats), [stats]);
  const rankedAreas = useMemo(() => rankAreasNeedingAttention(stats), [stats]);

  const criticalCount = useMemo(
    () => rankedAreas.filter((a) => a.attentionLevel === 'critical').length,
    [rankedAreas]
  );

  const lowestArea = rankedAreas[0];

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Page Header */}
      <section className="bg-white border-2 border-slate-300 rounded-xl p-4 md:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="text-lg md:text-2xl font-extrabold text-slate-950 flex items-center gap-2">
            <Compass className="w-6 h-6 text-blue-700 shrink-0" />
            <span>Overview Dashboard · NQAS 2026 विभागनिहाय आढावा (Area A–H)</span>
          </h1>
          <p className="text-xs md:text-sm font-bold text-slate-600 mt-1">
            प्रत्येक विभागाची (Area A ते Area H) पूर्णत्वाची टक्केवारी रडार चार्टवर पहा आणि मागे असलेल्या विभागांवर त्वरित काम करा.
          </p>
        </div>
        {lowestArea && lowestArea.pending > 0 && (
          <button
            type="button"
            onClick={() => onJumpToArea(lowestArea.areaCode, 'pending')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs md:text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              प्राधान्य: Area {lowestArea.areaCode} ({lowestArea.pending} बाकी)
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* Top 4 KPI Summary Cards */}
      <section
        aria-label="NQAS 2026 Overview Metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4"
      >
        <div className="bg-white border-2 border-slate-300 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-600">
            <span>एकूण प्रगती (Overall)</span>
            <Target className="w-4 h-4 text-blue-700 shrink-0" />
          </div>
          <div className="mt-2 text-2xl md:text-3xl font-mono font-extrabold text-blue-900 tabular-nums">
            {stats.completionPercentage}%
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            NQAS 2026 Readiness
          </p>
        </div>

        <div className="bg-white border-2 border-emerald-300 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
            <span>पूर्ण झालेले मुद्दे (Done)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          </div>
          <div className="mt-2 text-2xl md:text-3xl font-mono font-extrabold text-emerald-800 tabular-nums">
            {stats.completedPoints}{' '}
            <span className="text-sm font-bold text-slate-500">/ {stats.totalPoints}</span>
          </div>
          <p className="text-xs font-semibold text-emerald-800 mt-1">
            {stats.totalFilesUploaded} पुरावा फाईल्स अपलोड
          </p>
        </div>

        <div className="bg-white border-2 border-amber-300 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-amber-900">
            <span>राहिलेले मुद्दे (Pending)</span>
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          </div>
          <div className="mt-2 text-2xl md:text-3xl font-mono font-extrabold text-amber-800 tabular-nums">
            {stats.pendingPoints}
          </div>
          <p className="text-xs font-semibold text-amber-900 mt-1">
            लक्ष आवश्यक संदर्भ मुद्दे
          </p>
        </div>

        <div className="bg-white border-2 border-slate-300 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
            <span>लक्ष आवश्यक विभाग (&lt;40%)</span>
            <Layers className="w-4 h-4 text-slate-700 shrink-0" />
          </div>
          <div className="mt-2 text-2xl md:text-3xl font-mono font-extrabold text-slate-950 tabular-nums">
            {criticalCount}{' '}
            <span className="text-sm font-bold text-slate-500">/ 8 Areas</span>
          </div>
          <p className="text-xs font-semibold text-slate-600 mt-1">
            Area A ते H मधील विभाग
          </p>
        </div>
      </section>

      {/* Main Grid: Radar Chart (Left) + Areas Needing Attention Priority List (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Recharts Radar Chart */}
        <section
          aria-label="NQAS 2026 Area A-H Completion Radar Chart"
          className="xl:col-span-7 bg-white border-2 border-slate-300 rounded-xl p-4 md:p-5 flex flex-col"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base md:text-lg font-extrabold text-slate-950">
                विभागनिहाय पूर्णत्व रडार चार्ट (Area A–H Completion %)
              </h2>
              <p className="text-xs md:text-sm font-semibold text-slate-600 mt-0.5">
                प्रत्येक विभागाची सद्यस्थिती टक्केवारी (%) विरुद्ध १००% NQAS लक्ष्य
              </p>
            </div>
            <span className="px-2.5 py-1 text-xs font-mono font-extrabold bg-blue-50 text-blue-900 border border-blue-200 rounded">
              Scale: 0% – 100%
            </span>
          </div>

          <div
            className="w-full h-[360px] md:h-[430px] pt-3"
            data-testid="nqas-overview-radar-chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="68%"
                margin={{ top: 14, right: 20, bottom: 14, left: 20 }}
                data={radarData}
              >
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#0f172a', fontSize: 13, fontWeight: 700 }}
                />
                <PolarRadiusAxis
                  angle={67.5}
                  domain={[0, 100]}
                  tickCount={6}
                  tickFormatter={(val) => `${val}%`}
                  tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                />
                <Radar
                  name="लक्ष्य (100% Target)"
                  dataKey="targetPercentage"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  fill="none"
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
                <Radar
                  name="पूर्ण टक्केवारी (Completion %)"
                  dataKey="completionPercentage"
                  stroke="#1d4ed8"
                  fill="#2563eb"
                  fillOpacity={0.28}
                  strokeWidth={2.5}
                  isAnimationActive={false}
                  dot={{ r: 4, fill: '#1d4ed8', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 6, fill: '#1e3a8a', stroke: '#ffffff', strokeWidth: 2 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const datum = payload[0].payload as NqasAreaRadarDatum;
                    return (
                      <div className="bg-white border-2 border-slate-300 rounded-lg p-3 shadow-md text-xs space-y-1.5 max-w-xs">
                        <div className="font-extrabold text-slate-950 text-sm">
                          {datum.subject} · {datum.marathiTitle}
                        </div>
                        <div className="text-slate-600 font-semibold">{datum.title}</div>
                        <div className="pt-1 border-t border-slate-100 grid grid-cols-3 gap-2 font-mono font-bold tabular-nums">
                          <span className="text-blue-800">
                            {datum.completionPercentage}% पूर्ण
                          </span>
                          <span className="text-emerald-700">
                            ✓ {datum.completed}
                          </span>
                          <span className="text-amber-800">
                            ○ {datum.pending} बाकी
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={32}
                  wrapperStyle={{ fontSize: '12px', fontWeight: 700 }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Right: Areas Needing Attention Priority Breakdown */}
        <section
          aria-label="Areas Needing Attention Breakdown"
          className="xl:col-span-5 bg-white border-2 border-slate-300 rounded-xl p-4 md:p-5 flex flex-col"
        >
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-base md:text-lg font-extrabold text-slate-950">
              लक्ष आवश्यक विभाग (Priority Attention List)
            </h2>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-0.5">
              सर्वात कमी प्रगती असलेले विभाग वरच्या क्रमाने · क्लिक करून मुद्दे उघडा
            </p>
          </div>

          <div className="mt-3 space-y-2.5 flex-1 overflow-y-auto pr-1">
            {rankedAreas.map((area) => {
              const badge = ATTENTION_BADGE[area.attentionLevel];
              return (
                <div
                  key={area.areaCode}
                  data-testid={`overview-area-card-${area.areaCode}`}
                  className="p-3 rounded-lg border-2 border-slate-200 hover:border-blue-400 bg-slate-50/70 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-blue-950">
                          {area.subject}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[11px] font-extrabold border rounded ${badge.badgeClass}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-xs md:text-sm font-bold text-slate-900 mt-0.5 truncate">
                        {area.marathiTitle}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-base font-extrabold text-slate-950">
                        {area.completionPercentage}%
                      </div>
                      <div className="text-[11px] font-bold text-slate-600">
                        {area.completed}/{area.total} पूर्ण
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${badge.barClass}`}
                      style={{ width: `${area.completionPercentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs font-bold text-amber-800 font-mono tabular-nums">
                      {area.pending} मुद्दे बाकी
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenMisalCoverForArea(area.areaCode)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer transition-colors"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>मिसल कव्हर</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToArea(area.areaCode, area.pending > 0 ? 'pending' : 'all')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer transition-colors"
                      >
                        <span>मुद्दे पहा</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
