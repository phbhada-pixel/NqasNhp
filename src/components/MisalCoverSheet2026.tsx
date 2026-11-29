import React from 'react';
import {
  FileText,
  Image as ImageIcon,
  Upload,
  Eye,
  Download,
  Printer,
  Camera,
  Lock,
  Unlock,
  Trash2,
  Loader2,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord, NqasReferencePoint } from '../data/nqasData';
import { UploadProgressSnapshot, normalizeSelectedFiles } from '../utils/nqasLogic';
import { downloadEvidenceFile } from '../utils/storageService';

interface MisalCoverSheet2026Props {
  record: NqasMisalRecord;
  filesByPoint: Record<string, EvidenceFile[]>;
  isRecordLocked?: boolean;
  lockedPoints?: Record<string, boolean>;
  lockedFileIds?: Record<string, boolean>;
  onToggleRecordLock?: (recordNo: string, locked: boolean) => void;
  onToggleFileLock?: (fileId: string, locked: boolean) => void;
  onRequestSafeDeleteFile?: (file: EvidenceFile, point: NqasReferencePoint) => void;
  onUpdateRecordMeta: (
    recordNo: string,
    updates: Partial<
      Pick<NqasMisalRecord, 'department' | 'fileNo' | 'startDate' | 'endDate' | 'year'>
    >
  ) => void;
  onUploadFilesForPoint: (point: NqasReferencePoint, fileList: FileList | File[]) => void;
  onQuickSampleForPoint: (point: NqasReferencePoint, type: 'pdf' | 'photo') => void;
  onOpenCombinedPdf: (record: NqasMisalRecord, pointId?: string) => void;
  onPreviewSingleFile: (file: EvidenceFile, point: NqasReferencePoint) => void;
  uploadProgress?: UploadProgressSnapshot | null;
}

