import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Upload,
  FileText,
  Image as ImageIcon,
  Eye,
  Download,
  Trash2,
  Layers,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  BookOpen,
  Printer,
  Camera,
  LayoutList,
  LayoutGrid,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  Save,
  RefreshCw,
} from 'lucide-react';
import {
  EvidenceFile,
  NQAS_RECORDS_2026,
  NqasMisalRecord,
  NqasReferencePoint,
} from './data/nqasData';
import {
  PointStatusFilter,
  computeNqasStats,
  filterNqasPoints,
  getRecordProgress,
  isPointCompleted,
} from './utils/nqasLogic';
import {
  deleteEvidenceFileDirectlyFromDrive,
  downloadEvidenceFile,
  loadSavedFilesByPoint,
  loadSavedPointNotes,
  loadSavedRecordsMeta,
  purgeAllLocalBrowserStorage,
  syncPointNoteDirectlyToDrive,
  syncRecordMetaDirectlyToDrive,
  syncStateDirectlyFromDrive,
  uploadEvidenceFileDirectlyToDrive,
} from './utils/storageService';
import { createSampleEvidencePdf, createSampleEvidencePhoto } from './utils/pdfMerger';
import { MisalCoverSheet2026 } from './components/MisalCoverSheet2026';
import { CombinedPdfModal } from './components/CombinedPdfModal';
import { FilePreviewModal } from './components/FilePreviewModal';
import { NqasAnalyticsSection } from './components/NqasAnalyticsSection';

type ActiveTab = 'checklist' | 'pending' | 'misal-cover' | 'original-pdf';
type DeviceViewMode = 'auto' | 'pc-table' | 'mobile-cards';

const NAV_STORAGE_KEY = 'nqas_2026_active_cascade_nav_v1';

interface SavedCascadeNav {
  selectedArea: string;
  selectedRecordNo: string;
  selectedSubPointId: string;
}

