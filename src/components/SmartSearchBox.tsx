import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Save,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord, NqasReferencePoint } from '../data/nqasData';
import {
  DriveLockState,
  LockTargetType,
  SmartSearchResultItem,
  SmartSearchScope,
  UploadProgressSnapshot,
  getRecordProgress,
  getSmartSearchReasonLabel,
  isFileLocked,
  isPointCompleted,
  isPointLocked,
  isRecordLocked,
  normalizeSelectedFiles,
  smartSearchNqas,
} from '../utils/nqasLogic';

interface SmartSearchBoxProps {
  records: NqasMisalRecord[];
  filesByPoint: Record<string, EvidenceFile[]>;
  pointNotes: Record<string, string>;
  locks: DriveLockState;
  uploadProgress: UploadProgressSnapshot | null;
  focusTrigger: number;
  onJumpToPoint: (point: NqasReferencePoint) => void;
  onJumpToRecord: (record: NqasMisalRecord, targetTab: 'checklist' | 'misal-cover') => void;
  onUploadFilesForPoint: (point: NqasReferencePoint, files: FileList | File[]) => void;
  onUpdatePointNote: (point: NqasReferencePoint, noteText: string) => void;
  onSavePointNote: (point: NqasReferencePoint) => void;
  onUpdateRecordMeta: (
    recordNo: string,
    updates: Partial<
      Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
    >
  ) => void;
  onToggleLock: (
    targetType: LockTargetType,
    targetId: string,
    nextLocked: boolean,
    label?: string
  ) => void;
  onPreviewFile: (file: EvidenceFile, point: NqasReferencePoint) => void;
  onDownloadFile: (file: EvidenceFile) => void;
  onRequestSafeDelete: (file: EvidenceFile, point: NqasReferencePoint) => void;
  onOpenCombinedForPoint: (point: NqasReferencePoint) => void;
  onOpenCombinedForRecord: (record: NqasMisalRecord) => void;
}

const QUICK_SEARCH_CHIPS: { label: string; query: string; scope?: SmartSearchScope }[] = [
  { label: 'MF-2 रजिस्टर', query: 'MF-2', scope: 'registers' },
  { label: 'हिवताप (Malaria)', query: 'malaria', scope: 'all' },
  { label: 'क्षयरोग (TB)', query: 'TB', scope: 'all' },
  { label: 'OPD / रजिस्टर', query: 'register', scope: 'registers' },
  { label: 'लसीकरण', query: 'लसीकरण', scope: 'all' },
  { label: 'बाकी मुद्दे', query: '', scope: 'pending' },
];