export const MisalCoverSheet2026: React.FC<MisalCoverSheet2026Props> = ({
  record,
  filesByPoint,
  isRecordLocked = false,
  lockedPoints = {},
  lockedFileIds = {},
  onToggleRecordLock,
  onToggleFileLock,
  onRequestSafeDeleteFile,
  onUpdateRecordMeta,
  onUploadFilesForPoint,
  onQuickSampleForPoint,
  onOpenCombinedPdf,
  onPreviewSingleFile,
  uploadProgress = null,
}) => {
  return (
    <div className="bg-white border border-slate-300 rounded-lg p-4 md:p-8 max-w-7xl mx-auto">
      {/* Action Toolbar (No-Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200">
        <div>
          <h2 className="text-base md:text-lg font-bold text-slate-900">
            मिसल कव्हर २०२६ (Official Misal Cover Sheet — {record.recordNo})
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Exact 2026 Misal Cover format matching attached PDF Page{' '}
            {record.pageNumbers.join(', ')} · Upload PDFs or Camera Photos directly in each row
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onToggleRecordLock && (
            <button
              type="button"
              aria-pressed={isRecordLocked}
              onClick={() => onToggleRecordLock(record.recordNo, !isRecordLocked)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isRecordLocked
                  ? 'text-amber-950 bg-amber-100 hover:bg-amber-200 border-amber-400'
                  : 'text-slate-800 bg-slate-100 hover:bg-slate-200 border-slate-300'
              }`}
            >
              {isRecordLocked ? (
                <>
                  <Lock className="w-4 h-4 text-amber-800" />
                  <span>मिसल कव्हर लॉक आहे (अनलॉक करा)</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4 text-slate-700" />
                  <span>मिसल कव्हर माहिती लॉक करा</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenCombinedPdf(record)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Combined PDF (एकत्रित PDF)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Misal Cover</span>
          </button>
        </div>
      </div>

      {isRecordLocked && (
        <div className="no-print mb-4 px-3.5 py-2.5 bg-amber-50 border-2 border-amber-300 rounded-md flex items-center gap-2 text-xs md:text-sm font-extrabold text-amber-950">
          <Lock className="w-4 h-4 text-amber-800 shrink-0" />
          <span>
            न बदलणारा डेटा लॉक केलेला आहे: वर्ष, विभाग, फाईल नंबर आणि दिनांक आता लॉक आहेत. बदल करण्यासाठी वरील अनलॉक बटण दाबा.
          </span>
        </div>
      )}

      {/* Official Misal Cover Layout replicating the attached PDF */}
      <div className="space-y-3 text-slate-900">
        {/* Top Centered Title Boxes */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="border-2 border-slate-800 px-6 md:px-8 py-1.5 text-center">
            <span className="text-lg md:text-2xl font-bold tracking-wide text-blue-950 underline decoration-2 underline-offset-4">
              MISAL COVER मिसल कव्हर
            </span>
          </div>
          <div className="border-2 border-slate-800 px-6 md:px-8 py-1.5 text-center">
            <span className="text-base md:text-xl font-bold text-blue-950 underline decoration-2 underline-offset-4">
              कार्यालय:- {record.officeName}
            </span>
          </div>
        </div>

        {/* Branch & Year 2026 Box Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-2">
          <div className="md:col-span-6 border-2 border-slate-800 px-3 py-2 flex items-center gap-2">
            <span className="font-bold text-blue-950 text-sm md:text-base">
              शाखा:- {record.branchName}
            </span>
          </div>
          <div className="md:col-span-6 border-2 border-slate-800 px-3 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label
                htmlFor={`misal-year-${record.recordNo}`}
                className="font-bold text-blue-950 text-sm md:text-base"
              >
                वर्ष:-
              </label>
              <input
                id={`misal-year-${record.recordNo}`}
                type="text"
                value={record.year}
                readOnly={isRecordLocked}
                disabled={isRecordLocked}
                onChange={(e) =>
                  onUpdateRecordMeta(record.recordNo, { year: e.target.value })
                }
                className={`font-mono font-bold text-sm md:text-base text-blue-950 border-b border-dashed border-slate-400 focus:border-blue-700 focus:outline-none w-20 tabular-nums ${
                  isRecordLocked ? 'bg-amber-50/70 cursor-not-allowed' : 'bg-transparent'
                }`}
              />
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Original PDF Page {record.pageNumbers.join(', ')} of 60
            </span>
          </div>
        </div>

        {/* Department, File No, Record No Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-4 border-2 border-slate-800 px-3 py-2 flex items-center gap-2">
            <label
              htmlFor={`misal-dept-${record.recordNo}`}
              className="font-bold text-blue-950 text-sm md:text-base shrink-0"
            >
              विभाग:-
            </label>
            <input
              id={`misal-dept-${record.recordNo}`}
              type="text"
              value={record.department}
              readOnly={isRecordLocked}
              disabled={isRecordLocked}
              onChange={(e) =>
                onUpdateRecordMeta(record.recordNo, { department: e.target.value })
              }
              className={`text-sm font-semibold text-slate-900 border-b border-dashed border-slate-300 focus:border-blue-700 focus:outline-none w-full ${
                isRecordLocked ? 'bg-amber-50/70 cursor-not-allowed' : 'bg-transparent'
              }`}
            />
          </div>
          <div className="md:col-span-4 border-2 border-slate-800 px-3 py-2 flex items-center gap-2">
            <label
              htmlFor={`misal-file-${record.recordNo}`}
              className="font-bold text-blue-950 text-sm md:text-base shrink-0"
            >
              फाईल नंबर:-
            </label>
            <input
              id={`misal-file-${record.recordNo}`}
              type="text"
              value={record.fileNo}
              readOnly={isRecordLocked}
              disabled={isRecordLocked}
              onChange={(e) =>
                onUpdateRecordMeta(record.recordNo, { fileNo: e.target.value })
              }
              className={`text-sm font-mono font-semibold text-slate-900 border-b border-dashed border-slate-300 focus:border-blue-700 focus:outline-none w-full tabular-nums ${
                isRecordLocked ? 'bg-amber-50/70 cursor-not-allowed' : 'bg-transparent'
              }`}
            />
          </div>
          <div className="md:col-span-4 border-2 border-slate-800 px-3 py-2 flex items-center gap-2">
            <span className="font-bold text-blue-950 text-sm md:text-base shrink-0">
              रेकॉर्ड नंबर:-
            </span>
            <span className="font-mono font-bold text-sm md:text-base text-slate-950 tabular-nums">
              {record.recordNo}
            </span>
          </div>
        </div>

        {/* Start Date, Subject, End Date Table */}
        <div className="border-2 border-slate-800">
          <div className="grid grid-cols-12 border-b-2 border-slate-800 bg-slate-50 text-center font-bold text-blue-950 text-xs md:text-sm">
            <div className="col-span-3 py-2 px-1 md:px-2 border-r-2 border-slate-800">
              प्रारंभीक दिनांक
            </div>
            <div className="col-span-6 py-2 px-2 border-r-2 border-slate-800">
              Subject विषय
            </div>
            <div className="col-span-3 py-2 px-1 md:px-2">समाप्ती दिनांक</div>
          </div>
          <div className="grid grid-cols-12 text-center items-center">
            <div className="col-span-3 py-3 px-1 md:px-2 border-r-2 border-slate-800">
              <input
                type="text"
                aria-label="Start Date प्रारंभीक दिनांक"
                value={record.startDate}
                readOnly={isRecordLocked}
                disabled={isRecordLocked}
                onChange={(e) =>
                  onUpdateRecordMeta(record.recordNo, { startDate: e.target.value })
                }
                className={`font-mono font-bold text-xs md:text-sm text-blue-950 text-center border-b border-dashed border-slate-300 focus:border-blue-700 focus:outline-none w-full max-w-[110px] tabular-nums ${
                  isRecordLocked ? 'bg-amber-50/70 cursor-not-allowed' : 'bg-transparent'
                }`}
              />
            </div>
            <div className="col-span-6 py-3 px-2 md:px-4 border-r-2 border-slate-800 text-left">
              <div className="font-bold text-sm md:text-base text-slate-950">
                {record.subject}
              </div>
              <div className="text-xs font-semibold text-blue-900 mt-1">
                मोजता येणारा घटक ({record.recordNo}): {record.marathiMeasurableElement}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                {record.measurableElement}
              </div>
            </div>
            <div className="col-span-3 py-3 px-1 md:px-2">
              <input
                type="text"
                aria-label="End Date समाप्ती दिनांक"
                value={record.endDate}
                readOnly={isRecordLocked}
                disabled={isRecordLocked}
                onChange={(e) =>
                  onUpdateRecordMeta(record.recordNo, { endDate: e.target.value })
                }
                className={`font-mono font-semibold text-xs md:text-sm text-slate-800 text-center border-b border-dashed border-slate-300 focus:border-blue-700 focus:outline-none w-full max-w-[110px] tabular-nums ${
                  isRecordLocked ? 'bg-amber-50/70 cursor-not-allowed' : 'bg-transparent'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Main Reference Points Table */}
        <div className="pt-2 overflow-x-auto">
          <table className="w-full border-collapse border-2 border-slate-800">
            <thead>
              <tr className="bg-slate-50 text-blue-950 text-xs md:text-sm font-bold border-b-2 border-slate-800">
                <th className="border-r-2 border-slate-800 py-2.5 px-2 w-14 md:w-16 text-center">
                  <div>Sr No</div>
                  <div className="text-[11px]">अनु क्र.</div>
                </th>
                <th className="border-r-2 border-slate-800 py-2.5 px-3 text-left min-w-[180px]">
                  Discription of Referance विवरण
                </th>
                <th className="border-r-2 border-slate-800 py-2.5 px-2 w-24 text-center">
                  No क्रमांक
                </th>
                <th className="border-r-2 border-slate-800 py-2.5 px-3 text-left min-w-[190px]">
                  <div>तपासणीचा मुद्दा</div>
                  <div className="text-[11px] font-semibold text-slate-600">(Checkpoint)</div>
                </th>
                <th className="border-r-2 border-slate-800 py-2.5 px-3 text-left min-w-[230px]">
                  <div>घ्यायची माहिती / पुरावा</div>
                  <div className="text-[11px] font-semibold text-slate-600">(Means of Verification)</div>
                </th>
                <th className="py-2.5 px-3 text-left min-w-[240px] w-72">
                  <div>स्थिती (Status)</div>
                  <div className="no-print text-[11px] font-semibold text-slate-600">
                    पुरावा फाईल्स (PDF / Camera)
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-800">
              {record.points.map((pt) => {
                const ptFiles = filesByPoint[pt.id] || [];
                const completed = ptFiles.length > 0;
                const ptLocked = Boolean(lockedPoints[pt.id]);
                return (
                  <tr key={pt.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* 1. Sr No / अनु क्र. */}
                    <td className="border-r-2 border-slate-800 py-3.5 px-2 text-center font-mono font-extrabold text-base text-slate-950 tabular-nums align-top">
                      {pt.srNo}
                    </td>

                    {/* 2. Discription of Referance विवरण */}
                    <td className="border-r-2 border-slate-800 py-3.5 px-3 text-sm md:text-base font-extrabold text-slate-950 align-top leading-snug">
                      {pt.description}
                    </td>

                    {/* 3. No क्रमांक */}
                    <td className="border-r-2 border-slate-800 py-3.5 px-2 text-center font-mono font-extrabold text-base text-slate-950 tabular-nums align-top">
                      <div>{pt.rrNo}</div>
                      <div className="mt-1 inline-block px-2 py-0.5 text-xs font-mono font-extrabold bg-slate-100 border-2 border-slate-300 rounded text-slate-900">
                        {pt.assessmentMethod}
                      </div>
                    </td>

                    {/* 4. तपासणीचा मुद्दा (Checkpoint) */}
                    <td className="border-r-2 border-slate-800 py-3.5 px-3 text-sm md:text-base font-extrabold text-blue-950 align-top leading-relaxed">
                      {pt.marathiCheckpoint || pt.description}
                    </td>

                    {/* 5. घ्यायची माहिती / पुरावा (Means of Verification) */}
                    <td className="border-r-2 border-slate-800 py-3.5 px-3 align-top">
                      <div className="bg-blue-50/80 border border-blue-300 rounded p-2.5 text-xs md:text-sm space-y-1.5">
                        <div className="text-slate-950 font-bold leading-relaxed">
                          {pt.marathiMeansOfVerification}
                        </div>
                        {pt.meansOfVerification && (
                          <div className="text-xs font-bold text-slate-700">
                            <span>Toolkit MOV:</span> {pt.meansOfVerification}
                          </div>
                        )}
                        <div className="text-xs font-mono font-extrabold text-blue-900 pt-0.5">
                          तपासणी पद्धत: {pt.assessmentMethod} — {pt.marathiAssessmentMethod}
                        </div>
                      </div>
                    </td>

                    {/* 6. स्थिती (Status) + Upload Controls (no-print) */}
                    <td className="py-3.5 px-3 align-top">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs md:text-sm font-extrabold">
                          {completed ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-800">
                              ✓ पूर्ण ({ptFiles.length}{' '}
                              {ptFiles.length === 1 ? 'file' : 'files'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-800">
                              ○ राहिलेला (बाकी)
                            </span>
                          )}
                          {ptLocked && (
                            <span className="no-print inline-flex items-center gap-1 px-2 py-0.5 text-xs font-extrabold bg-amber-100 text-amber-950 border border-amber-300 rounded">
                              <Lock className="w-3 h-3" />
                              <span>मुद्दा लॉक</span>
                            </span>
                          )}
                        </div>

                        <div className="no-print space-y-2">
                        {ptLocked ? (
                          <div className="px-2.5 py-1.5 text-xs font-extrabold text-amber-950 bg-amber-50 border border-amber-300 rounded inline-flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            <span>हा मुद्दा लॉक आहे (अपलोड बंद)</span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <label
                              htmlFor={`cover-upload-${pt.id}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer transition-colors whitespace-nowrap shrink-0"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>PDF / Photo</span>
                              <input
                                id={`cover-upload-${pt.id}`}
                                type="file"
                                accept="application/pdf,image/jpeg,image/png"
                                multiple
                                className="sr-only"
                                onChange={(e) => {
                                  const picked = normalizeSelectedFiles(e.target.files);
                                  e.target.value = '';
                                  if (picked.length > 0) {
                                    onUploadFilesForPoint(pt, picked);
                                  }
                                }}
                              />
                            </label>

                            {/* Mobile & PC Camera Capture Button */}
                            <label
                              htmlFor={`cover-camera-${pt.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded cursor-pointer transition-colors whitespace-nowrap shrink-0"
                              title="Capture photo directly from Mobile Camera"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>कॅमेरा</span>
                              <input
                                id={`cover-camera-${pt.id}`}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="sr-only"
                                onChange={(e) => {
                                  const picked = normalizeSelectedFiles(e.target.files);
                                  e.target.value = '';
                                  if (picked.length > 0) {
                                    onUploadFilesForPoint(pt, picked);
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => onQuickSampleForPoint(pt, 'pdf')}
                              className="px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              title="Attach sample 2026 PDF evidence"
                            >
                              + Sample PDF
                            </button>
                          </div>
                        )}

                        {uploadProgress && uploadProgress.pointId === pt.id && (
                          <div className="bg-blue-50 border border-blue-300 rounded p-2 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-blue-950">
                              <span className="inline-flex items-center gap-1 truncate">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700 shrink-0" />
                                <span className="truncate">{uploadProgress.currentFileName}</span>
                              </span>
                              <span className="font-mono tabular-nums shrink-0">
                                {uploadProgress.completedFiles}/{uploadProgress.totalFiles} ({uploadProgress.percent}%)
                              </span>
                            </div>
                            <div
                              role="progressbar"
                              aria-valuenow={uploadProgress.percent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label="Upload progress"
                              className="w-full h-2 bg-blue-200 rounded-full overflow-hidden"
                            >
                              <div
                                className="h-full bg-blue-700 transition-all duration-200"
                                style={{ width: `${Math.max(4, uploadProgress.percent)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {ptFiles.length > 0 && (
                          <div className="space-y-1 pt-1">
                            {ptFiles.map((file) => {
                              const fileLocked = ptLocked || Boolean(lockedFileIds[file.id]);
                              return (
                                <div
                                  key={file.id}
                                  className="flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onPreviewSingleFile(file, pt)}
                                    className="flex items-center gap-1.5 text-left text-blue-700 hover:underline truncate cursor-pointer"
                                  >
                                    {file.mimeType === 'application/pdf' ? (
                                      <FileText className="w-3.5 h-3.5 shrink-0 text-red-600" />
                                    ) : (
                                      <ImageIcon className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                                    )}
                                    <span className="truncate max-w-[120px]">{file.name}</span>
                                  </button>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {onToggleFileLock && (
                                      <button
                                        type="button"
                                        disabled={ptLocked}
                                        onClick={() =>
                                          onToggleFileLock(file.id, !Boolean(lockedFileIds[file.id]))
                                        }
                                        aria-label={
                                          fileLocked
                                            ? `Unlock ${file.name}`
                                            : `Lock ${file.name}`
                                        }
                                        className={`shrink-0 cursor-pointer disabled:opacity-60 ${
                                          fileLocked
                                            ? 'text-amber-700 hover:text-amber-900'
                                            : 'text-slate-500 hover:text-slate-900'
                                        }`}
                                        title={fileLocked ? 'फाईल लॉक आहे' : 'फाईल लॉक करा'}
                                      >
                                        {fileLocked ? (
                                          <Lock className="w-3.5 h-3.5" />
                                        ) : (
                                          <Unlock className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => void downloadEvidenceFile(file)}
                                      className="text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
                                      title={`Download ${file.name}`}
                                      aria-label={`Download ${file.name}`}
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </button>
                                    {onRequestSafeDeleteFile && !fileLocked && (
                                      <button
                                        type="button"
                                        onClick={() => onRequestSafeDeleteFile(file, pt)}
                                        aria-label={`Delete ${file.name}`}
                                        className="text-slate-500 hover:text-red-600 shrink-0 cursor-pointer"
                                        title="सुरक्षित डिलीट (Safe Delete)"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