function loadInitialCascadeNav(): SavedCascadeNav {
  const firstRecord = NQAS_RECORDS_2026[0];
  const firstPoint = firstRecord.points[0];
  const fallback: SavedCascadeNav = {
    selectedArea: firstRecord.areaCode,
    selectedRecordNo: firstRecord.recordNo,
    selectedSubPointId: firstPoint.id,
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedCascadeNav>;
    return {
      selectedArea: parsed.selectedArea || fallback.selectedArea,
      selectedRecordNo: parsed.selectedRecordNo || fallback.selectedRecordNo,
      selectedSubPointId: parsed.selectedSubPointId || fallback.selectedSubPointId,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [records, setRecords] = useState<NqasMisalRecord[]>(() => loadSavedRecordsMeta());
  const [filesByPoint, setFilesByPoint] = useState<Record<string, EvidenceFile[]>>(() =>
    loadSavedFilesByPoint()
  );
  const [pointNotes, setPointNotes] = useState<Record<string, string>>(() =>
    loadSavedPointNotes()
  );
  const [isLoadingDb, setIsLoadingDb] = useState(false);

  // 3-Level Hierarchical Cascade State: Area (A-H) -> Point (ME Record) -> Sub-Point & RR
  const initialNav = useMemo(() => loadInitialCascadeNav(), []);
  const [activeTab, setActiveTab] = useState<ActiveTab>('checklist');
  const [selectedArea, setSelectedArea] = useState<string>(initialNav.selectedArea);
  const [selectedRecordNo, setSelectedRecordNo] = useState<string>(initialNav.selectedRecordNo);
  const [selectedSubPointId, setSelectedSubPointId] = useState<string>(
    initialNav.selectedSubPointId
  );
  const [statusFilter, setStatusFilter] = useState<PointStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [deviceViewMode, setDeviceViewMode] = useState<DeviceViewMode>('auto');
  const [isMobileRecordsDrawerOpen, setIsMobileRecordsDrawerOpen] = useState(false);

  // Modals state
  const [combinedModalTarget, setCombinedModalTarget] = useState<{
    record: NqasMisalRecord;
    onlyPointId?: string;
  } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    file: EvidenceFile;
    point: NqasReferencePoint;
  } | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          NAV_STORAGE_KEY,
          JSON.stringify({
            selectedArea,
            selectedRecordNo,
            selectedSubPointId,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [selectedArea, selectedRecordNo, selectedSubPointId]);

  const runCloudSync = async (forceSync = false, showNotice = false) => {
    setIsSyncing(true);
    try {
      const synced = await syncStateDirectlyFromDrive(forceSync);
      setFilesByPoint(synced.filesByPoint);
      setRecords(synced.records);
      setPointNotes(synced.pointNotes);
      if (showNotice) {
        setBannerNotice('✓ सर्व डेटा व अपलोड केलेल्या PDF फाईल्स ताज्या केल्या (Synced).');
      }
    } catch {
      // ignore transient sync error
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    purgeAllLocalBrowserStorage();
    syncStateDirectlyFromDrive(true)
      .then((synced) => {
        if (mounted) {
          setFilesByPoint(synced.filesByPoint);
          setRecords(synced.records);
          setPointNotes(synced.pointNotes);
          setIsLoadingDb(false);
        }
      })
      .catch(() => {
        if (mounted) setIsLoadingDb(false);
      });

    let lastFocusSyncAt = Date.now();
    const handleFocusSync = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastFocusSyncAt < 8000) return;
      lastFocusSyncAt = now;
      void syncStateDirectlyFromDrive(true)
        .then((synced) => {
          if (mounted) {
            setFilesByPoint(synced.filesByPoint);
            setRecords(synced.records);
            setPointNotes(synced.pointNotes);
          }
        })
        .catch(() => {});
    };

    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);

    return () => {
      mounted = false;
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, []);

  const stats = useMemo(
    () => computeNqasStats(records, filesByPoint, pointNotes),
    [records, filesByPoint, pointNotes]
  );

  const allPoints = useMemo(() => records.flatMap((r) => r.points), [records]);

  // Step 1 -> Step 2: Records belonging to the selected Area
  const areaRecords = useMemo(() => {
    if (selectedArea === 'ALL') return records;
    return records.filter((r) => r.areaCode === selectedArea);
  }, [records, selectedArea]);

  // Active Point (ME Record)
  const activeCoverRecord = useMemo(() => {
    if (selectedRecordNo !== 'ALL') {
      const found = records.find((r) => r.recordNo === selectedRecordNo);
      if (found) return found;
    }
    return areaRecords[0] || records[0];
  }, [records, areaRecords, selectedRecordNo]);

  // Step 2 -> Step 3: Sub-points & RR numbers belonging to the selected Point (ME Record)
  const subPointsForSelectedRecord = useMemo(() => {
    if (selectedRecordNo === 'ALL') {
      if (selectedArea === 'ALL') return allPoints;
      return allPoints.filter((p) => p.areaCode === selectedArea);
    }
    return activeCoverRecord.points;
  }, [allPoints, selectedArea, selectedRecordNo, activeCoverRecord]);

  // Cascade handlers so changing Area -> updates Point -> updates Sub-Point & RR automatically
  const handleSelectAreaCascade = (newAreaCode: string) => {
    setSelectedArea(newAreaCode);
    const matchingRecords =
      newAreaCode === 'ALL'
        ? records
        : records.filter((r) => r.areaCode === newAreaCode);
    const firstRec = matchingRecords[0] || records[0];
    setSelectedRecordNo(firstRec.recordNo);
    const firstPt = firstRec.points[0];
    setSelectedSubPointId(firstPt ? firstPt.id : 'ALL');
  };

  const handleSelectRecordCascade = (newRecordNo: string) => {
    if (newRecordNo === 'ALL') {
      setSelectedRecordNo('ALL');
      setSelectedSubPointId('ALL');
      return;
    }
    const foundRec = records.find((r) => r.recordNo === newRecordNo);
    if (foundRec) {
      if (selectedArea !== 'ALL' && foundRec.areaCode !== selectedArea) {
        setSelectedArea(foundRec.areaCode);
      }
      setSelectedRecordNo(foundRec.recordNo);
      const firstPt = foundRec.points[0];
      setSelectedSubPointId(firstPt ? firstPt.id : 'ALL');
    }
  };

  const handleSelectSubPointCascade = (newSubPointId: string) => {
    setSelectedSubPointId(newSubPointId);
    if (newSubPointId !== 'ALL') {
      const pt = allPoints.find((p) => p.id === newSubPointId);
      if (pt) {
        if (selectedRecordNo !== pt.recordNo) {
          setSelectedRecordNo(pt.recordNo);
        }
        if (selectedArea !== 'ALL' && selectedArea !== pt.areaCode) {
          setSelectedArea(pt.areaCode);
        }
      }
    }
  };

  // Prev / Next Sub-Point navigation across the current Point or entire Area
  const currentSubPointIndex = useMemo(() => {
    return subPointsForSelectedRecord.findIndex((p) => p.id === selectedSubPointId);
  }, [subPointsForSelectedRecord, selectedSubPointId]);

  const handleStepSubPoint = (direction: -1 | 1) => {
    if (subPointsForSelectedRecord.length === 0) return;
    if (currentSubPointIndex === -1) {
      handleSelectSubPointCascade(subPointsForSelectedRecord[0].id);
      return;
    }
    const nextIdx = currentSubPointIndex + direction;
    if (nextIdx >= 0 && nextIdx < subPointsForSelectedRecord.length) {
      handleSelectSubPointCascade(subPointsForSelectedRecord[nextIdx].id);
    } else {
      // Move to previous/next Record in the Area if at boundary
      const recIdx = areaRecords.findIndex((r) => r.recordNo === activeCoverRecord.recordNo);
      const nextRecIdx = recIdx + direction;
      if (nextRecIdx >= 0 && nextRecIdx < areaRecords.length) {
        const targetRec = areaRecords[nextRecIdx];
        setSelectedRecordNo(targetRec.recordNo);
        const targetPt =
          direction === 1
            ? targetRec.points[0]
            : targetRec.points[targetRec.points.length - 1];
        if (targetPt) {
          setSelectedSubPointId(targetPt.id);
        }
      }
    }
  };

  const effectiveStatusFilter: PointStatusFilter =
    activeTab === 'pending' ? 'pending' : statusFilter;

  const isGlobalSearchActive = searchQuery.trim().length > 0;

  const filteredPoints = useMemo(() => {
    if (isGlobalSearchActive) {
      return filterNqasPoints({
        points: allPoints,
        areaCode: 'ALL',
        recordNo: 'ALL',
        subPointId: 'ALL',
        status: effectiveStatusFilter,
        searchQuery,
        filesByPoint,
        pointNotes,
      });
    }
    return filterNqasPoints({
      points: allPoints,
      areaCode: selectedArea,
      recordNo: selectedRecordNo,
      subPointId: selectedSubPointId,
      status: effectiveStatusFilter,
      searchQuery,
      filesByPoint,
      pointNotes,
    });
  }, [
    allPoints,
    isGlobalSearchActive,
    selectedArea,
    selectedRecordNo,
    selectedSubPointId,
    effectiveStatusFilter,
    searchQuery,
    filesByPoint,
    pointNotes,
  ]);

  const handleUpdateRecordMeta = (
    recordNo: string,
    updates: Partial<
      Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
    >
  ) => {
    setRecords((prev) =>
      prev.map((r) => (r.recordNo === recordNo ? { ...r, ...updates } : r))
    );
    void syncRecordMetaDirectlyToDrive(recordNo, updates);
    setBannerNotice(`✓ ${recordNo} मिसल कव्हर माहिती सेव्ह केली (Synced to Drive).`);
  };

  const handleUpdatePointNote = (point: NqasReferencePoint, noteText: string) => {
    setPointNotes((prev) => {
      const next = { ...prev };
      if (noteText.trim()) {
        next[point.id] = noteText;
      } else {
        delete next[point.id];
      }
      return next;
    });
    void syncPointNoteDirectlyToDrive(point.id, noteText);
  };

  const handleSavePointNoteExplicit = (point: NqasReferencePoint) => {
    const currentText = pointNotes[point.id] || '';
    void syncPointNoteDirectlyToDrive(point.id, currentText, true);
    setBannerNotice(
      `✓ ${point.recordNo} · ${point.rrNo} (Sr.${point.srNo}) ची माहिती / डेटा एन्ट्री सेव्ह केली!`
    );
  };

  const handleUploadFilesForPoint = async (
    point: NqasReferencePoint,
    fileList: FileList
  ) => {
    const newFiles: EvidenceFile[] = [];
    setBannerNotice(
      `Uploading and syncing ${fileList.length} file(s) for ${point.recordNo} · ${point.rrNo}...`
    );

    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      const isPdf =
        f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
      const isPng = f.type === 'image/png' || f.name.toLowerCase().endsWith('.png');
      const mimeType: EvidenceFile['mimeType'] = isPdf
        ? 'application/pdf'
        : isPng
        ? 'image/png'
        : 'image/jpeg';

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(f);
      });

      const syncedEvidence = await uploadEvidenceFileDirectlyToDrive({
        pointId: point.id,
        recordNo: point.recordNo,
        rrNo: point.rrNo,
        fileName: f.name,
        mimeType,
        sizeBytes: f.size,
        dataUrl,
      });

      newFiles.push(syncedEvidence);
    }

    if (newFiles.length > 0) {
      setFilesByPoint((prev) => ({
        ...prev,
        [point.id]: [...(prev[point.id] || []), ...newFiles],
      }));
      setBannerNotice(
        `✓ ${point.recordNo} · ${point.rrNo} साठी ${newFiles.length} फाईल अपलोड व सेव्ह झाली (वर्ष 2026).`
      );
    }
  };

  const handleQuickSampleForPoint = async (
    point: NqasReferencePoint,
    type: 'pdf' | 'photo'
  ) => {
    const isPdf = type === 'pdf';
    setBannerNotice(
      `Syncing 2026 ${isPdf ? 'PDF' : 'Photo'} evidence for ${point.recordNo} (${point.rrNo})...`
    );
    const dataUrl = isPdf
      ? await createSampleEvidencePdf(point, '2026')
      : createSampleEvidencePhoto(point, '2026');
    const ext = isPdf ? 'pdf' : 'png';
    const safeRr = point.rrNo.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${safeRr}_Evidence_2026.${ext}`;
    const mimeType: EvidenceFile['mimeType'] = isPdf ? 'application/pdf' : 'image/png';

    const syncedEvidence = await uploadEvidenceFileDirectlyToDrive({
      pointId: point.id,
      recordNo: point.recordNo,
      rrNo: point.rrNo,
      fileName,
      mimeType,
      sizeBytes: Math.round(dataUrl.length * 0.75),
      dataUrl,
    });

    setFilesByPoint((prev) => ({
      ...prev,
      [point.id]: [...(prev[point.id] || []), syncedEvidence],
    }));
    setBannerNotice(
      `✓ ${point.recordNo} (${point.rrNo}) साठी 2026 ${isPdf ? 'PDF' : 'Photo'} पुरावा सेव्ह झाला.`
    );
  };

  const handleDeleteFile = async (fileId: string, pointId: string) => {
    setFilesByPoint((prev) => {
      const current = prev[pointId] || [];
      const updated = current.filter((f) => f.id !== fileId);
      const next = { ...prev };
      if (updated.length === 0) {
        delete next[pointId];
      } else {
        next[pointId] = updated;
      }
      return next;
    });
    setDeletingFileId(null);
    await deleteEvidenceFileDirectlyFromDrive(fileId, pointId);
    setBannerNotice('फाईल काढून टाकली (Evidence file removed).');
  };

  const openCombinedForPoint = (point: NqasReferencePoint) => {
    const rec = records.find((r) => r.recordNo === point.recordNo) || records[0];
    setCombinedModalTarget({ record: rec, onlyPointId: point.id });
  };

  const openCombinedForRecord = (record: NqasMisalRecord, pointId?: string) => {
    setCombinedModalTarget({ record, onlyPointId: pointId });
  };

  const tableContainerClass =
    deviceViewMode === 'pc-table'
      ? 'block'
      : deviceViewMode === 'mobile-cards'
      ? 'hidden print:block'
      : 'hidden md:block print:block';

  const cardsContainerClass =
    deviceViewMode === 'mobile-cards'
      ? 'block no-print'
      : deviceViewMode === 'pc-table'
      ? 'hidden'
      : 'block md:hidden no-print';

  const activeRecordProgress = useMemo(
    () => getRecordProgress(activeCoverRecord, filesByPoint, pointNotes),
    [activeCoverRecord, filesByPoint, pointNotes]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-950 font-bold text-base pb-20 md:pb-0">
      {/* Top Bar: Large Bold Typography */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-2 xl:gap-4 px-3 md:px-5 py-3 bg-white border-b-2 border-slate-300 shadow-xs">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('checklist');
          }}
          className="text-sm sm:text-base xl:text-lg font-extrabold tracking-tight text-slate-950 min-w-0 truncate shrink"
        >
          NQAS 2026 · प्राथमिक आरोग्य केंद्र भादा
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-sm xl:text-base font-extrabold text-slate-700 shrink-0"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('checklist');
              setStatusFilter('all');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'checklist'
                ? 'text-blue-800 font-extrabold underline decoration-3 underline-offset-8'
                : 'hover:text-slate-950'
            }`}
          >
            सर्व मुद्दे ({stats.totalPoints})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('pending');
              setStatusFilter('pending');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'pending'
                ? 'text-blue-800 font-extrabold underline decoration-3 underline-offset-8'
                : 'hover:text-slate-950'
            }`}
          >
            राहिलेले मुद्दे ({stats.pendingPoints})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('misal-cover')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'misal-cover'
                ? 'text-blue-800 font-extrabold underline decoration-3 underline-offset-8'
                : 'hover:text-slate-950'
            }`}
          >
            मिसल कव्हर 2026
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('original-pdf')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'original-pdf'
                ? 'text-blue-800 font-extrabold underline decoration-3 underline-offset-8'
                : 'hover:text-slate-950'
            }`}
          >
            मूळ PDF फाईल
          </button>
        </nav>

        <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void runCloudSync(true, true)}
            disabled={isSyncing}
            aria-label="Sync latest data and PDFs"
            className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 text-sm font-extrabold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">सिंक (Sync)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print current view"
            className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 text-sm font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">प्रिंट (Print)</span>
          </button>
          <button
            type="button"
            onClick={() => openCombinedForRecord(activeCoverRecord)}
            className="inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-2 text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span className="hidden sm:inline">एकत्रित PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Layout: Desktop Left Sidebar + Right Content Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Persistent Left Sidebar */}
        <aside className="no-print hidden lg:flex lg:w-80 shrink-0 bg-white border-r-2 border-slate-200 flex-col">
          <div className="p-4 border-b-2 border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-sm font-extrabold text-slate-700">
              <span>राष्ट्रीय आरोग्य कार्यक्रम</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-extrabold text-blue-800 tabular-nums">
                वर्ष 2026
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-sm font-extrabold text-slate-900">
                  एकूण प्रगती (2026 Progress)
                </span>
                <span className="text-base font-mono font-extrabold text-slate-950 tabular-nums">
                  {stats.completedPoints} / {stats.totalPoints} ({stats.completionPercentage}%)
                </span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 transition-all duration-200"
                  style={{ width: `${Math.max(2, stats.completionPercentage)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('checklist');
                  setStatusFilter('all');
                }}
                className="p-2.5 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md text-left cursor-pointer"
              >
                <div className="text-xs font-extrabold text-slate-700">एकूण मुद्दे</div>
                <div className="text-base font-mono font-extrabold text-slate-950 tabular-nums">
                  {stats.totalPoints}
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('checklist');
                  setStatusFilter('completed');
                }}
                className="p-2.5 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-300 rounded-md text-left cursor-pointer"
              >
                <div className="text-xs font-extrabold text-emerald-900">पूर्ण (Done)</div>
                <div className="text-base font-mono font-extrabold text-emerald-900 tabular-nums">
                  {stats.completedPoints}
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pending');
                  setStatusFilter('pending');
                }}
                className="p-2.5 bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 rounded-md text-left cursor-pointer"
              >
                <div className="text-xs font-extrabold text-amber-950">राहिलेले</div>
                <div className="text-base font-mono font-extrabold text-amber-950 tabular-nums">
                  {stats.pendingPoints}
                </div>
              </button>
            </div>
          </div>

          {/* Step 1 in Sidebar: Area of Concern Selector (A to H) */}
          <div className="p-4 border-b-2 border-slate-200">
            <label
              htmlFor="sidebar-area-select"
              className="block text-sm font-extrabold text-slate-900 mb-1.5"
            >
              1. विभाग निवडा (Area A–H)
            </label>
            <select
              id="sidebar-area-select"
              value={selectedArea}
              onChange={(e) => handleSelectAreaCascade(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-extrabold text-slate-950 bg-slate-50 border-2 border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
            >
              {stats.byArea.map((a) => (
                <option key={a.areaCode} value={a.areaCode}>
                  Area {a.areaCode}: {a.marathiTitle} ({a.completed}/{a.total} पूर्ण)
                </option>
              ))}
              <option value="ALL">
                सर्व विभाग (All Areas A–H · {stats.completedPoints}/{stats.totalPoints})
              </option>
            </select>
          </div>

          {/* Step 2 in Sidebar: Points (ME Records) in Selected Area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 max-h-[calc(100vh-320px)]">
            <div className="px-2 py-1 text-xs font-extrabold text-slate-700 flex items-center justify-between">
              <span>2. मुख्य पॉईंट्स (Area {selectedArea} Points)</span>
              <span className="font-mono tabular-nums">{areaRecords.length}</span>
            </div>

            {areaRecords.map((rec) => {
              const prog = getRecordProgress(rec, filesByPoint, pointNotes);
              const isSelected = activeCoverRecord.recordNo === rec.recordNo && selectedRecordNo !== 'ALL';
              return (
                <button
                  key={rec.recordNo}
                  type="button"
                  onClick={() => handleSelectRecordCascade(rec.recordNo)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm rounded-md transition-colors text-left cursor-pointer border ${
                    isSelected
                      ? 'bg-blue-700 text-white font-extrabold border-blue-800'
                      : 'text-slate-900 hover:bg-slate-100 font-bold border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono font-extrabold text-base tabular-nums">
                      {rec.recordNo}
                    </div>
                    <div
                      className={`text-xs font-bold truncate ${
                        isSelected ? 'text-blue-100' : 'text-slate-700'
                      }`}
                      title={rec.marathiMeasurableElement}
                    >
                      {rec.marathiMeasurableElement}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                      isSelected
                        ? 'text-white'
                        : prog.pending === 0
                        ? 'text-emerald-700'
                        : 'text-slate-800'
                    }`}
                  >
                    {prog.completed}/{prog.total}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Mobile Slide-Over Drawer for Area -> Point -> Sub-Point */}
        {isMobileRecordsDrawerOpen && (
          <div
            className="no-print fixed inset-0 z-50 lg:hidden bg-slate-900/70 flex justify-start"
            role="dialog"
            aria-modal="true"
            aria-label="Select Area of Concern and ME Record"
          >
            <div className="bg-white w-85 max-w-[90vw] h-full flex flex-col overflow-hidden">
              <div className="p-4 border-b-2 border-slate-200 flex items-center justify-between bg-slate-50">
                <div>
                  <div className="text-base font-extrabold text-slate-950">
                    विभाग व पॉईंट निवडा (Area &amp; Point)
                  </div>
                  <div className="text-sm font-bold text-slate-700">
                    पूर्ण: {stats.completedPoints} / एकूण: {stats.totalPoints}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileRecordsDrawerOpen(false)}
                  aria-label="Close Records Drawer"
                  className="p-1.5 text-slate-600 hover:text-slate-950 rounded-md cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-3.5 border-b-2 border-slate-200">
                <label
                  htmlFor="mobile-area-select"
                  className="block text-sm font-extrabold text-slate-900 mb-1"
                >
                  1. विभाग निवडा (Area A–H)
                </label>
                <select
                  id="mobile-area-select"
                  value={selectedArea}
                  onChange={(e) => handleSelectAreaCascade(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-extrabold text-slate-950 bg-slate-50 border-2 border-slate-300 rounded-md"
                >
                  {stats.byArea.map((a) => (
                    <option key={a.areaCode} value={a.areaCode}>
                      Area {a.areaCode}: {a.marathiTitle} ({a.completed}/{a.total})
                    </option>
                  ))}
                  <option value="ALL">सर्व विभाग (All Areas A–H)</option>
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {areaRecords.map((rec) => {
                  const prog = getRecordProgress(rec, filesByPoint, pointNotes);
                  const isSelected = activeCoverRecord.recordNo === rec.recordNo;
                  return (
                    <button
                      key={rec.recordNo}
                      type="button"
                      onClick={() => {
                        handleSelectRecordCascade(rec.recordNo);
                        setIsMobileRecordsDrawerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-3 text-sm rounded-md transition-colors text-left cursor-pointer border ${
                        isSelected
                          ? 'bg-blue-700 text-white font-extrabold border-blue-800'
                          : 'text-slate-900 hover:bg-slate-100 font-bold border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-extrabold text-base tabular-nums">
                          {rec.recordNo}
                        </div>
                        <div
                          className={`text-xs font-bold truncate ${
                            isSelected ? 'text-blue-100' : 'text-slate-700'
                          }`}
                        >
                          {rec.marathiMeasurableElement}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-extrabold tabular-nums shrink-0">
                        {prog.completed}/{prog.total}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Right Main Content Viewport */}
        <main className="flex-1 min-w-0 p-3 md:p-6 space-y-4 md:space-y-5">
          {/* Notification Banner */}
          {bannerNotice && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-blue-50 border-2 border-blue-300 rounded-lg text-sm md:text-base font-extrabold text-blue-950">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0" />
                <span>{bannerNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerNotice(null)}
                className="text-blue-800 hover:underline font-extrabold cursor-pointer"
              >
                बंद करा (Dismiss)
              </button>
            </div>
          )}

          {/* TAB 1 & TAB 2: CHECKLIST & PENDING POINTS TRACKER */}
          {(activeTab === 'checklist' || activeTab === 'pending') && (
            <div className="space-y-4 md:space-y-5">
              {/* Print-Only Official Document Banner */}
              <div className="print-only border-2 border-slate-900 p-4 mb-4">
                <div className="text-center space-y-1 border-b-2 border-slate-900 pb-3">
                  <div className="text-xl font-extrabold text-slate-950">
                    MISAL COVER &amp; NQAS CHECKLIST REPORT (मिसल कव्हर २०२६)
                  </div>
                  <div className="text-lg font-extrabold text-slate-900">
                    कार्यालय:- प्राथमिक आरोग्य केंद्र भादा · शाखा:- राष्ट्रीय आरोग्य कार्यक्रम · वर्ष:- 2026
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2.5 text-sm font-mono font-extrabold text-slate-900 tabular-nums">
                  <span>
                    Area: {selectedArea} | Point: {selectedRecordNo} | Sub-Point: {selectedSubPointId}
                  </span>
                  <span>
                    Completed: {stats.completedPoints} / Total: {stats.totalPoints}
                  </span>
                </div>
              </div>

              {/* Data Visualization Section at the top of the 'Checklist' tab */}
              {activeTab === 'checklist' && (
                <NqasAnalyticsSection
                  stats={stats}
                  selectedArea={selectedArea}
                  statusFilter={effectiveStatusFilter}
                  onSelectArea={(areaCode) => handleSelectAreaCascade(areaCode)}
                  onSelectStatus={(status) => setStatusFilter(status)}
                />
              )}

              {/* 3-LEVEL HIERARCHICAL CASCADE SELECTOR: Area (A-H) -> Point (ME Code) -> Sub-Point & RR */}
              <section
                aria-label="3-Step Area, Point, and Sub-Point & RR Selector"
                className="no-print bg-white border-2 border-blue-700 rounded-xl p-4 md:p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200 pb-3">
                  <div>
                    <h1 className="text-lg md:text-xl font-extrabold text-slate-950">
                      {activeTab === 'pending'
                        ? `राहिलेले मुद्दे ट्रॅकर (Pending NQAS 2026 Points: ${stats.pendingPoints} बाकी)`
                        : 'NQAS 2026 मुद्दे निवडक (Area → Point → Sub-Point & RR निवडा)'}
                    </h1>
                    <p className="text-sm md:text-base font-bold text-slate-700 mt-0.5">
                      १. प्रथम Area (A–H) निवडा → २. नंतर मुख्य Point (ME Code) निवडा → ३. नंतर सब-पॉईंट व RR निवडा
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 bg-blue-50 border-2 border-blue-300 rounded-md font-mono font-extrabold text-sm md:text-base text-blue-950">
                      {activeCoverRecord.recordNo} प्रगती: {activeRecordProgress.completed}/
                      {activeRecordProgress.total} पूर्ण
                    </span>
                  </div>
                </div>

                {/* STEP 1: AREA BUTTONS (Area A to Area H) */}
                <div className="space-y-2">
                  <div className="text-sm md:text-base font-extrabold text-slate-900">
                    १. विभाग निवडा (Step 1: Select Area A–H):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {stats.byArea.map((area) => {
                      const active = selectedArea === area.areaCode;
                      return (
                        <button
                          key={area.areaCode}
                          type="button"
                          onClick={() => handleSelectAreaCascade(area.areaCode)}
                          className={`p-2.5 rounded-lg border-2 text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-700 text-white border-blue-800 shadow-xs'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-950'
                          }`}
                        >
                          <div className="flex items-center justify-between text-base font-extrabold">
                            <span>Area {area.areaCode}</span>
                            <span className="font-mono text-sm tabular-nums">
                              {area.completed}/{area.total}
                            </span>
                          </div>
                          <div
                            className={`text-xs font-extrabold truncate mt-0.5 ${
                              active ? 'text-blue-100' : 'text-slate-700'
                            }`}
                          >
                            {area.marathiTitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3 CASCADE DROPDOWNS: 1. Area Dropdown | 2. Point Dropdown | 3. Sub-Point & RR Dropdown */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-1">
                  {/* Dropdown 1: Area (A-H) */}
                  <div className="bg-slate-50 border-2 border-slate-300 rounded-lg p-3 space-y-1.5">
                    <label
                      htmlFor="cascade-area-select"
                      className="block text-sm md:text-base font-extrabold text-blue-950"
                    >
                      १. Area विभाग (Area A–H)
                    </label>
                    <select
                      id="cascade-area-select"
                      value={selectedArea}
                      onChange={(e) => handleSelectAreaCascade(e.target.value)}
                      className="w-full px-3 py-2.5 text-base font-extrabold text-slate-950 bg-white border-2 border-slate-400 rounded-md focus:outline-none focus:border-blue-700"
                    >
                      {stats.byArea.map((a) => (
                        <option key={a.areaCode} value={a.areaCode}>
                          Area {a.areaCode} — {a.marathiTitle} ({a.completed}/{a.total} पूर्ण)
                        </option>
                      ))}
                      <option value="ALL">
                        सर्व विभाग (All Areas A–H · {stats.completedPoints}/{stats.totalPoints})
                      </option>
                    </select>
                  </div>

                  {/* Dropdown 2: Point / ME Record */}
                  <div className="bg-slate-50 border-2 border-slate-300 rounded-lg p-3 space-y-1.5">
                    <label
                      htmlFor="cascade-point-select"
                      className="block text-sm md:text-base font-extrabold text-blue-950"
                    >
                      २. मुख्य Point निवडा (ME Record Code)
                    </label>
                    <select
                      id="cascade-point-select"
                      value={selectedRecordNo}
                      onChange={(e) => handleSelectRecordCascade(e.target.value)}
                      className="w-full px-3 py-2.5 text-base font-extrabold text-slate-950 bg-white border-2 border-slate-400 rounded-md focus:outline-none focus:border-blue-700"
                    >
                      {areaRecords.map((rec) => {
                        const p = getRecordProgress(rec, filesByPoint, pointNotes);
                        return (
                          <option key={rec.recordNo} value={rec.recordNo}>
                            {rec.recordNo} — {rec.marathiMeasurableElement} ({p.completed}/{p.total}{' '}
                            पूर्ण)
                          </option>
                        );
                      })}
                      <option value="ALL">
                        या विभागातील सर्व Points ({areaRecords.length} Records)
                      </option>
                    </select>
                  </div>

                  {/* Dropdown 3: Sub-Point & RR Number */}
                  <div className="bg-blue-50/70 border-2 border-blue-400 rounded-lg p-3 space-y-1.5">
                    <label
                      htmlFor="cascade-subpoint-select"
                      className="block text-sm md:text-base font-extrabold text-blue-950"
                    >
                      ३. सब-पॉईंट व RR निवडा (Sub-Point &amp; RR)
                    </label>
                    <select
                      id="cascade-subpoint-select"
                      value={selectedSubPointId}
                      onChange={(e) => handleSelectSubPointCascade(e.target.value)}
                      className="w-full px-3 py-2.5 text-base font-extrabold text-slate-950 bg-white border-2 border-blue-600 rounded-md focus:outline-none focus:border-blue-800"
                    >
                      {subPointsForSelectedRecord.map((pt) => {
                        const done = isPointCompleted(pt.id, filesByPoint, pointNotes);
                        return (
                          <option key={pt.id} value={pt.id}>
                            सब-पॉईंट क्र. {pt.srNo} · {pt.rrNo} ({done ? '✓ पूर्ण' : '○ बाकी'}) —{' '}
                            {pt.description.slice(0, 48)}
                          </option>
                        );
                      })}
                      <option value="ALL">
                        या Point मधील सर्व सब-पॉईंट्स पहा ({subPointsForSelectedRecord.length} Sub-Points)
                      </option>
                    </select>
                  </div>
                </div>

                {/* QUICK SUB-POINT & RR BAR + PREV/NEXT BUTTONS */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-slate-200">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm md:text-base font-extrabold text-slate-800">
                      {activeCoverRecord.recordNo} सब-पॉईंट्स (RR):
                    </span>
                    {activeCoverRecord.points.map((pt) => {
                      const isCurrent = selectedSubPointId === pt.id;
                      const isDone = isPointCompleted(pt.id, filesByPoint, pointNotes);
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => handleSelectSubPointCascade(pt.id)}
                          className={`px-3 py-1.5 rounded-md font-mono text-sm md:text-base font-extrabold border-2 transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-blue-700 text-white border-blue-800'
                              : isDone
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-400 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          Sr.{pt.srNo} · {pt.rrNo} {isDone ? '✓' : ''}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSubPointCascade(
                          selectedSubPointId === 'ALL'
                            ? activeCoverRecord.points[0]?.id || 'ALL'
                            : 'ALL'
                        )
                      }
                      className={`px-3 py-1.5 rounded-md text-sm md:text-base font-extrabold border-2 transition-colors cursor-pointer ${
                        selectedSubPointId === 'ALL'
                          ? 'bg-slate-900 text-white border-slate-950'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      सर्व {activeCoverRecord.points.length} सब-पॉईंट्स
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStepSubPoint(-1)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-sm md:text-base font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                      <span>मागील सब-पॉईंट (Prev RR)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepSubPoint(1)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-sm md:text-base font-extrabold text-white bg-blue-700 hover:bg-blue-800 border-2 border-blue-800 rounded-md cursor-pointer"
                    >
                      <span>पुढील सब-पॉईंट (Next RR)</span>
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Search, Status Segmented Bar & Mobile/PC Interface Mode Switcher */}
              <div className="no-print bg-white border-2 border-slate-200 rounded-lg p-3.5 md:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    aria-label="Search NQAS reference points by RR number, ME record, or keyword"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="कोणताही मुद्दा शोधा (उदा. RR-001, ME A4.1, हिवताप, क्षयरोग, कुष्ठरोग, लसीकरण)..."
                    className="w-full pl-10 pr-3 py-2.5 text-sm md:text-base font-bold text-slate-950 bg-slate-50 border-2 border-slate-300 rounded-md focus:outline-none focus:bg-white focus:border-blue-700"
                  />
                </div>

                <div
                  className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto"
                  role="group"
                  aria-label="Filter points by completion status"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('checklist');
                      setStatusFilter('all');
                    }}
                    className={`px-3 py-2 text-sm font-extrabold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'all'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    सर्व ({stats.totalPoints})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('pending');
                      setStatusFilter('pending');
                    }}
                    className={`px-3 py-2 text-sm font-extrabold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'pending'
                        ? 'bg-white text-amber-950 shadow-xs'
                        : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    राहिलेले ({stats.pendingPoints})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('checklist');
                      setStatusFilter('completed');
                    }}
                    className={`px-3 py-2 text-sm font-extrabold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'completed'
                        ? 'bg-white text-emerald-900 shadow-xs'
                        : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    पूर्ण ({stats.completedPoints})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                    role="group"
                    aria-label="Switch between Mobile Cards and PC Table view"
                  >
                    <button
                      type="button"
                      onClick={() => setDeviceViewMode('pc-table')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-extrabold rounded transition-colors cursor-pointer ${
                        deviceViewMode === 'pc-table'
                          ? 'bg-white text-blue-800 shadow-xs'
                          : 'text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      <LayoutList className="w-4 h-4" />
                      <span>PC Table</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeviceViewMode('mobile-cards')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-extrabold rounded transition-colors cursor-pointer ${
                        deviceViewMode === 'mobile-cards'
                          ? 'bg-white text-blue-800 shadow-xs'
                          : 'text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                      <span>Cards</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCombinedForRecord(activeCoverRecord)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-extrabold text-blue-900 bg-blue-50 hover:bg-blue-100 border-2 border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>
                      {activeCoverRecord.recordNo} एकत्रित PDF ({activeCoverRecord.points.length} pts)
                    </span>
                  </button>
                </div>
              </div>

              {/* Points Data Grid (PC Table + Mobile Cards) */}
              {isLoadingDb ? (
                <div className="bg-white border-2 border-slate-200 rounded-lg p-8 text-center text-lg font-extrabold text-slate-700">
                  Loading 2026 NQAS Misal Cover checklist and evidence repository...
                </div>
              ) : filteredPoints.length === 0 ? (
                <div className="bg-white border-2 border-slate-200 rounded-lg p-10 text-center space-y-3">
                  <p className="text-lg font-extrabold text-slate-950">
                    निवडलेल्या फिल्टरनुसार हा सब-पॉईंट या यादीत नाही (No matching point for current status filter).
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setActiveTab('checklist');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2.5 text-base font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                    >
                      हा सब-पॉईंट दाखवा (Show Current Sub-Point)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSubPointId('ALL')}
                      className="px-4 py-2.5 text-base font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer"
                    >
                      या Point मधील सर्व सब-पॉईंट्स दाखवा
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* 1. MOBILE CARDS INTERFACE */}
                  <div className={`${cardsContainerClass} space-y-4`}>
                    {filteredPoints.map((pt) => {
                      const ptFiles = filesByPoint[pt.id] || [];
                      const ptNote = pointNotes[pt.id] || '';
                      const completed = isPointCompleted(pt.id, filesByPoint, pointNotes);
                      const parentRecord =
                        records.find((r) => r.recordNo === pt.recordNo) || records[0];

                      return (
                        <div
                          key={pt.id}
                          className="bg-white border-2 border-slate-300 rounded-xl p-4 space-y-4 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-slate-200">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRecordNo(pt.recordNo);
                                  setActiveTab('misal-cover');
                                }}
                                className="font-mono font-extrabold text-base text-blue-900 bg-blue-50 px-3 py-1 rounded-md border-2 border-blue-300 cursor-pointer"
                              >
                                {pt.recordNo}
                              </button>
                              <span className="font-mono font-extrabold text-base md:text-lg text-slate-950 bg-slate-100 px-3 py-1 rounded-md border-2 border-slate-300 tabular-nums">
                                सब-पॉईंट क्र. {pt.srNo} · {pt.rrNo}
                              </span>
                            </div>

                            {completed ? (
                              <span className="inline-flex items-center gap-1.5 text-base font-extrabold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-md border-2 border-emerald-300">
                                <CheckCircle2 className="w-5 h-5 shrink-0" />
                                <span>पूर्ण ({ptFiles.length})</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-base font-extrabold text-amber-900 bg-amber-50 px-3 py-1 rounded-md border-2 border-amber-300">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <span>राहिलेला</span>
                              </span>
                            )}
                          </div>

                          <div className="space-y-3">
                            <div className="text-lg md:text-xl font-extrabold text-slate-950 leading-snug">
                              {pt.description}
                            </div>
                            <div className="text-base md:text-lg font-extrabold text-blue-900 leading-snug">
                              मराठी तपासणी मुद्दा (Checkpoint): {pt.marathiCheckpoint}
                            </div>
                            <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-3.5 space-y-2 text-base">
                              <div className="font-extrabold text-slate-950 flex flex-wrap items-center justify-between gap-2">
                                <span>काय माहिती / कोणता पुरावा घ्यायचा (Means of Verification):</span>
                                <span className="font-mono text-sm font-extrabold px-2.5 py-1 bg-white border-2 border-blue-400 rounded text-blue-950">
                                  {pt.assessmentMethod}
                                </span>
                              </div>
                              <div className="text-slate-950 font-bold text-base md:text-lg leading-relaxed">
                                {pt.marathiMeansOfVerification}
                              </div>
                              {pt.meansOfVerification && (
                                <div className="text-sm font-bold text-slate-700">
                                  <span>Toolkit MOV:</span> {pt.meansOfVerification}
                                </div>
                              )}
                              <div className="text-sm font-extrabold text-blue-900">
                                तपासणी पद्धत: {pt.marathiAssessmentMethod}
                              </div>
                            </div>

                            {/* Direct Data Entry / Note Field per Sub-Point */}
                            <div className="bg-slate-50 border-2 border-slate-300 rounded-lg p-3 space-y-2">
                              <label
                                htmlFor={`mob-note-${pt.id}`}
                                className="block text-sm md:text-base font-extrabold text-slate-950"
                              >
                                या मुद्द्याची माहिती / डेटा एन्ट्री / रजिस्टर संदर्भ (Data Entry):
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  id={`mob-note-${pt.id}`}
                                  type="text"
                                  value={ptNote}
                                  onChange={(e) => handleUpdatePointNote(pt, e.target.value)}
                                  placeholder="येथे माहिती, रजिस्टर क्र., दिनांक किंवा शेरा टाईप करा..."
                                  className="flex-1 px-3 py-2 text-base font-bold text-slate-950 bg-white border-2 border-slate-400 rounded-md focus:outline-none focus:border-blue-700"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSavePointNoteExplicit(pt)}
                                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm md:text-base font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer shrink-0"
                                >
                                  <Save className="w-4 h-4" />
                                  <span>माहिती सेव्ह करा</span>
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
                              <span>{pt.marathiMeasurableElement}</span>
                              <span>·</span>
                              <span className="font-mono">01/04/2026</span>
                              <span>·</span>
                              <button
                                type="button"
                                onClick={() => openCombinedForRecord(parentRecord)}
                                className="text-blue-800 font-extrabold hover:underline cursor-pointer"
                              >
                                {pt.recordNo} Misal PDF
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <label
                              htmlFor={`mob-upload-${pt.id}`}
                              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm md:text-base font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                            >
                              <Upload className="w-4 h-4" />
                              <span>PDF / Photo अपलोड करा</span>
                              <input
                                id={`mob-upload-${pt.id}`}
                                type="file"
                                accept="application/pdf,image/jpeg,image/png"
                                multiple
                                className="sr-only"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files.length > 0) {
                                    handleUploadFilesForPoint(pt, e.target.files);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>

                            <label
                              htmlFor={`mob-camera-${pt.id}`}
                              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm md:text-base font-extrabold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-400 rounded-md cursor-pointer"
                            >
                              <Camera className="w-4 h-4" />
                              <span>कॅमेरा फोटो</span>
                              <input
                                id={`mob-camera-${pt.id}`}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="sr-only"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files.length > 0) {
                                    handleUploadFilesForPoint(pt, e.target.files);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => handleQuickSampleForPoint(pt, 'pdf')}
                              className="px-3.5 py-2.5 text-sm md:text-base font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer"
                            >
                              + Sample PDF
                            </button>

                            {ptFiles.length > 0 && (
                              <button
                                type="button"
                                onClick={() => openCombinedForPoint(pt)}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm md:text-base font-extrabold text-blue-900 bg-blue-50 hover:bg-blue-100 border-2 border-blue-300 rounded-md cursor-pointer"
                              >
                                <Layers className="w-4 h-4" />
                                <span>एकत्रित PDF ({ptFiles.length})</span>
                              </button>
                            )}
                          </div>

                          {ptFiles.length > 0 && (
                            <div className="space-y-2 pt-2">
                              {ptFiles.map((file) => (
                                <div
                                  key={file.id}
                                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-md text-sm md:text-base font-extrabold"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewTarget({ file, point: pt })
                                    }
                                    className="flex items-center gap-2 text-left font-extrabold text-slate-950 hover:text-blue-800 truncate cursor-pointer"
                                  >
                                    {file.mimeType === 'application/pdf' ? (
                                      <FileText className="w-5 h-5 text-red-600 shrink-0" />
                                    ) : (
                                      <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0" />
                                    )}
                                    <span className="truncate max-w-[180px] sm:max-w-[280px]">
                                      {file.name}
                                    </span>
                                  </button>

                                  <div className="flex items-center gap-2.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewTarget({ file, point: pt })
                                      }
                                      aria-label={`Preview ${file.name}`}
                                      className="p-1.5 text-slate-700 hover:text-blue-800 cursor-pointer"
                                    >
                                      <Eye className="w-5 h-5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void downloadEvidenceFile(file)}
                                      aria-label={`Download ${file.name}`}
                                      className="p-1.5 text-slate-700 hover:text-slate-950 cursor-pointer"
                                    >
                                      <Download className="w-5 h-5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteFile(file.id, pt.id)
                                      }
                                      aria-label={`Delete ${file.name}`}
                                      className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-5 h-5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* 2. PC DATA TABLE INTERFACE (Large Bold Typography) */}
                  <div
                    className={`${tableContainerClass} print-document-card bg-white border-2 border-slate-300 rounded-xl overflow-hidden shadow-xs`}
                  >
                    <div className="no-print px-4 py-3.5 bg-slate-100 border-b-2 border-slate-300 flex flex-wrap items-center justify-between gap-2 text-sm md:text-base font-extrabold text-slate-900">
                      <div>
                        निवडलेला विभाग:{' '}
                        <span className="font-mono text-blue-900">Area {selectedArea}</span> · मुख्य
                        Point: <span className="font-mono text-blue-900">{selectedRecordNo}</span> ·
                        दाखवलेले सब-पॉईंट्स:{' '}
                        <span className="font-mono text-blue-900">{filteredPoints.length}</span>
                      </div>
                      <div className="font-mono tabular-nums">
                        कार्यालय:- प्राथमिक आरोग्य केंद्र भादा · वर्ष:- 2026
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b-2 border-slate-300 bg-slate-50 text-sm md:text-base font-extrabold text-slate-950">
                            <th className="py-3.5 px-4 w-36">Point नं. (ME Code)</th>
                            <th className="py-3.5 px-3 w-36">सब-पॉईंट व RR</th>
                            <th className="py-3.5 px-4">
                              तपासणी मुद्दा, माहिती व डेटा एन्ट्री (Checkpoint &amp; MOV)
                            </th>
                            <th className="py-3.5 px-4 w-48">स्थिती (Status)</th>
                            <th className="no-print py-3.5 px-4 w-[430px]">
                              PDF / Photo अपलोड &amp; एकत्रित PDF
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-slate-200 text-base">
                          {filteredPoints.map((pt) => {
                            const ptFiles = filesByPoint[pt.id] || [];
                            const ptNote = pointNotes[pt.id] || '';
                            const completed = isPointCompleted(pt.id, filesByPoint, pointNotes);
                            const parentRecord =
                              records.find((r) => r.recordNo === pt.recordNo) || records[0];

                            return (
                              <tr
                                key={pt.id}
                                className="hover:bg-slate-50/80 transition-colors align-top"
                              >
                                {/* Record No & Page */}
                                <td className="py-4 px-4 font-mono tabular-nums">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRecordNo(pt.recordNo);
                                      setActiveTab('misal-cover');
                                    }}
                                    className="text-base md:text-lg font-extrabold text-blue-800 hover:underline text-left cursor-pointer"
                                    title="Open 2026 Misal Cover Sheet for this record"
                                  >
                                    {pt.recordNo}
                                  </button>
                                  <div className="text-sm font-extrabold text-slate-700 mt-1">
                                    Area {pt.areaCode} · Pg {pt.pageNo}
                                  </div>
                                </td>

                                {/* Sub-point Sr No, RR Code & Assessment Method */}
                                <td className="py-4 px-3 font-mono font-extrabold text-slate-950 tabular-nums">
                                  <div className="text-base md:text-lg text-blue-950">
                                    सब-पॉईंट क्र. {pt.srNo}
                                  </div>
                                  <div className="text-base md:text-lg text-slate-950 mt-0.5">
                                    {pt.rrNo}
                                  </div>
                                  <div
                                    className="mt-1.5 inline-block px-2 py-0.5 text-sm font-mono font-extrabold bg-blue-50 text-blue-950 border-2 border-blue-300 rounded"
                                    title={pt.marathiAssessmentMethod}
                                  >
                                    {pt.assessmentMethod}
                                  </div>
                                </td>

                                {/* Point Description, Marathi Checkpoint, Means of Verification & Data Entry */}
                                <td className="py-4 px-4 space-y-3">
                                  <div className="font-extrabold text-slate-950 text-lg md:text-xl leading-snug">
                                    {pt.description}
                                  </div>
                                  <div className="font-extrabold text-blue-900 text-base md:text-lg leading-snug">
                                    मराठी तपासणी मुद्दा (Checkpoint): {pt.marathiCheckpoint}
                                  </div>
                                  <div className="bg-blue-50/90 border-2 border-blue-300 rounded-lg p-3.5 space-y-1.5">
                                    <div className="font-extrabold text-slate-950 text-base">
                                      काय माहिती / कोणता पुरावा घ्यायचा (Means of Verification — पडताळणीचे साधन):
                                    </div>
                                    <div className="text-slate-950 font-extrabold text-base md:text-lg leading-relaxed">
                                      {pt.marathiMeansOfVerification}
                                    </div>
                                    {pt.meansOfVerification && (
                                      <div className="text-sm font-bold text-slate-700">
                                        <span>Toolkit MOV:</span> {pt.meansOfVerification}
                                      </div>
                                    )}
                                    <div className="text-sm font-extrabold text-blue-900">
                                      तपासणी पद्धत: {pt.marathiAssessmentMethod}
                                    </div>
                                  </div>

                                  {/* Data Entry / Note Input for this Sub-Point & RR */}
                                  <div className="no-print bg-slate-50 border-2 border-slate-300 rounded-lg p-3 space-y-2">
                                    <label
                                      htmlFor={`pc-note-${pt.id}`}
                                      className="block text-sm md:text-base font-extrabold text-slate-950"
                                    >
                                      या मुद्द्याची माहिती / डेटा एन्ट्री / रजिस्टर संदर्भ (Data Entry):
                                    </label>
                                    <div className="flex items-center gap-2">
                                      <input
                                        id={`pc-note-${pt.id}`}
                                        type="text"
                                        value={ptNote}
                                        onChange={(e) => handleUpdatePointNote(pt, e.target.value)}
                                        placeholder="येथे माहिती, रजिस्टर क्र., दिनांक किंवा शेरा लिहा..."
                                        className="flex-1 px-3 py-2 text-base font-bold text-slate-950 bg-white border-2 border-slate-400 rounded-md focus:outline-none focus:border-blue-700"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSavePointNoteExplicit(pt)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm md:text-base font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer shrink-0"
                                      >
                                        <Save className="w-4 h-4" />
                                        <span>सेव्ह करा</span>
                                      </button>
                                    </div>
                                  </div>

                                  {ptNote && (
                                    <div className="print-only text-base font-extrabold text-slate-950">
                                      नोंद / शेरा: {ptNote}
                                    </div>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-slate-700 pt-0.5">
                                    <span>{pt.marathiMeasurableElement}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">01/04/2026</span>
                                    <span aria-hidden="true" className="no-print">
                                      ·
                                    </span>
                                    <button
                                      type="button"
                                      data-print-hide="true"
                                      onClick={() => openCombinedForRecord(parentRecord)}
                                      className="no-print text-blue-800 hover:underline font-extrabold cursor-pointer"
                                    >
                                      View {pt.recordNo} Misal PDF
                                    </button>
                                  </div>
                                </td>

                                {/* Status */}
                                <td className="py-4 px-4">
                                  {completed ? (
                                    <div className="space-y-1.5">
                                      <div className="inline-flex items-center gap-1.5 text-base md:text-lg font-extrabold text-emerald-800">
                                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                                        <span>पूर्ण (Completed)</span>
                                      </div>
                                      <div className="text-sm text-slate-700 font-mono font-extrabold tabular-nums">
                                        {ptFiles.length} फाईल जोडल्या
                                      </div>
                                      {ptNote && (
                                        <div className="text-sm font-extrabold text-emerald-900 bg-emerald-50 border border-emerald-300 rounded px-2 py-1">
                                          ✓ माहिती भरली: {ptNote}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="space-y-1.5">
                                      <div className="inline-flex items-center gap-1.5 text-base md:text-lg font-extrabold text-amber-900">
                                        <AlertCircle className="w-5 h-5 shrink-0" />
                                        <span>राहिलेला मुद्दा</span>
                                      </div>
                                      <div className="no-print text-sm font-bold text-slate-700">
                                        माहिती भरा किंवा PDF/Photo अपलोड करा
                                      </div>
                                    </div>
                                  )}
                                </td>

                                {/* Upload PDF/Photo + Camera + Sample + Merged PDF & Uploaded Files List */}
                                <td className="no-print py-4 px-4 space-y-3">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <label
                                      htmlFor={`file-upload-${pt.id}`}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm md:text-base font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      <Upload className="w-4 h-4" />
                                      <span>Upload PDF / Photo</span>
                                      <input
                                        id={`file-upload-${pt.id}`}
                                        type="file"
                                        accept="application/pdf,image/jpeg,image/png"
                                        multiple
                                        className="sr-only"
                                        onChange={(e) => {
                                          if (e.target.files && e.target.files.length > 0) {
                                            handleUploadFilesForPoint(pt, e.target.files);
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                    </label>

                                    <label
                                      htmlFor={`cam-upload-${pt.id}`}
                                      className="inline-flex items-center gap-1.5 px-3 py-2 text-sm md:text-base font-extrabold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-400 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                      title="Capture photo directly from camera"
                                    >
                                      <Camera className="w-4 h-4" />
                                      <span>कॅमेरा</span>
                                      <input
                                        id={`cam-upload-${pt.id}`}
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        className="sr-only"
                                        onChange={(e) => {
                                          if (e.target.files && e.target.files.length > 0) {
                                            handleUploadFilesForPoint(pt, e.target.files);
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                    </label>

                                    <button
                                      type="button"
                                      onClick={() => handleQuickSampleForPoint(pt, 'pdf')}
                                      className="px-3 py-2 text-sm font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      + Sample PDF
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleQuickSampleForPoint(pt, 'photo')}
                                      className="px-3 py-2 text-sm font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      + Sample Photo
                                    </button>

                                    {ptFiles.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => openCombinedForPoint(pt)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm md:text-base font-extrabold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        <Layers className="w-4 h-4" />
                                        <span>एकत्रित PDF ({ptFiles.length})</span>
                                      </button>
                                    )}
                                  </div>

                                  {/* Attached Files List */}
                                  {ptFiles.length > 0 && (
                                    <div className="space-y-2 pt-1">
                                      {ptFiles.map((file) => (
                                        <div
                                          key={file.id}
                                          className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-2 border-slate-300 rounded-md text-sm md:text-base font-extrabold"
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setPreviewTarget({ file, point: pt })
                                            }
                                            className="flex items-center gap-2 text-left font-extrabold text-slate-950 hover:text-blue-800 truncate cursor-pointer"
                                            title="Click to preview file"
                                          >
                                            {file.mimeType === 'application/pdf' ? (
                                              <FileText className="w-4 h-4 text-red-600 shrink-0" />
                                            ) : (
                                              <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                                            )}
                                            <span className="truncate max-w-[200px]">
                                              {file.name}
                                            </span>
                                          </button>

                                          <div className="flex items-center gap-2.5 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPreviewTarget({ file, point: pt })
                                              }
                                              aria-label={`Preview ${file.name}`}
                                              className="text-slate-700 hover:text-blue-800 cursor-pointer"
                                              title="Preview"
                                            >
                                              <Eye className="w-4 h-4" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => void downloadEvidenceFile(file)}
                                              aria-label={`Download ${file.name}`}
                                              className="text-slate-700 hover:text-slate-950 cursor-pointer"
                                              title="Download"
                                            >
                                              <Download className="w-4 h-4" />
                                            </button>
                                            {deletingFileId === file.id ? (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleDeleteFile(file.id, pt.id)
                                                }
                                                className="text-xs font-extrabold text-red-700 hover:underline cursor-pointer"
                                              >
                                                Confirm?
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => setDeletingFileId(file.id)}
                                                aria-label={`Delete ${file.name}`}
                                                className="text-slate-500 hover:text-red-600 cursor-pointer"
                                                title="Delete"
                                              >
                                                <Trash2 className="w-4 h-4" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: OFFICIAL 2026 MISAL COVER SHEET */}
          {activeTab === 'misal-cover' && (
            <div className="space-y-4">
              <div className="no-print bg-white border-2 border-slate-300 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="misal-record-picker"
                    className="text-base font-extrabold text-slate-900"
                  >
                    मिसल कव्हर रेकॉर्ड निवडा (Select Point / Record):
                  </label>
                  <select
                    id="misal-record-picker"
                    value={activeCoverRecord.recordNo}
                    onChange={(e) => handleSelectRecordCascade(e.target.value)}
                    className="px-3.5 py-2.5 text-base font-mono font-extrabold text-slate-950 bg-slate-50 border-2 border-slate-400 rounded-md focus:outline-none focus:border-blue-700 max-w-full"
                  >
                    {records.map((r) => {
                      const p = getRecordProgress(r, filesByPoint, pointNotes);
                      return (
                        <option key={r.recordNo} value={r.recordNo}>
                          {r.recordNo} — {r.subject} ({p.completed}/{p.total} पूर्ण · Page{' '}
                          {r.pageNumbers.join(',')})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex items-center gap-2 text-base font-extrabold text-slate-800">
                  <span>कार्यालय:- प्राथमिक आरोग्य केंद्र भादा</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-extrabold text-blue-800">वर्ष:- 2026</span>
                </div>
              </div>

              <MisalCoverSheet2026
                record={activeCoverRecord}
                filesByPoint={filesByPoint}
                onUpdateRecordMeta={handleUpdateRecordMeta}
                onUploadFilesForPoint={handleUploadFilesForPoint}
                onQuickSampleForPoint={handleQuickSampleForPoint}
                onOpenCombinedPdf={openCombinedForRecord}
                onPreviewSingleFile={(file, point) =>
                  setPreviewTarget({ file, point })
                }
              />
            </div>
          )}

          {/* TAB 4: ORIGINAL ATTACHED PDF REFERENCES */}
          {activeTab === 'original-pdf' && (
            <div className="space-y-6">
              <div className="bg-white border-2 border-slate-300 rounded-lg p-4 md:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-slate-200">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-950 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-blue-700" />
                      <span>
                        NQAS PHC Toolkit — Checklist for National Health Program (चेक पॉईंट व Means of Verification PDF)
                      </span>
                    </h2>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">
                      All 54 ME codes (ME A4.1 to ME H3.1) and 279 checkpoints with Assessment Method &amp; Means of Verification from this PDF are translated into Marathi
                    </p>
                  </div>
                  <a
                    href="./assets/aistudio/PHC_Toolkit_19March20_-_NHP_513bf73f.pdf"
                    download="PHC_Toolkit_19March20_NHP.pdf"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PHC Toolkit PDF</span>
                  </a>
                </div>
                <div className="h-[65vh] w-full bg-slate-100 border-2 border-slate-300 rounded overflow-hidden">
                  <iframe
                    src="./assets/aistudio/PHC_Toolkit_19March20_-_NHP_513bf73f.pdf"
                    title="NQAS PHC Toolkit National Health Program PDF"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>

              <div className="bg-white border-2 border-slate-300 rounded-lg p-4 md:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-slate-200">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-950 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-blue-700" />
                      <span>Original Attached Misal Cover PDF (मूळ ६० पानी मिसल कव्हर फाईल)</span>
                    </h2>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">
                      All 54 records (ME A4.1 to ME H3.1) and 279 points from this attached PDF have been digitized for Year 2026
                    </p>
                  </div>
                  <a
                    href={
                      typeof window !== 'undefined' &&
                      (window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__
                        ? './public/assets/aistudio/Misal_Cover_a3865822.pdf'
                        : './assets/aistudio/Misal_Cover_a3865822.pdf'
                    }
                    download="Misal_Cover_PHC_Bhada_Reference.pdf"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Misal Cover PDF</span>
                  </a>
                </div>
                <div className="h-[65vh] w-full bg-slate-100 border-2 border-slate-300 rounded overflow-hidden">
                  <iframe
                    src={
                      typeof window !== 'undefined' &&
                      (window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__
                        ? './public/assets/aistudio/Misal_Cover_a3865822.pdf'
                        : './assets/aistudio/Misal_Cover_a3865822.pdf'
                    }
                    title="Original Attached Misal Cover 60-Page PDF"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t-2 border-slate-300 grid grid-cols-4 text-xs font-extrabold text-slate-700"
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab('checklist');
            setStatusFilter('all');
          }}
          className={`flex flex-col items-center justify-center py-2.5 gap-0.5 cursor-pointer ${
            activeTab === 'checklist' ? 'text-blue-800 font-extrabold' : ''
          }`}
        >
          <LayoutList className="w-5 h-5" />
          <span>सर्व ({stats.totalPoints})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('pending');
            setStatusFilter('pending');
          }}
          className={`flex flex-col items-center justify-center py-2.5 gap-0.5 cursor-pointer ${
            activeTab === 'pending' ? 'text-amber-900 font-extrabold' : ''
          }`}
        >
          <AlertCircle className="w-5 h-5" />
          <span>राहिलेले ({stats.pendingPoints})</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMobileRecordsDrawerOpen(true)}
          className="flex flex-col items-center justify-center py-2.5 gap-0.5 text-slate-800 cursor-pointer"
        >
          <Filter className="w-5 h-5" />
          <span>रेकॉर्ड्स (54)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('misal-cover')}
          className={`flex flex-col items-center justify-center py-2.5 gap-0.5 cursor-pointer ${
            activeTab === 'misal-cover' ? 'text-blue-800 font-extrabold' : ''
          }`}
        >
          <FileText className="w-5 h-5" />
          <span>मिसल २०२६</span>
        </button>
      </nav>

      {/* Combined PDF Preview Modal */}
      {combinedModalTarget && (
        <CombinedPdfModal
          record={combinedModalTarget.record}
          onlyPointId={combinedModalTarget.onlyPointId}
          filesByPoint={filesByPoint}
          onClose={() => setCombinedModalTarget(null)}
        />
      )}

      {/* Single Uploaded File Preview Modal */}
      {previewTarget && (
        <FilePreviewModal
          file={previewTarget.file}
          point={previewTarget.point}
          onClose={() => setPreviewTarget(null)}
          onDeleteFile={handleDeleteFile}
          onOpenCombinedForPoint={openCombinedForPoint}
        />
      )}
    </div>
  );
}
