import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { PieChart as PieChartIcon, BarChart3, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  NqasProgressStats,
  PointStatusFilter,
  buildChartDataFromStats,
} from '../utils/nqasLogic';

interface NqasAnalyticsSectionProps {
  stats: NqasProgressStats;
  selectedArea: string;
  statusFilter: PointStatusFilter;
  onSelectArea: (areaCode: string) => void;
  onSelectStatus: (status: PointStatusFilter) => void;
}

export const NqasAnalyticsSection: React.FC<NqasAnalyticsSectionProps> = ({
  stats,
  selectedArea,
  statusFilter,
  onSelectArea,
  onSelectStatus,
}) => {
  const { pieData, areaBarData } = useMemo(
    () => buildChartDataFromStats(stats),
    [stats]
  );

  return (
    <section
      aria-label="NQAS 2026 Data Visualization: Completed vs Pending Pie Chart and Area A-H Progress Bar Chart"
      className="no-print grid grid-cols-1 xl:grid-cols-12 gap-4"
    >
      {/* Left Card: Pie Chart (Completed vs Pending Points) */}
      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-xs md:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <PieChartIcon className="w-4 h-4 text-blue-700 shrink-0" />
              <span>पूर्ण विरुद्ध राहिलेले मुद्दे (Completed vs Pending Points)</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              एकूण {stats.totalPoints} संदर्भ मुद्दे · वर्ष 2026 (Click slice to filter)
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded tabular-nums whitespace-nowrap shrink-0">
            {stats.completionPercentage}% पूर्ण
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 pt-3">
          {/* Recharts Pie Chart */}
          <div className="sm:col-span-7 h-52 w-full" data-testid="nqas-pie-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={2}
                  stroke="#ffffff"
                  strokeWidth={2}
                  onClick={(_data, index) => {
                    const slice = pieData[index];
                    if (slice) {
                      onSelectStatus(
                        statusFilter === slice.statusKey ? 'all' : slice.statusKey
                      );
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {pieData.map((slice) => (
                    <Cell key={slice.statusKey} fill={slice.fill} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${Number(value)} मुद्दे (${Math.round(
                      (Number(value) / Math.max(1, stats.totalPoints)) * 100
                    )}%)`,
                    String(name),
                  ]}
                  contentStyle={{
                    fontSize: '12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={26}
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive Summary Breakdown Buttons */}
          <div className="sm:col-span-5 space-y-2">
            <button
              type="button"
              onClick={() =>
                onSelectStatus(statusFilter === 'completed' ? 'all' : 'completed')
              }
              className={`w-full p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                statusFilter === 'completed'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50/70 hover:bg-emerald-100/70 border-emerald-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      statusFilter === 'completed' ? 'text-white' : 'text-emerald-700'
                    }`}
                  />
                  <span>पूर्ण (Completed)</span>
                </span>
                <span className="font-mono tabular-nums">
                  {stats.completionPercentage}%
                </span>
              </div>
              <div
                className={`mt-1 text-base font-mono font-bold tabular-nums ${
                  statusFilter === 'completed' ? 'text-white' : 'text-emerald-900'
                }`}
              >
                {stats.completedPoints}{' '}
                <span className="text-[11px] font-normal">/ {stats.totalPoints} pts</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onSelectStatus(statusFilter === 'pending' ? 'all' : 'pending')
              }
              className={`w-full p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-amber-50/70 hover:bg-amber-100/70 border-amber-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle
                    className={`w-3.5 h-3.5 ${
                      statusFilter === 'pending' ? 'text-white' : 'text-amber-700'
                    }`}
                  />
                  <span>राहिलेले (Pending)</span>
                </span>
                <span className="font-mono tabular-nums">
                  {Math.max(0, 100 - stats.completionPercentage)}%
                </span>
              </div>
              <div
                className={`mt-1 text-base font-mono font-bold tabular-nums ${
                  statusFilter === 'pending' ? 'text-white' : 'text-amber-900'
                }`}
              >
                {stats.pendingPoints}{' '}
                <span className="text-[11px] font-normal">/ {stats.totalPoints} pts</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Right Card: Bar Chart (Progress per Area A-H) */}
      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-xs md:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-blue-700 shrink-0" />
              <span>विभागनिहाय प्रगती आलेख (Progress per Area of Concern A–H)</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Area A ते Area H मधील पूर्ण व राहिलेले मुद्दे (Click any Area bar to filter)
            </p>
          </div>
          {selectedArea !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectArea('ALL')}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Reset Area Filter (Area {selectedArea})
            </button>
          )}
        </div>

        <div className="h-56 w-full pt-3" data-testid="nqas-area-bar-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={areaBarData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const datum = payload[0].payload;
                  return (
                    <div className="bg-white border border-slate-300 rounded-md p-2.5 shadow-xs text-xs space-y-1">
                      <div className="font-bold text-slate-900">
                        {datum.name}: {datum.marathiTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">{datum.title}</div>
                      <div className="pt-1 flex items-center justify-between gap-4 font-mono">
                        <span className="text-emerald-700 font-bold">
                          पूर्ण (Completed): {datum.Completed}
                        </span>
                        <span className="text-amber-700 font-bold">
                          राहिलेले (Pending): {datum.Pending}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 border-t border-slate-100 pt-1">
                        Total: {datum.total} pts · Progress: {datum.percentage}%
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={26}
                iconType="rect"
                wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
              />
              <Bar
                dataKey="Completed"
                name="पूर्ण मुद्दे (Completed)"
                stackId="areaProgress"
                fill="#047857"
                radius={[0, 0, 0, 0]}
                className="cursor-pointer"
                onClick={(_data, index) => {
                  const item = areaBarData[index];
                  if (item) {
                    onSelectArea(
                      selectedArea === item.areaCode ? 'ALL' : item.areaCode
                    );
                  }
                }}
              />
              <Bar
                dataKey="Pending"
                name="राहिलेले मुद्दे (Pending)"
                stackId="areaProgress"
                fill="#d97706"
                radius={[4, 4, 0, 0]}
                className="cursor-pointer"
                onClick={(_data, index) => {
                  const item = areaBarData[index];
                  if (item) {
                    onSelectArea(
                      selectedArea === item.areaCode ? 'ALL' : item.areaCode
                    );
                  }
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
