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
  HardDrive,
  LayoutList,
  LayoutGrid,
  Filter,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  EvidenceFile,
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
  CloudSyncConfig,
  clearAllEvidenceFilesFromDb,
  deleteEvidenceFileFromDb,
  ensureInitialSeedFiles,
  loadCloudConfig,
  loadSavedRecordsMeta,
  saveEvidenceFileToDb,
  saveRecordsMeta,
} from './utils/storageService';
import {
  hasLiveGoogleDriveConnection,
  shareOrSaveFileToDrive,
  uploadToGoogleDriveDirect,
} from './utils/directDriveService';
import { createSampleEvidencePdf, createSampleEvidencePhoto } from './utils/pdfMerger';
import { MisalCoverSheet2026 } from './components/MisalCoverSheet2026';
import { CombinedPdfModal } from './components/CombinedPdfModal';
import { CloudGitHubModal } from './components/CloudGitHubModal';
import { FilePreviewModal } from './components/FilePreviewModal';

type ActiveTab = 'checklist' | 'pending' | 'misal-cover' | 'original-pdf';
type DeviceViewMode = 'auto' | 'pc-table' | 'mobile-cards';

export default function App() {
  const [records, setRecords] = useState<NqasMisalRecord[]>(() => loadSavedRecordsMeta());
  const [filesByPoint, setFilesByPoint] = useState<Record<string, EvidenceFile[]>>({});
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() => loadCloudConfig());
  const [isLoadingDb, setIsLoadingDb] = useState(true);

  // Navigation & filter state
  const [activeTab, setActiveTab] = useState<ActiveTab>('checklist');
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [selectedRecordNo, setSelectedRecordNo] = useState<string>('ALL');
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
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    ensureInitialSeedFiles()
      .then((grouped) => {
        if (mounted) {
          setFilesByPoint(grouped);
          setIsLoadingDb(false);
        }
      })
      .catch(() => {
        if (mounted) setIsLoadingDb(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const stats = useMemo(
    () => computeNqasStats(records, filesByPoint),
    [records, filesByPoint]
  );

  const allPoints = useMemo(() => records.flatMap((r) => r.points), [records]);

  const effectiveStatusFilter: PointStatusFilter =
    activeTab === 'pending' ? 'pending' : statusFilter;

  const filteredPoints = useMemo(
    () =>
      filterNqasPoints({
        points: allPoints,
        areaCode: selectedArea,
        recordNo: selectedRecordNo,
        status: effectiveStatusFilter,
        searchQuery,
        filesByPoint,
      }),
    [
      allPoints,
      selectedArea,
      selectedRecordNo,
      effectiveStatusFilter,
      searchQuery,
      filesByPoint,
    ]
  );

  const visibleSidebarRecords = useMemo(() => {
    if (selectedArea === 'ALL') return records;
    return records.filter((r) => r.areaCode === selectedArea);
  }, [records, selectedArea]);

  const activeCoverRecord = useMemo(() => {
    if (selectedRecordNo !== 'ALL') {
      const found = records.find((r) => r.recordNo === selectedRecordNo);
      if (found) return found;
    }
    return records[0];
  }, [records, selectedRecordNo]);

  const isDriveConnected = useMemo(
    () =>
      hasLiveGoogleDriveConnection({
        googleAppsScriptUrl: cloudConfig.googleAppsScriptUrl,
        googleAccessToken: cloudConfig.googleAccessToken,
      }),
    [cloudConfig.googleAppsScriptUrl, cloudConfig.googleAccessToken]
  );

  const handleUpdateRecordMeta = (
    recordNo: string,
    updates: Partial<
      Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
    >
  ) => {
    setRecords((prev) => {
      const next = prev.map((r) => (r.recordNo === recordNo ? { ...r, ...updates } : r));
      saveRecordsMeta(next);
      return next;
    });
  };

  const handleUploadFilesForPoint = async (
    point: NqasReferencePoint,
    fileList: FileList
  ) => {
    const newFiles: EvidenceFile[] = [];
    let uploadedToDriveCount = 0;
    let lastDriveMessage = '';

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

      const evidence: EvidenceFile = {
        id: `ev_${point.id}_${Date.now()}_${i}`,
        pointId: point.id,
        name: f.name,
        mimeType,
        sizeBytes: f.size,
        dataUrl,
        uploadedAt: new Date().toISOString(),
        storageLocation: 'local-indexeddb',
      };

      // If user configured Direct Google Drive Apps Script URL or OAuth Access Token, auto-upload directly
      if (cloudConfig.autoUploadToDrive && isDriveConnected) {
        const driveRes = await uploadToGoogleDriveDirect({
          appsScriptUrl: cloudConfig.googleAppsScriptUrl,
          googleAccessToken: cloudConfig.googleAccessToken,
          googleDriveFolderUrl: cloudConfig.googleDriveFolderUrl,
          googleDriveFolderId: cloudConfig.googleDriveFolderId,
          targetDriveEmail: cloudConfig.targetDriveEmail,
          fileName: `NQAS2026_${point.recordNo.replace(/\s+/g, '_')}_${point.rrNo}_${f.name}`,
          mimeType,
          dataUrl,
          recordNo: point.recordNo,
          rrNo: point.rrNo,
        });
        lastDriveMessage = driveRes.message;
        if (driveRes.success) {
          evidence.storageLocation = 'cloud-drive';
          evidence.remoteUrl = driveRes.driveViewUrl;
          uploadedToDriveCount++;
        }
      }

      await saveEvidenceFileToDb(evidence);
      newFiles.push(evidence);
    }

    if (newFiles.length > 0) {
      setFilesByPoint((prev) => ({
        ...prev,
        [point.id]: [...(prev[point.id] || []), ...newFiles],
      }));
      if (uploadedToDriveCount > 0) {
        setBannerNotice(lastDriveMessage);
      } else {
        setBannerNotice(
          `Saved ${newFiles.length} file(s) in browser storage for ${point.recordNo} · ${point.rrNo}. To make uploaded files appear inside ${
            cloudConfig.targetDriveEmail || 'nhpbhada@gmail.com'
          }'s Google Drive, click "Drive (${
            cloudConfig.targetDriveEmail || 'nhpbhada@gmail.com'
          })" to connect the 30-second Drive Bridge!`
        );
      }
    }
  };

  const handleQuickSampleForPoint = async (
    point: NqasReferencePoint,
    type: 'pdf' | 'photo'
  ) => {
    const isPdf = type === 'pdf';
    const dataUrl = isPdf
      ? await createSampleEvidencePdf(point, '2026')
      : createSampleEvidencePhoto(point, '2026');
    const ext = isPdf ? 'pdf' : 'png';
    const safeRr = point.rrNo.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${safeRr}_Evidence_2026.${ext}`;
    const mimeType: EvidenceFile['mimeType'] = isPdf ? 'application/pdf' : 'image/png';

    const evidence: EvidenceFile = {
      id: `sample_${point.id}_${Date.now()}`,
      pointId: point.id,
      name: fileName,
      mimeType,
      sizeBytes: Math.round(dataUrl.length * 0.75),
      dataUrl,
      uploadedAt: new Date().toISOString(),
      storageLocation: 'local-indexeddb',
    };

    let driveMsg = '';
    if (cloudConfig.autoUploadToDrive && isDriveConnected) {
      const driveRes = await uploadToGoogleDriveDirect({
        appsScriptUrl: cloudConfig.googleAppsScriptUrl,
        googleAccessToken: cloudConfig.googleAccessToken,
        googleDriveFolderUrl: cloudConfig.googleDriveFolderUrl,
        googleDriveFolderId: cloudConfig.googleDriveFolderId,
        targetDriveEmail: cloudConfig.targetDriveEmail,
        fileName: `NQAS2026_${point.recordNo.replace(/\s+/g, '_')}_${point.rrNo}_${fileName}`,
        mimeType,
        dataUrl,
        recordNo: point.recordNo,
        rrNo: point.rrNo,
      });
      if (driveRes.success) {
        evidence.storageLocation = 'cloud-drive';
        evidence.remoteUrl = driveRes.driveViewUrl;
        driveMsg = driveRes.message;
      }
    }

    await saveEvidenceFileToDb(evidence);
    setFilesByPoint((prev) => ({
      ...prev,
      [point.id]: [...(prev[point.id] || []), evidence],
    }));
    setBannerNotice(
      driveMsg ||
        `Added 2026 ${isPdf ? 'PDF' : 'Photo'} evidence for ${point.recordNo} (${point.rrNo}). Click "Push to Drive" to upload into ${
          cloudConfig.targetDriveEmail || 'nhpbhada@gmail.com'
        }'s Google Drive.`
    );
  };

  const handleSaveSingleFileToDrive = async (
    file: EvidenceFile,
    point: NqasReferencePoint
  ) => {
    const res = await shareOrSaveFileToDrive({
      file,
      point,
      appsScriptUrl: cloudConfig.googleAppsScriptUrl,
      googleAccessToken: cloudConfig.googleAccessToken,
      googleDriveFolderUrl: cloudConfig.googleDriveFolderUrl,
      googleDriveFolderId: cloudConfig.googleDriveFolderId,
      targetDriveEmail: cloudConfig.targetDriveEmail,
      useNativeShareIfAvailable: true,
    });

    if (res.success) {
      const updatedFile: EvidenceFile = {
        ...file,
        storageLocation: 'cloud-drive',
        remoteUrl: res.driveViewUrl || cloudConfig.googleDriveFolderUrl,
      };
      await saveEvidenceFileToDb(updatedFile);
      setFilesByPoint((prev) => {
        const list = prev[point.id] || [];
        return {
          ...prev,
          [point.id]: list.map((item) => (item.id === file.id ? updatedFile : item)),
        };
      });
      setBannerNotice(res.message);
    } else {
      setBannerNotice(res.message);
      setIsCloudModalOpen(true);
    }
  };

  const handleSyncAllFilesToDrive = async (overrideConfig?: CloudSyncConfig) => {
    const activeCfg = overrideConfig || cloudConfig;
    const nextMap: Record<string, EvidenceFile[]> = {};
    let uploadedCount = 0;
    let failedCount = 0;
    let lastMessage = '';
    let folderUrl: string | undefined;

    for (const pt of allPoints) {
      const list = filesByPoint[pt.id] || [];
      if (list.length === 0) continue;
      const updatedList: EvidenceFile[] = [];
      for (const f of list) {
        const res = await uploadToGoogleDriveDirect({
          appsScriptUrl: activeCfg.googleAppsScriptUrl,
          googleAccessToken: activeCfg.googleAccessToken,
          googleDriveFolderUrl: activeCfg.googleDriveFolderUrl,
          googleDriveFolderId: activeCfg.googleDriveFolderId,
          targetDriveEmail: activeCfg.targetDriveEmail,
          fileName: `NQAS2026_${pt.recordNo.replace(/\s+/g, '_')}_${pt.rrNo}_${f.name}`,
          mimeType: f.mimeType,
          dataUrl: f.dataUrl,
          recordNo: pt.recordNo,
          rrNo: pt.rrNo,
        });
        lastMessage = res.message;
        if (res.driveFolderUrl) {
          folderUrl = res.driveFolderUrl;
        }
        if (res.success) {
          uploadedCount++;
          const updated: EvidenceFile = {
            ...f,
            storageLocation: 'cloud-drive',
            remoteUrl: res.driveViewUrl || activeCfg.googleDriveFolderUrl,
          };
          await saveEvidenceFileToDb(updated);
          updatedList.push(updated);
        } else {
          failedCount++;
          updatedList.push(f);
        }
      }
      nextMap[pt.id] = updatedList;
    }

    setFilesByPoint(nextMap);
    const summaryMsg =
      uploadedCount > 0
        ? `✓ Uploaded ${uploadedCount} NQAS 2026 file(s) directly to Google Drive (${
            activeCfg.targetDriveEmail || 'nhpbhada@gmail.com'
          }) → Folder "NQAS_2026_PHC_Bhada"!`
        : lastMessage || 'No files were uploaded.';
    setBannerNotice(summaryMsg);
    return {
      uploadedCount,
      failedCount,
      lastMessage: summaryMsg,
      folderUrl,
    };
  };

  const handleDeleteFile = async (fileId: string, pointId: string) => {
    await deleteEvidenceFileFromDb(fileId);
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
    setBannerNotice('Evidence file removed.');
  };

  const handleImportArchive = async (imported: Record<string, EvidenceFile[]>) => {
    await clearAllEvidenceFilesFromDb();
    for (const pointId of Object.keys(imported)) {
      for (const file of imported[pointId]) {
        await saveEvidenceFileToDb(file);
      }
    }
    setFilesByPoint(imported);
  };

  const handleResetAllEvidence = async () => {
    await clearAllEvidenceFilesFromDb();
    setFilesByPoint({});
  };

  const openCombinedForPoint = (point: NqasReferencePoint) => {
    const rec = records.find((r) => r.recordNo === point.recordNo) || records[0];
    setCombinedModalTarget({ record: rec, onlyPointId: point.id });
  };

  const openCombinedForRecord = (record: NqasMisalRecord, pointId?: string) => {
    setCombinedModalTarget({ record, onlyPointId: pointId });
  };

  // Visibility classes for PC Table vs Mobile Cards based on user toggle or responsive breakpoint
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-16 md:pb-0">
      {/* Top Bar Contract: Single row, 3 zones separated by gap-4 md:gap-8 */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 md:gap-8 px-3 md:px-6 py-3 bg-white border-b border-slate-200">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('checklist');
          }}
          className="text-xs sm:text-sm md:text-base font-bold tracking-tight text-slate-900 min-w-0 truncate sm:whitespace-nowrap sm:shrink-0"
        >
          NQAS 2026 · प्राथमिक आरोग्य केंद्र भादा
        </a>

        {/* Zone 2: 5 clean single-line text navigation links (Desktop/Tablet) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('checklist');
              setStatusFilter('all');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'checklist'
                ? 'text-blue-700 font-bold underline decoration-2 underline-offset-8'
                : 'hover:text-slate-900'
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
                ? 'text-blue-700 font-bold underline decoration-2 underline-offset-8'
                : 'hover:text-slate-900'
            }`}
          >
            राहिलेले मुद्दे ({stats.pendingPoints})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('misal-cover')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'misal-cover'
                ? 'text-blue-700 font-bold underline decoration-2 underline-offset-8'
                : 'hover:text-slate-900'
            }`}
          >
            मिसल कव्हर 2026
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('original-pdf')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'original-pdf'
                ? 'text-blue-700 font-bold underline decoration-2 underline-offset-8'
                : 'hover:text-slate-900'
            }`}
          >
            मूळ PDF फाईल
          </button>
          <button
            type="button"
            onClick={() => setIsCloudModalOpen(true)}
            className="py-1 text-emerald-800 hover:text-emerald-950 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Drive ({cloudConfig.targetDriveEmail || 'nhpbhada@gmail.com'})
          </button>
        </nav>

        {/* Zone 3: Primary actions (Print & Combined PDF) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print current view"
            className="inline-flex items-center gap-1.5 px-2.5 md:px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Print (प्रिंट)</span>
          </button>
          <button
            type="button"
            onClick={() => openCombinedForRecord(activeCoverRecord)}
            className="inline-flex items-center gap-1.5 px-3 md:px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span className="hidden sm:inline">Combined PDF (एकत्रित PDF)</span>
            <span className="sm:hidden">एकत्रित PDF</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Layout: Desktop Left Sidebar + Right Content Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Persistent Left Sidebar (Hidden on Mobile unless opened in Drawer so it doesn't push mobile content down) */}
        <aside className="no-print hidden lg:flex lg:w-72 shrink-0 bg-white border-r border-slate-200 flex-col">
          {/* Facility & 2026 Progress Summary Block */}
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>राष्ट्रीय आरोग्य कार्यक्रम</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-bold text-blue-800 tabular-nums">
                वर्ष 2026
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs font-semibold text-slate-700">
                  एकूण प्रगती (2026 Progress)
                </span>
                <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                  {stats.completedPoints} / {stats.totalPoints} ({stats.completionPercentage}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded overflow-hidden">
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
                className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-left cursor-pointer"
              >
                <div className="text-[11px] text-slate-500">एकूण मुद्दे</div>
                <div className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                  {stats.totalPoints}
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('checklist');
                  setStatusFilter('completed');
                }}
                className="p-2 bg-emerald-50/60 hover:bg-emerald-100/70 border border-emerald-200 rounded text-left cursor-pointer"
              >
                <div className="text-[11px] text-emerald-800">पूर्ण (Done)</div>
                <div className="text-sm font-mono font-bold text-emerald-800 tabular-nums">
                  {stats.completedPoints}
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pending');
                  setStatusFilter('pending');
                }}
                className="p-2 bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200 rounded text-left cursor-pointer"
              >
                <div className="text-[11px] text-amber-900">राहिलेले</div>
                <div className="text-sm font-mono font-bold text-amber-900 tabular-nums">
                  {stats.pendingPoints}
                </div>
              </button>
            </div>
          </div>

          {/* Area of Concern Selector (A to H) */}
          <div className="p-4 border-b border-slate-200">
            <label
              htmlFor="sidebar-area-select"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Area of Concern विभाग निवडा
            </label>
            <select
              id="sidebar-area-select"
              value={selectedArea}
              onChange={(e) => {
                setSelectedArea(e.target.value);
                setSelectedRecordNo('ALL');
              }}
              className="w-full px-2.5 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
            >
              <option value="ALL">
                All Areas A–H ({stats.pendingPoints} राहिलेले / {stats.totalPoints} एकूण)
              </option>
              {stats.byArea.map((a) => (
                <option key={a.areaCode} value={a.areaCode}>
                  Area {a.areaCode}: {a.marathiTitle} ({a.pending} बाकी / {a.total})
                </option>
              ))}
            </select>
          </div>

          {/* 54 Misal Cover Record List (ME A4.1 to ME H3.1) */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1 max-h-[calc(100vh-300px)]">
            <div className="px-2 py-1 text-[11px] font-bold text-slate-500 flex items-center justify-between">
              <span>रेकॉर्ड नंबर (ME Records)</span>
              <span className="font-mono tabular-nums">{visibleSidebarRecords.length}</span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedRecordNo('ALL')}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-md transition-colors cursor-pointer ${
                selectedRecordNo === 'ALL'
                  ? 'bg-blue-700 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-100 font-medium'
              }`}
            >
              <span>सर्व रेकॉर्ड्स (All {stats.totalRecords} Records)</span>
              <span className="font-mono tabular-nums">
                {stats.completedPoints}/{stats.totalPoints}
              </span>
            </button>

            {visibleSidebarRecords.map((rec) => {
              const prog = getRecordProgress(rec, filesByPoint);
              const isSelected = selectedRecordNo === rec.recordNo;
              return (
                <button
                  key={rec.recordNo}
                  type="button"
                  onClick={() => setSelectedRecordNo(rec.recordNo)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-md transition-colors text-left cursor-pointer ${
                    isSelected
                      ? 'bg-blue-700 text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono font-bold tabular-nums">{rec.recordNo}</div>
                    <div
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      Page {rec.pageNumbers.join(', ')} · {rec.subject}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isSelected
                        ? 'text-white font-bold'
                        : prog.pending === 0
                        ? 'text-emerald-700 font-bold'
                        : 'text-slate-600'
                    }`}
                  >
                    {prog.completed}/{prog.total}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Mobile Slide-Over Drawer for 54 ME Records & Area Selection */}
        {isMobileRecordsDrawerOpen && (
          <div
            className="no-print fixed inset-0 z-50 lg:hidden bg-slate-900/70 flex justify-start"
            role="dialog"
            aria-modal="true"
            aria-label="Select Area of Concern and ME Record"
          >
            <div className="bg-white w-80 max-w-[88vw] h-full flex flex-col overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    रेकॉर्ड निवडा (54 ME Records)
                  </div>
                  <div className="text-xs text-slate-600">
                    पूर्ण: {stats.completedPoints} / एकूण: {stats.totalPoints}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileRecordsDrawerOpen(false)}
                  aria-label="Close Records Drawer"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 border-b border-slate-200">
                <label
                  htmlFor="mobile-area-select"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Area of Concern विभाग निवडा
                </label>
                <select
                  id="mobile-area-select"
                  value={selectedArea}
                  onChange={(e) => {
                    setSelectedArea(e.target.value);
                    setSelectedRecordNo('ALL');
                  }}
                  className="w-full px-2.5 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-md"
                >
                  <option value="ALL">
                    All Areas A–H ({stats.pendingPoints} बाकी / {stats.totalPoints})
                  </option>
                  {stats.byArea.map((a) => (
                    <option key={a.areaCode} value={a.areaCode}>
                      Area {a.areaCode}: {a.marathiTitle} ({a.pending} बाकी / {a.total})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRecordNo('ALL');
                    setIsMobileRecordsDrawerOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-xs rounded-md transition-colors cursor-pointer ${
                    selectedRecordNo === 'ALL'
                      ? 'bg-blue-700 text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100 font-medium'
                  }`}
                >
                  <span>सर्व रेकॉर्ड्स (All {stats.totalRecords} Records)</span>
                  <span className="font-mono tabular-nums">
                    {stats.completedPoints}/{stats.totalPoints}
                  </span>
                </button>

                {visibleSidebarRecords.map((rec) => {
                  const prog = getRecordProgress(rec, filesByPoint);
                  const isSelected = selectedRecordNo === rec.recordNo;
                  return (
                    <button
                      key={rec.recordNo}
                      type="button"
                      onClick={() => {
                        setSelectedRecordNo(rec.recordNo);
                        setIsMobileRecordsDrawerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs rounded-md transition-colors text-left cursor-pointer ${
                        isSelected
                          ? 'bg-blue-700 text-white font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold tabular-nums">{rec.recordNo}</div>
                        <div
                          className={`text-[11px] truncate ${
                            isSelected ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          Page {rec.pageNumbers.join(', ')} · {rec.subject}
                        </div>
                      </div>
                      <span className="font-mono text-xs tabular-nums shrink-0">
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
        <main className="flex-1 min-w-0 p-3 md:p-6 space-y-4 md:space-y-6">
          {/* Mobile Compact Quick Summary & Record Filter Strip (Visible on <lg screens) */}
          <div className="no-print flex lg:hidden flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileRecordsDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>
                  {selectedRecordNo === 'ALL'
                    ? `रेकॉर्ड निवडा (${stats.totalRecords})`
                    : selectedRecordNo}
                </span>
              </button>
              <div className="text-xs font-mono font-bold text-slate-800 tabular-nums">
                पूर्ण: {stats.completedPoints}/{stats.totalPoints} · बाकी:{' '}
                <span className="text-amber-800">{stats.pendingPoints}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCloudModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Google Drive</span>
            </button>
          </div>

          {/* Notification Banner */}
          {bannerNotice && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-md text-xs text-blue-900">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
                <span>{bannerNotice}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {!isDriveConnected && (
                  <button
                    type="button"
                    onClick={() => setIsCloudModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded cursor-pointer"
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Connect {cloudConfig.targetDriveEmail || 'nhpbhada@gmail.com'} Drive</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBannerNotice(null)}
                  className="text-blue-700 hover:underline font-semibold cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* TAB 1 & TAB 2: CHECKLIST & PENDING POINTS TRACKER */}
          {(activeTab === 'checklist' || activeTab === 'pending') && (
            <div className="space-y-4 md:space-y-5">
              {/* Print-Only Official Document Banner for Filtered Checklists */}
              <div className="print-only border-2 border-slate-900 p-4 mb-4">
                <div className="text-center space-y-1 border-b-2 border-slate-900 pb-3">
                  <div className="text-lg font-bold text-slate-950">
                    MISAL COVER &amp; NQAS CHECKLIST REPORT (मिसल कव्हर २०२६)
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    कार्यालय:- प्राथमिक आरोग्य केंद्र भादा · शाखा:- राष्ट्रीय आरोग्य कार्यक्रम · वर्ष:- 2026
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2.5 text-xs font-mono font-bold text-slate-900 tabular-nums">
                  <span>
                    Filter: {effectiveStatusFilter.toUpperCase()} | Area: {selectedArea} | Record:{' '}
                    {selectedRecordNo}
                  </span>
                  <span>
                    Showing {filteredPoints.length} Points (Completed: {stats.completedPoints} / Total:{' '}
                    {stats.totalPoints} / Pending: {stats.pendingPoints})
                  </span>
                </div>
              </div>

              {/* Area-wise Remaining Points Tracker Strip ("राहिलेले मुद्दे कोणते ते दिसावे") */}
              <section
                aria-label="Area of Concern Remaining Points Summary"
                className="no-print bg-white border border-slate-200 rounded-lg p-3.5 md:p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-sm md:text-base font-bold text-slate-900">
                      {activeTab === 'pending'
                        ? `राहिलेले मुद्दे ट्रॅकर (Pending NQAS 2026 Points: ${stats.pendingPoints} बाकी)`
                        : 'NQAS 2026 मिसल कव्हर व मुद्देनिहाय पुरावे व्यवस्थापन — प्राथमिक आरोग्य केंद्र भादा'}
                    </h1>
                    <p className="text-xs text-slate-600 mt-0.5">
                      प्रत्येक मुद्द्यानुसार PDF किंवा कॅमेरा फोटो अपलोड करा · एकत्रित PDF पहा · Firebase शिवाय थेट Google Drive वर सेव्ह करा (Mobile &amp; PC)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2" data-print-hide="true">
                    <button
                      type="button"
                      onClick={() => setIsCloudModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5" />
                      <span>
                        Google Drive: {cloudConfig.targetDriveEmail || 'nhpbhada@gmail.com'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 8 Area of Concern Quick Filter Cards (Horizontal scroll on mobile, 4-col grid on PC) */}
                <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 overflow-x-auto pb-1">
                  {stats.byArea.map((area) => {
                    const active = selectedArea === area.areaCode;
                    return (
                      <button
                        key={area.areaCode}
                        type="button"
                        onClick={() =>
                          setSelectedArea(active ? 'ALL' : area.areaCode)
                        }
                        className={`min-w-[148px] md:min-w-0 shrink-0 p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>Area {area.areaCode}</span>
                          <span className="font-mono tabular-nums">
                            {area.completed}/{area.total}
                          </span>
                        </div>
                        <div
                          className={`text-[11px] truncate mt-0.5 ${
                            active ? 'text-blue-100' : 'text-slate-600'
                          }`}
                        >
                          {area.marathiTitle}
                        </div>
                        <div
                          className={`text-[11px] font-mono font-semibold mt-1 tabular-nums ${
                            active
                              ? 'text-amber-200'
                              : area.pending > 0
                              ? 'text-amber-800'
                              : 'text-emerald-700'
                          }`}
                        >
                          {area.pending > 0
                            ? `${area.pending} राहिलेले (Pending)`
                            : '✓ सर्व पूर्ण'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Search, Status Segmented Bar & Mobile/PC Interface Mode Switcher */}
              <div className="no-print bg-white border border-slate-200 rounded-lg p-3.5 md:p-4 flex flex-wrap items-center justify-between gap-3">
                {/* Search input */}
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    aria-label="Search NQAS reference points by RR number, ME record, or keyword"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="मुद्दा शोधा (e.g. RR-001, ME A4.1, Malaria, TB, Leprosy, HIV)..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:bg-white focus:border-blue-700"
                  />
                </div>

                {/* Interactive Segmented Status Filter Controls */}
                <div
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
                  role="group"
                  aria-label="Filter points by completion status"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('checklist');
                      setStatusFilter('all');
                    }}
                    className={`px-2.5 md:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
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
                    className={`px-2.5 md:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'pending'
                        ? 'bg-white text-amber-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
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
                    className={`px-2.5 md:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveStatusFilter === 'completed'
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    पूर्ण ({stats.completedPoints})
                  </button>
                </div>

                {/* Mobile Cards / PC Table Interface Switcher + Combined PDF Button */}
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                    role="group"
                    aria-label="Switch between Mobile Cards and PC Table view"
                  >
                    <button
                      type="button"
                      onClick={() => setDeviceViewMode('pc-table')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        deviceViewMode === 'pc-table'
                          ? 'bg-white text-blue-800 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="PC Table View"
                    >
                      <LayoutList className="w-3.5 h-3.5" />
                      <span>PC Table</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeviceViewMode('mobile-cards')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        deviceViewMode === 'mobile-cards'
                          ? 'bg-white text-blue-800 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Mobile Touch Card View"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Mobile Cards</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCombinedForRecord(activeCoverRecord)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-600">
                  Loading 2026 NQAS Misal Cover checklist and evidence repository...
                </div>
              ) : filteredPoints.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-900">
                    निवडलेल्या फिल्टरनुसार कोणताही मुद्दा सापडला नाही (No matching reference points).
                  </p>
                  <p className="text-xs text-slate-600">
                    Try clearing the search query or switching back to &ldquo;सर्व मुद्दे (All Points)&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedArea('ALL');
                      setSelectedRecordNo('ALL');
                      setStatusFilter('all');
                      setActiveTab('checklist');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                  >
                    Reset Filters (सर्व मुद्दे दाखवा)
                  </button>
                </div>
              ) : (
                <>
                  {/* 1. MOBILE CARDS INTERFACE (Default on Mobile <768px or when "Mobile Cards" selected) */}
                  <div className={`${cardsContainerClass} space-y-3`}>
                    <div className="px-3 py-2 bg-white border border-slate-200 rounded-lg flex items-center justify-between text-xs text-slate-600">
                      <span>
                        Showing <strong className="font-mono text-slate-900">{filteredPoints.length}</strong> points
                      </span>
                      <span className="font-mono text-blue-800 font-semibold">
                        Mobile Touch Interface · वर्ष 2026
                      </span>
                    </div>

                    {filteredPoints.map((pt) => {
                      const ptFiles = filesByPoint[pt.id] || [];
                      const completed = isPointCompleted(pt.id, filesByPoint);
                      const parentRecord =
                        records.find((r) => r.recordNo === pt.recordNo) || records[0];

                      return (
                        <div
                          key={pt.id}
                          className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3"
                        >
                          {/* Card Header: Record Badge + RR Code + Completion Status */}
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRecordNo(pt.recordNo);
                                  setActiveTab('misal-cover');
                                }}
                                className="font-mono font-bold text-xs text-blue-800 bg-blue-50 px-2 py-1 rounded border border-blue-200 cursor-pointer"
                              >
                                {pt.recordNo}
                              </button>
                              <span className="font-mono font-bold text-xs text-slate-900 tabular-nums">
                                {pt.rrNo}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                Sr.{pt.srNo} · Pg {pt.pageNo}
                              </span>
                            </div>

                            {completed ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>पूर्ण ({ptFiles.length})</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>राहिलेला</span>
                              </span>
                            )}
                          </div>

                          {/* Point Description */}
                          <div>
                            <div className="text-sm font-semibold text-slate-900 leading-snug">
                              {pt.description}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                              <span>{pt.areaOfConcern}</span>
                              <span>·</span>
                              <span className="font-mono">01/04/2026</span>
                              <span>·</span>
                              <button
                                type="button"
                                onClick={() => openCombinedForRecord(parentRecord)}
                                className="text-blue-700 font-semibold hover:underline cursor-pointer"
                              >
                                {pt.recordNo} Misal PDF
                              </button>
                            </div>
                          </div>

                          {/* Touch-Friendly Mobile Upload, Camera, Combined PDF & Drive Actions */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <label
                              htmlFor={`mob-upload-${pt.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>PDF / Photo निवडा</span>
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
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-md cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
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
                              className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                            >
                              + Sample PDF
                            </button>

                            {ptFiles.length > 0 && (
                              <button
                                type="button"
                                onClick={() => openCombinedForPoint(pt)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                              >
                                <Layers className="w-3.5 h-3.5" />
                                <span>एकत्रित PDF ({ptFiles.length})</span>
                              </button>
                            )}
                          </div>

                          {/* Attached Evidence Files List on Mobile Card */}
                          {ptFiles.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {ptFiles.map((file) => (
                                <div
                                  key={file.id}
                                  className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewTarget({ file, point: pt })
                                    }
                                    className="flex items-center gap-1.5 text-left font-medium text-slate-800 hover:text-blue-700 truncate cursor-pointer"
                                  >
                                    {file.mimeType === 'application/pdf' ? (
                                      <FileText className="w-4 h-4 text-red-600 shrink-0" />
                                    ) : (
                                      <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                                    )}
                                    <span className="truncate max-w-[160px] sm:max-w-[240px]">
                                      {file.name}
                                    </span>
                                  </button>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveSingleFileToDrive(file, pt)
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded border cursor-pointer ${
                                        file.storageLocation === 'cloud-drive'
                                          ? 'text-emerald-900 bg-emerald-100 border-emerald-400'
                                          : 'text-amber-900 bg-amber-50 hover:bg-amber-100 border-amber-300'
                                      }`}
                                      title="Upload directly to nhpbhada@gmail.com Google Drive"
                                    >
                                      <HardDrive className="w-3 h-3" />
                                      <span>
                                        {file.storageLocation === 'cloud-drive'
                                          ? '✓ On Drive'
                                          : 'Push to Drive'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewTarget({ file, point: pt })
                                      }
                                      aria-label={`Preview ${file.name}`}
                                      className="p-1 text-slate-600 hover:text-blue-700 cursor-pointer"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    <a
                                      href={file.dataUrl}
                                      download={file.name}
                                      aria-label={`Download ${file.name}`}
                                      className="p-1 text-slate-600 hover:text-slate-900"
                                    >
                                      <Download className="w-4 h-4" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteFile(file.id, pt.id)
                                      }
                                      aria-label={`Delete ${file.name}`}
                                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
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

                  {/* 2. PC DATA TABLE INTERFACE (Default on Desktop >=768px & Always used for @media print) */}
                  <div
                    className={`${tableContainerClass} print-document-card bg-white border border-slate-200 rounded-lg overflow-hidden`}
                  >
                    <div className="no-print px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div>
                        Showing{' '}
                        <strong className="font-mono text-slate-900 tabular-nums">
                          {filteredPoints.length}
                        </strong>{' '}
                        reference points
                        {selectedRecordNo !== 'ALL' && (
                          <span>
                            {' '}
                            · Record{' '}
                            <strong className="font-mono text-slate-900">
                              {selectedRecordNo}
                            </strong>
                          </span>
                        )}
                        {selectedArea !== 'ALL' && (
                          <span>
                            {' '}
                            · Area{' '}
                            <strong className="font-mono text-slate-900">
                              {selectedArea}
                            </strong>
                          </span>
                        )}
                      </div>
                      <div className="font-mono tabular-nums">
                        कार्यालय:- प्राथमिक आरोग्य केंद्र भादा · वर्ष:- 2026
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-600">
                            <th className="py-3 px-4 w-28">रेकॉर्ड नं. (Record)</th>
                            <th className="py-3 px-3 w-28">क्रमांक (Ref No)</th>
                            <th className="py-3 px-4">
                              Discription of Referance विवरण (मुद्दा)
                            </th>
                            <th className="py-3 px-4 w-44">स्थिती (Status)</th>
                            <th className="no-print py-3 px-4 w-[420px]">
                              PDF / Photo Upload · Google Drive &amp; एकत्रित PDF
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                          {filteredPoints.map((pt) => {
                            const ptFiles = filesByPoint[pt.id] || [];
                            const completed = isPointCompleted(pt.id, filesByPoint);
                            const parentRecord =
                              records.find((r) => r.recordNo === pt.recordNo) || records[0];

                            return (
                              <tr
                                key={pt.id}
                                className="hover:bg-slate-50/80 transition-colors align-top"
                              >
                                {/* Record No & Page */}
                                <td className="py-3.5 px-4 font-mono tabular-nums">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRecordNo(pt.recordNo);
                                      setActiveTab('misal-cover');
                                    }}
                                    className="font-bold text-blue-800 hover:underline text-left cursor-pointer"
                                    title="Open 2026 Misal Cover Sheet for this record"
                                  >
                                    {pt.recordNo}
                                  </button>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    Sr.{pt.srNo} · Pg {pt.pageNo}
                                  </div>
                                </td>

                                {/* RR Code */}
                                <td className="py-3.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                                  {pt.rrNo}
                                </td>

                                {/* Point Description & Unboxed Metadata */}
                                <td className="py-3.5 px-4">
                                  <div className="font-semibold text-slate-900 text-sm leading-snug">
                                    {pt.description}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                                    <span>{pt.areaOfConcern}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">01/04/2026</span>
                                    <span aria-hidden="true" className="no-print">
                                      ·
                                    </span>
                                    <button
                                      type="button"
                                      data-print-hide="true"
                                      onClick={() => openCombinedForRecord(parentRecord)}
                                      className="no-print text-blue-700 hover:underline font-medium cursor-pointer"
                                    >
                                      View {pt.recordNo} Misal PDF
                                    </button>
                                  </div>
                                </td>

                                {/* Status (Unboxed clean text + semantic icon) */}
                                <td className="py-3.5 px-4">
                                  {completed ? (
                                    <div className="space-y-1">
                                      <div className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>पूर्ण (Completed)</span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                        {ptFiles.length}{' '}
                                        {ptFiles.length === 1 ? 'file' : 'files'} attached
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="space-y-1">
                                      <div className="inline-flex items-center gap-1.5 font-bold text-amber-800">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>राहिलेला मुद्दा (Pending)</span>
                                      </div>
                                      <div className="no-print text-[11px] text-slate-500">
                                        PDF किंवा फोटो अपलोड करा
                                      </div>
                                    </div>
                                  )}
                                </td>

                                {/* Upload PDF/Photo + Camera + Sample + Merged PDF & Uploaded Files List */}
                                <td className="no-print py-3.5 px-4 space-y-2.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <label
                                      htmlFor={`file-upload-${pt.id}`}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      <Upload className="w-3.5 h-3.5" />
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
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                      title="Capture photo directly from camera"
                                    >
                                      <Camera className="w-3.5 h-3.5" />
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
                                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      + Sample PDF
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleQuickSampleForPoint(pt, 'photo')}
                                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      + Sample Photo
                                    </button>

                                    {ptFiles.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => openCombinedForPoint(pt)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        <Layers className="w-3.5 h-3.5" />
                                        <span>एकत्रित PDF ({ptFiles.length})</span>
                                      </button>
                                    )}
                                  </div>

                                  {/* Attached Files List */}
                                  {ptFiles.length > 0 && (
                                    <div className="space-y-1.5 pt-1">
                                      {ptFiles.map((file) => (
                                        <div
                                          key={file.id}
                                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded"
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setPreviewTarget({ file, point: pt })
                                            }
                                            className="flex items-center gap-1.5 text-left font-medium text-slate-800 hover:text-blue-700 truncate cursor-pointer"
                                            title="Click to preview file"
                                          >
                                            {file.mimeType === 'application/pdf' ? (
                                              <FileText className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                            ) : (
                                              <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                            )}
                                            <span className="truncate max-w-[170px]">
                                              {file.name}
                                            </span>
                                          </button>

                                          <div className="flex items-center gap-2 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleSaveSingleFileToDrive(file, pt)
                                              }
                                              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border cursor-pointer ${
                                                file.storageLocation === 'cloud-drive'
                                                  ? 'text-emerald-900 bg-emerald-100 border-emerald-400'
                                                  : 'text-amber-900 bg-amber-50 hover:bg-amber-100 border-amber-300'
                                              }`}
                                              title="Upload directly to nhpbhada@gmail.com Google Drive (No Firebase)"
                                            >
                                              <HardDrive className="w-3 h-3" />
                                              <span>
                                                {file.storageLocation === 'cloud-drive'
                                                  ? '✓ On Drive'
                                                  : 'Push to Drive'}
                                              </span>
                                            </button>
                                            {file.remoteUrl && (
                                              <a
                                                href={file.remoteUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-emerald-700 hover:text-emerald-900"
                                                title="Open in Google Drive"
                                              >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                              </a>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPreviewTarget({ file, point: pt })
                                              }
                                              aria-label={`Preview ${file.name}`}
                                              className="text-slate-500 hover:text-blue-700 cursor-pointer"
                                              title="Preview"
                                            >
                                              <Eye className="w-3.5 h-3.5" />
                                            </button>
                                            <a
                                              href={file.dataUrl}
                                              download={file.name}
                                              aria-label={`Download ${file.name}`}
                                              className="text-slate-500 hover:text-slate-900"
                                              title="Download"
                                            >
                                              <Download className="w-3.5 h-3.5" />
                                            </a>
                                            {deletingFileId === file.id ? (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleDeleteFile(file.id, pt.id)
                                                }
                                                className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer"
                                              >
                                                Confirm?
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => setDeletingFileId(file.id)}
                                                aria-label={`Delete ${file.name}`}
                                                className="text-slate-400 hover:text-red-600 cursor-pointer"
                                                title="Delete"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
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
              {/* Record Selector Bar */}
              <div className="no-print bg-white border border-slate-200 rounded-lg p-3.5 md:p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="misal-record-picker"
                    className="text-xs font-bold text-slate-700"
                  >
                    मिसल कव्हर रेकॉर्ड निवडा (Select Record):
                  </label>
                  <select
                    id="misal-record-picker"
                    value={activeCoverRecord.recordNo}
                    onChange={(e) => setSelectedRecordNo(e.target.value)}
                    className="px-3 py-2 text-xs font-mono font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 max-w-full"
                  >
                    {records.map((r) => {
                      const p = getRecordProgress(r, filesByPoint);
                      return (
                        <option key={r.recordNo} value={r.recordNo}>
                          {r.recordNo} — {r.subject} ({p.completed}/{p.total} पूर्ण · Page{' '}
                          {r.pageNumbers.join(',')})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span>कार्यालय:- प्राथमिक आरोग्य केंद्र भादा</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-bold text-blue-800">वर्ष:- 2026</span>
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
                onSaveFileToDrive={handleSaveSingleFileToDrive}
              />
            </div>
          )}

          {/* TAB 4: ORIGINAL ATTACHED 60-PAGE PDF REFERENCE */}
          {activeTab === 'original-pdf' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 md:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-700" />
                    <span>Original Attached Misal Cover PDF (मूळ ६० पानी मिसल कव्हर फाईल)</span>
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    All 54 records (ME A4.1 to ME H3.1) and 279 points from this attached PDF have been digitized for Year 2026
                  </p>
                </div>
                <a
                  href="/assets/aistudio/Misal_Cover_a3865822.pdf"
                  download="Misal_Cover_PHC_Bhada_Reference.pdf"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Original PDF</span>
                </a>
              </div>
              <div className="h-[72vh] w-full bg-slate-100 border border-slate-300 rounded overflow-hidden">
                <iframe
                  src="/assets/aistudio/Misal_Cover_a3865822.pdf"
                  title="Original Attached Misal Cover 60-Page PDF"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Visible on Mobile & Tablet <1024px, Hidden on Print) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t border-slate-200 grid grid-cols-5 text-[11px] font-semibold text-slate-600"
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab('checklist');
            setStatusFilter('all');
          }}
          className={`flex flex-col items-center justify-center py-2.5 gap-0.5 cursor-pointer ${
            activeTab === 'checklist' ? 'text-blue-700 font-bold' : ''
          }`}
        >
          <LayoutList className="w-4 h-4" />
          <span>सर्व ({stats.totalPoints})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('pending');
            setStatusFilter('pending');
          }}
          className={`flex flex-col items-center justify-center py-2.5 gap-0.5 cursor-pointer ${
            activeTab === 'pending' ? 'text-amber-800 font-bold' : ''
          }`}
        >
          <AlertCircle className="w-4 h-4" />
          <span>राहिलेले ({stats.pendingPoints})</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMobileRecordsDrawerOpen(true)}
          className="flex flex-col items-center justify-center py-2.5 gap-0.5 text-slate-700 cursor-pointer"
        >
          <Filter className="w-4 h-4" />
          <span>रेकॉर्ड्स (54)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('misal-cover')}
          className={`flex flex-col items-center justify-center py-2.5 gap-0.5 cursor-pointer ${
            activeTab === 'misal-cover' ? 'text-blue-700 font-bold' : ''
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>मिसल २०२६</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCloudModalOpen(true)}
          className="flex flex-col items-center justify-center py-2.5 gap-0.5 text-emerald-800 font-bold cursor-pointer"
        >
          <HardDrive className="w-4 h-4" />
          <span>Drive सेव्ह</span>
        </button>
      </nav>

      {/* Combined PDF Preview & Direct Drive Save Modal */}
      {combinedModalTarget && (
        <CombinedPdfModal
          record={combinedModalTarget.record}
          onlyPointId={combinedModalTarget.onlyPointId}
          filesByPoint={filesByPoint}
          appsScriptUrl={cloudConfig.googleAppsScriptUrl}
          googleAccessToken={cloudConfig.googleAccessToken}
          googleDriveFolderUrl={cloudConfig.googleDriveFolderUrl}
          googleDriveFolderId={cloudConfig.googleDriveFolderId}
          targetDriveEmail={cloudConfig.targetDriveEmail}
          onOpenDriveSetup={() => setIsCloudModalOpen(true)}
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
          onSaveFileToDrive={handleSaveSingleFileToDrive}
        />
      )}

      {/* Direct Google Drive (No Firebase) & GitHub Backup Modal */}
      <CloudGitHubModal
        isOpen={isCloudModalOpen}
        onClose={() => setIsCloudModalOpen(false)}
        records={records}
        filesByPoint={filesByPoint}
        stats={stats}
        onImportArchive={handleImportArchive}
        onResetAllEvidence={handleResetAllEvidence}
        onConfigUpdated={(updated) => setCloudConfig(updated)}
        onSyncAllToDrive={handleSyncAllFilesToDrive}
      />
    </div>
  );
}