export const SmartSearchBox: React.FC<SmartSearchBoxProps> = ({
  records,
  filesByPoint,
  pointNotes,
  locks,
  uploadProgress,
  focusTrigger,
  onJumpToPoint,
  onJumpToRecord,
  onUploadFilesForPoint,
  onUpdatePointNote,
  onSavePointNote,
  onUpdateRecordMeta,
  onToggleLock,
  onPreviewFile,
  onDownloadFile,
  onRequestSafeDelete,
  onOpenCombinedForPoint,
  onOpenCombinedForRecord,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SmartSearchScope>('all');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [directPointOverride, setDirectPointOverride] = useState<NqasReferencePoint | null>(null);

  // Record metadata quick-edit local draft when a Misal Record is selected
  const [recordMetaDraft, setRecordMetaDraft] = useState<{
    recordNo: string;
    fileNo: string;
    department: string;
    startDate: string;
    endDate: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const actionPaneRef = useRef<HTMLDivElement>(null);

  const totalUploadedFilesCount = useMemo(
    () => Object.values(filesByPoint).reduce((sum, list) => sum + list.length, 0),
    [filesByPoint]
  );

  const results = useMemo(
    () =>
      smartSearchNqas({
        query,
        scope,
        records,
        filesByPoint,
        pointNotes,
        maxResults: 40,
      }),
    [query, scope, records, filesByPoint, pointNotes]
  );

  const activeResult: SmartSearchResultItem | null = useMemo(() => {
    if (results.length === 0) return null;
    if (selectedId) {
      const exact = results.find((r) => r.id === selectedId);
      if (exact) return exact;
    }
    return results[0];
  }, [results, selectedId]);

  // Keep recordMetaDraft synced whenever the active selected record changes
  useEffect(() => {
    if (activeResult && activeResult.type === 'record' && !directPointOverride) {
      const rec = activeResult.record;
      setRecordMetaDraft({
        recordNo: rec.recordNo,
        fileNo: rec.fileNo || '',
        department: rec.department || '',
        startDate: rec.startDate || '',
        endDate: rec.endDate || '',
      });
    } else {
      setRecordMetaDraft(null);
    }
  }, [activeResult, directPointOverride]);

  // Focus input & open panel when triggered via Ctrl+K or top header button
  useEffect(() => {
    if (focusTrigger > 0) {
      setIsOpen(true);
      containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [focusTrigger]);

  // Close panel on Escape key inside the container
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (results.length === 0) return;

    const currentIdx = activeResult ? results.findIndex((r) => r.id === activeResult.id) : -1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = results[(currentIdx + 1) % results.length];
      setSelectedId(next.id);
      setDirectPointOverride(null);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = results[(currentIdx - 1 + results.length) % results.length];
      setSelectedId(prev.id);
      setDirectPointOverride(null);
    }
  };

  // Determine the currently inspected point (either from a point/file result or clicked inside a record result)
  const activePoint: NqasReferencePoint | null = useMemo(() => {
    if (directPointOverride) return directPointOverride;
    if (!activeResult) return null;
    return activeResult.point || null;
  }, [activeResult, directPointOverride]);

  const activeParentRecord: NqasMisalRecord | null = useMemo(() => {
    if (directPointOverride) {
      return records.find((r) => r.recordNo === directPointOverride.recordNo) || null;
    }
    return activeResult?.record || null;
  }, [activeResult, directPointOverride, records]);

  const activePointFiles = activePoint ? filesByPoint[activePoint.id] || [] : [];
  const activePointLocked = activePoint ? isPointLocked(activePoint.id, locks) : false;
  const activePointCompleted = activePoint
    ? isPointCompleted(activePoint.id, filesByPoint, pointNotes)
    : false;
  const activePointUploading =
    Boolean(activePoint && uploadProgress && uploadProgress.pointId === activePoint.id);

  const scopeOptions: { id: SmartSearchScope; label: string }[] = [
    { id: 'all', label: 'सर्व (All)' },
    { id: 'points', label: 'मुद्दे (Points)' },
    { id: 'registers', label: 'रजिस्टर / MOV' },
    { id: 'records', label: 'मिसल रेकॉर्ड (54)' },
    { id: 'files', label: `अपलोड फाईल्स (${totalUploadedFilesCount})` },
    { id: 'pending', label: 'बाकी मुद्दे' },
  ];

  return (
    <section
      ref={containerRef}
      aria-label="Smart Search Workspace"
      data-testid="smart-search-box"
      className="no-print bg-white border-2 border-blue-300 rounded-xl shadow-xs overflow-hidden"
    >
      {/* Top Search Bar */}
      <div className="p-3 md:p-4 bg-gradient-to-r from-blue-50/80 via-white to-slate-50 border-b border-slate-200 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[230px]">
            <Search
              className="w-5 h-5 text-blue-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={isOpen}
              aria-controls="smart-search-results-panel"
              aria-label="Smart search points, registers, files, or notes"
              data-testid="smart-search-input"
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
                setSelectedId(null);
                setDirectPointOverride(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="स्मार्ट शोध: मुद्दा, रजिस्टर (उदा. MF-2, OPD), RR क्र., ME रेकॉर्ड, फाईल किंवा नोंद शोधा व लगेच अपलोड/अपडेट करा..."
              className="w-full pl-11 pr-24 py-2.5 text-sm md:text-base font-extrabold text-slate-950 bg-white border-2 border-blue-400 rounded-lg focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200 placeholder:font-bold placeholder:text-slate-500"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedId(null);
                    setDirectPointOverride(null);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear smart search"
                  className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-xs font-mono font-extrabold text-slate-600 bg-slate-100 border border-slate-300 rounded">
                Ctrl+K
              </kbd>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-extrabold rounded-lg border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isOpen
                ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                : 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
            }`}
          >
            {isOpen ? (
              <>
                <X className="w-4 h-4" />
                <span>बंद करा</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>स्मार्ट शोध उघडा</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Search Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-extrabold text-slate-600 mr-1">झटपट शोध:</span>
          {QUICK_SEARCH_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setQuery(chip.query);
                setScope(chip.scope || 'all');
                setSelectedId(null);
                setDirectPointOverride(null);
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              className="px-2.5 py-1 font-extrabold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Smart Search Results + Direct Upload/Update Workspace */}
      {isOpen && (
        <div id="smart-search-results-panel" data-testid="smart-search-panel">
          {/* Scope Filter Tabs */}
          <div className="px-3 md:px-4 py-2.5 bg-slate-50 border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Smart search category filters"
            >
              {scopeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setScope(opt.id);
                    setSelectedId(null);
                    setDirectPointOverride(null);
                  }}
                  className={`px-2.5 py-1.5 text-xs md:text-sm font-extrabold rounded-md border transition-colors cursor-pointer ${
                    scope === opt.id
                      ? 'bg-blue-700 text-white border-blue-800'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono font-extrabold text-slate-700 tabular-nums">
              निकाल (Matches): {results.length}
            </div>
          </div>

          {results.length === 0 ? (
            <div className="p-6 text-center space-y-3 bg-white">
              <div className="text-base font-extrabold text-slate-900">
                &ldquo;{query}&rdquo; साठी कोणताही मुद्दा, रजिस्टर किंवा फाईल सापडली नाही.
              </div>
              <p className="text-sm font-bold text-slate-600">
                कृपया RR क्रमांक (उदा. RR-001), ME कोड (उदा. ME A4.1), रजिस्टरचे नाव (उदा. MF-2, OPD)
                किंवा &ldquo;सर्व (All)&rdquo; फिल्टर निवडून पुन्हा शोधा.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setScope('all');
                  setSelectedId(null);
                  setDirectPointOverride(null);
                  inputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>शोध साफ करा (Reset Search)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 divide-y-2 xl:divide-y-0 xl:divide-x-2 divide-slate-200">
              {/* Left Pane: Ranked Results */}
              <div
                className="xl:col-span-5 max-h-[340px] xl:max-h-[580px] overflow-y-auto divide-y divide-slate-200 bg-slate-50/40"
                role="listbox"
                aria-label="Smart search results"
              >
                {results.map((item) => {
                  const isSelected = activeResult?.id === item.id;
                  const typeLabel =
                    item.type === 'point'
                      ? 'मुद्दा'
                      : item.type === 'record'
                      ? 'मिसल रेकॉर्ड'
                      : 'फाईल';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-testid={`smart-result-${item.id}`}
                      onClick={() => {
                        setSelectedId(item.id);
                        setDirectPointOverride(null);
                        if (typeof window !== 'undefined' && window.innerWidth < 1280) {
                          requestAnimationFrame(() => {
                            actionPaneRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                          });
                        }
                      }}
                      className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer block ${
                        isSelected
                          ? 'bg-blue-50 border-l-4 border-l-blue-700'
                          : 'bg-white hover:bg-slate-100 border-l-4 border-l-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 text-[11px] font-extrabold rounded border ${
                              item.type === 'record'
                                ? 'bg-indigo-50 text-indigo-900 border-indigo-200'
                                : item.type === 'file'
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                : 'bg-blue-50 text-blue-900 border-blue-200'
                            }`}
                          >
                            {typeLabel}
                          </span>
                          <span className="font-mono text-xs font-extrabold text-slate-950 tabular-nums">
                            {item.record.recordNo}
                          </span>
                          {item.point && (
                            <span className="font-mono text-xs font-extrabold text-blue-800 tabular-nums">
                              · {item.point.rrNo}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs font-extrabold whitespace-nowrap shrink-0 ${
                            item.isCompleted ? 'text-emerald-800' : 'text-amber-800'
                          }`}
                        >
                          {item.isCompleted ? '✓ पूर्ण' : '○ बाकी'}
                        </span>
                      </div>

                      <div className="text-sm font-extrabold text-slate-950 line-clamp-2 leading-snug">
                        {item.type === 'file' && item.file
                          ? item.file.name
                          : item.point
                          ? item.point.marathiCheckpoint
                          : item.record.marathiMeasurableElement}
                      </div>

                      <div className="mt-1 text-xs font-bold text-slate-600 line-clamp-1">
                        {item.matchedSnippet}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          {item.matchReasons.slice(0, 2).map((reason) => (
                            <span
                              key={reason}
                              className="px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700 bg-slate-100 border border-slate-200 rounded"
                            >
                              {getSmartSearchReasonLabel(reason)}
                            </span>
                          ))}
                        </div>
                        <span className="text-[11px] font-mono font-extrabold text-slate-600 tabular-nums">
                          {item.fileCount > 0 ? `${item.fileCount} फाईल्स` : '0 फाईल'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Pane: Direct Upload / Update / Navigation Action Workspace */}
              <div
                ref={actionPaneRef}
                className="xl:col-span-7 p-3.5 md:p-4 bg-white space-y-3"
                data-testid="smart-search-action-pane"
              >
                {activePoint && activeParentRecord ? (
                  <>
                    {/* Selected Point Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b-2 border-slate-200">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {directPointOverride && (
                            <button
                              type="button"
                              onClick={() => setDirectPointOverride(null)}
                              className="text-xs font-extrabold text-blue-800 hover:underline cursor-pointer"
                            >
                              ← {activeParentRecord.recordNo} वर परत जा
                            </button>
                          )}
                          <span className="font-mono text-sm font-extrabold text-white bg-blue-800 px-2 py-0.5 rounded tabular-nums">
                            {activePoint.recordNo} · {activePoint.rrNo}
                          </span>
                          <span className="font-mono text-xs font-extrabold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-300 tabular-nums">
                            Sr. {activePoint.srNo} · Area {activePoint.areaCode} · पान {activePoint.pageNo}
                          </span>
                          <span
                            className={`text-xs font-extrabold px-2 py-0.5 rounded border ${
                              activePointCompleted
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                : 'bg-amber-50 text-amber-900 border-amber-300'
                            }`}
                          >
                            {activePointCompleted ? '✓ पूर्ण (Completed)' : '○ बाकी (Pending)'}
                          </span>
                        </div>
                        <h3 className="text-base md:text-lg font-extrabold text-slate-950 leading-snug">
                          {activePoint.marathiCheckpoint}
                        </h3>
                        <p className="text-xs md:text-sm font-bold text-slate-600">
                          {activePoint.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onToggleLock(
                            'point',
                            activePoint.id,
                            !activePointLocked,
                            `${activePoint.recordNo} · ${activePoint.rrNo}`
                          )
                        }
                        aria-label={
                          activePointLocked
                            ? `Unlock point ${activePoint.rrNo}`
                            : `Lock point ${activePoint.rrNo}`
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold rounded-md border-2 shrink-0 cursor-pointer ${
                          activePointLocked
                            ? 'bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200'
                            : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {activePointLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>लॉक आहे (Unlock)</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>लॉक करा (Lock)</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Register / Means of Verification Box */}
                    <div className="p-3 bg-emerald-50/70 border-2 border-emerald-200 rounded-lg space-y-1">
                      <div className="text-xs font-extrabold text-emerald-950">
                        घ्यायची माहिती / रजिस्टर / पुरावा (Means of Verification ·{' '}
                        {activePoint.marathiAssessmentMethod})
                      </div>
                      <div className="text-sm font-extrabold text-slate-950">
                        {activePoint.marathiMeansOfVerification}
                      </div>
                      <div className="text-xs font-bold text-slate-700">
                        {activePoint.meansOfVerification}
                      </div>
                    </div>

                    {/* Direct Document Upload Controls */}
                    <div className="p-3.5 bg-blue-50/70 border-2 border-blue-200 rounded-lg space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-extrabold text-blue-950">
                          थेट डॉक्युमेंट / पुरावा अपलोड करा (Select File &amp; Upload)
                        </div>
                        <span className="text-xs font-extrabold text-blue-800">
                          एकाच वेळी अनेक PDF / Photo निवडता येतात
                        </span>
                      </div>

                      {activePointLocked ? (
                        <div className="flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-300 rounded-md text-xs md:text-sm font-extrabold text-amber-950">
                          <Lock className="w-4 h-4 shrink-0 text-amber-700" />
                          <span>
                            हा मुद्दा लॉक केलेला आहे. नवीन फाईल अपलोड किंवा नोंद अपडेट करण्यासाठी वरून अनलॉक करा.
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer transition-colors">
                            <Upload className="w-4 h-4" />
                            <span>PDF / Photo निवडा (Upload)</span>
                            <input
                              type="file"
                              multiple
                              accept="application/pdf,image/jpeg,image/png"
                              data-testid="smart-search-file-input"
                              className="sr-only"
                              onChange={(e) => {
                                const selected = normalizeSelectedFiles(e.target.files);
                                e.target.value = '';
                                if (selected.length > 0) {
                                  onUploadFilesForPoint(activePoint, selected);
                                }
                              }}
                            />
                          </label>

                          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-extrabold text-emerald-950 bg-emerald-100 hover:bg-emerald-200 border-2 border-emerald-400 rounded-md cursor-pointer transition-colors">
                            <Camera className="w-4 h-4" />
                            <span>कॅमेरा (Camera)</span>
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              className="sr-only"
                              onChange={(e) => {
                                const selected = normalizeSelectedFiles(e.target.files);
                                e.target.value = '';
                                if (selected.length > 0) {
                                  onUploadFilesForPoint(activePoint, selected);
                                }
                              }}
                            />
                          </label>
                        </div>
                      )}

                      {activePointUploading && uploadProgress && (
                        <div className="space-y-1 pt-1">
                          <div className="flex items-center justify-between text-xs font-extrabold text-blue-950">
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" />
                              {uploadProgress.currentFileName}
                            </span>
                            <span className="font-mono tabular-nums">
                              {uploadProgress.completedFiles}/{uploadProgress.totalFiles} (
                              {uploadProgress.percent}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-blue-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-700 transition-all duration-200"
                              style={{ width: `${Math.max(4, uploadProgress.percent)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Direct Inline Note / Update Box */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`smart-note-${activePoint.id}`}
                        className="block text-sm font-extrabold text-slate-900"
                      >
                        नोंद / रजिस्टर माहिती अपडेट करा (Quick Note / Data Entry)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <textarea
                          id={`smart-note-${activePoint.id}`}
                          data-testid="smart-search-note-input"
                          rows={2}
                          disabled={activePointLocked}
                          value={pointNotes[activePoint.id] || ''}
                          onChange={(e) => onUpdatePointNote(activePoint, e.target.value)}
                          placeholder="येथे रजिस्टर क्रमांक, दिनांक किंवा तपासणीची नोंद थेट लिहा व सेव्ह करा..."
                          className="flex-1 px-3 py-2 text-sm font-bold text-slate-950 bg-slate-50 border-2 border-slate-300 rounded-md focus:outline-none focus:bg-white focus:border-blue-700 disabled:opacity-60"
                        />
                        <button
                          type="button"
                          disabled={activePointLocked}
                          data-testid="smart-search-save-note-btn"
                          onClick={() => onSavePointNote(activePoint)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Save className="w-4 h-4" />
                          <span>नोंद सेव्ह करा</span>
                        </button>
                      </div>
                    </div>

                    {/* Uploaded Files for This Point */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-slate-900">
                          अपलोड केलेल्या फाईल्स ({activePointFiles.length})
                        </span>
                      </div>

                      {activePointFiles.length === 0 ? (
                        <div className="p-3 text-xs md:text-sm font-bold text-slate-600 bg-slate-50 border border-dashed border-slate-300 rounded-md">
                          या मुद्द्यासाठी अद्याप कोणतीही PDF किंवा Photo फाईल अपलोड केलेली नाही.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {activePointFiles.map((file) => {
                            const lockedFile = isFileLocked(file.id, activePoint.id, locks);
                            const isHighlightedFile =
                              activeResult?.type === 'file' && activeResult.file?.id === file.id;
                            return (
                              <div
                                key={file.id}
                                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border ${
                                  isHighlightedFile
                                    ? 'bg-emerald-50 border-emerald-400'
                                    : 'bg-slate-50 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  {file.mimeType === 'application/pdf' ? (
                                    <FileText className="w-4 h-4 text-red-700 shrink-0" />
                                  ) : (
                                    <ImageIcon className="w-4 h-4 text-blue-700 shrink-0" />
                                  )}
                                  <span className="text-xs md:text-sm font-extrabold text-slate-950 truncate">
                                    {file.name}
                                  </span>
                                  {lockedFile && (
                                    <Lock
                                      className="w-3.5 h-3.5 text-amber-700 shrink-0"
                                      aria-label="Locked file"
                                    />
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onPreviewFile(file, activePoint)}
                                    aria-label={`Preview ${file.name}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>पहा</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDownloadFile(file)}
                                    aria-label={`Download ${file.name}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>डाउनलोड</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={lockedFile}
                                    onClick={() => onRequestSafeDelete(file, activePoint)}
                                    aria-label={`Delete ${file.name}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer disabled:opacity-40"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Quick Jump Buttons */}
                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="smart-search-jump-checklist"
                        onClick={() => {
                          onJumpToPoint(activePoint);
                          setIsOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs md:text-sm font-extrabold text-slate-950 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer"
                      >
                        <FileCheck2 className="w-4 h-4 text-blue-700" />
                        <span>चेकलिस्टवर जा (Checklist)</span>
                      </button>
                      <button
                        type="button"
                        data-testid="smart-search-jump-misal"
                        onClick={() => {
                          onJumpToRecord(activeParentRecord, 'misal-cover');
                          setIsOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs md:text-sm font-extrabold text-slate-950 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-indigo-700" />
                        <span>मिसल कव्हर 2026 उघडा</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCombinedForPoint(activePoint)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs md:text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                      >
                        <Layers className="w-4 h-4" />
                        <span>एकत्रित PDF</span>
                      </button>
                    </div>
                  </>
                ) : activeResult && activeResult.type === 'record' ? (
                  /* Selected Misal Record Action Workspace */
                  (() => {
                    const rec = activeResult.record;
                    const prog = getRecordProgress(rec, filesByPoint, pointNotes);
                    const recLocked = isRecordLocked(rec.recordNo, locks);

                    return (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b-2 border-slate-200">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-extrabold text-white bg-indigo-800 px-2.5 py-0.5 rounded tabular-nums">
                                {rec.recordNo}
                              </span>
                              <span className="font-mono text-xs font-extrabold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-300 tabular-nums">
                                Area {rec.areaCode} · पूर्ण {prog.completed}/{prog.total}
                              </span>
                            </div>
                            <h3 className="text-base md:text-lg font-extrabold text-slate-950 leading-snug">
                              {rec.marathiMeasurableElement}
                            </h3>
                            <p className="text-xs md:text-sm font-bold text-slate-600">
                              {rec.measurableElement}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onToggleLock('record', rec.recordNo, !recLocked, `${rec.recordNo} मिसल कव्हर`)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold rounded-md border-2 shrink-0 cursor-pointer ${
                              recLocked
                                ? 'bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200'
                                : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {recLocked ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>लॉक आहे</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3.5 h-3.5" />
                                <span>लॉक करा</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Quick Update Misal Cover Metadata */}
                        {recordMetaDraft && (
                          <div className="p-3.5 bg-indigo-50/60 border-2 border-indigo-200 rounded-lg space-y-3">
                            <div className="text-sm font-extrabold text-indigo-950">
                              मिसल कव्हर माहिती थेट अपडेट करा (Quick Update Record Metadata)
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label
                                  htmlFor="smart-rec-fileno"
                                  className="block text-xs font-extrabold text-slate-700 mb-1"
                                >
                                  फाईल क्र. (File No.)
                                </label>
                                <input
                                  id="smart-rec-fileno"
                                  type="text"
                                  disabled={recLocked}
                                  value={recordMetaDraft.fileNo}
                                  onChange={(e) =>
                                    setRecordMetaDraft((prev) =>
                                      prev ? { ...prev, fileNo: e.target.value } : prev
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm font-bold bg-white border-2 border-slate-300 rounded-md disabled:opacity-60"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor="smart-rec-dept"
                                  className="block text-xs font-extrabold text-slate-700 mb-1"
                                >
                                  विभाग (Department)
                                </label>
                                <input
                                  id="smart-rec-dept"
                                  type="text"
                                  disabled={recLocked}
                                  value={recordMetaDraft.department}
                                  onChange={(e) =>
                                    setRecordMetaDraft((prev) =>
                                      prev ? { ...prev, department: e.target.value } : prev
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm font-bold bg-white border-2 border-slate-300 rounded-md disabled:opacity-60"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor="smart-rec-start"
                                  className="block text-xs font-extrabold text-slate-700 mb-1"
                                >
                                  सुरुवात दिनांक (Start Date)
                                </label>
                                <input
                                  id="smart-rec-start"
                                  type="text"
                                  disabled={recLocked}
                                  value={recordMetaDraft.startDate}
                                  onChange={(e) =>
                                    setRecordMetaDraft((prev) =>
                                      prev ? { ...prev, startDate: e.target.value } : prev
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm font-bold bg-white border-2 border-slate-300 rounded-md disabled:opacity-60"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor="smart-rec-end"
                                  className="block text-xs font-extrabold text-slate-700 mb-1"
                                >
                                  शेवट दिनांक (End Date)
                                </label>
                                <input
                                  id="smart-rec-end"
                                  type="text"
                                  disabled={recLocked}
                                  value={recordMetaDraft.endDate}
                                  onChange={(e) =>
                                    setRecordMetaDraft((prev) =>
                                      prev ? { ...prev, endDate: e.target.value } : prev
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm font-bold bg-white border-2 border-slate-300 rounded-md disabled:opacity-60"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={recLocked}
                              data-testid="smart-search-save-record-btn"
                              onClick={() =>
                                onUpdateRecordMeta(rec.recordNo, {
                                  fileNo: recordMetaDraft.fileNo,
                                  department: recordMetaDraft.department,
                                  startDate: recordMetaDraft.startDate,
                                  endDate: recordMetaDraft.endDate,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs md:text-sm font-extrabold text-white bg-indigo-700 hover:bg-indigo-800 rounded-md cursor-pointer disabled:opacity-50"
                            >
                              <Save className="w-4 h-4" />
                              <span>मिसल कव्हर अपडेट करा (Update Record)</span>
                            </button>
                          </div>
                        )}

                        {/* Sub-Points inside this Record — click any to upload directly */}
                        <div className="space-y-2">
                          <div className="text-sm font-extrabold text-slate-900">
                            या रेकॉर्डमधील सब-पॉईंट्स (अपलोड करण्यासाठी मुद्दा निवडा · {rec.points.length})
                          </div>
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {rec.points.map((pt) => {
                              const done = isPointCompleted(pt.id, filesByPoint, pointNotes);
                              const fCount = (filesByPoint[pt.id] || []).length;
                              return (
                                <button
                                  key={pt.id}
                                  type="button"
                                  onClick={() => setDirectPointOverride(pt)}
                                  className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-400 rounded-md transition-colors cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs font-extrabold text-blue-800 tabular-nums">
                                        {pt.rrNo}
                                      </span>
                                      <span
                                        className={`text-[11px] font-extrabold ${
                                          done ? 'text-emerald-800' : 'text-amber-800'
                                        }`}
                                      >
                                        {done ? '✓ पूर्ण' : '○ बाकी'}
                                      </span>
                                    </div>
                                    <div className="text-xs font-extrabold text-slate-900 truncate">
                                      {pt.marathiCheckpoint}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0 text-xs font-extrabold text-blue-800">
                                    <span>{fCount > 0 ? `${fCount} फाईल` : 'अपलोड'}</span>
                                    <ChevronRight className="w-4 h-4" />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Record Jump Actions */}
                        <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToRecord(rec, 'misal-cover');
                              setIsOpen(false);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs md:text-sm font-extrabold text-white bg-indigo-700 hover:bg-indigo-800 rounded-md cursor-pointer"
                          >
                            <FolderOpen className="w-4 h-4" />
                            <span>मिसल कव्हर 2026 उघडा</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToRecord(rec, 'checklist');
                              setIsOpen(false);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs md:text-sm font-extrabold text-slate-950 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4 text-blue-700" />
                            <span>सर्व मुद्दे पहा (Checklist)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCombinedForRecord(rec)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs md:text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                          >
                            <Layers className="w-4 h-4" />
                            <span>एकत्रित PDF</span>
                          </button>
                        </div>
                      </>
                    );
                  })()
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
