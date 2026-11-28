import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Layers,
  Printer,
  HardDrive,
  ExternalLink,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import { buildCombinedPdfForRecord } from '../utils/pdfMerger';
import {
  buildAccountAwareDriveUrl,
  hasLiveGoogleDriveConnection,
  uploadToGoogleDriveDirect,
} from '../utils/directDriveService';

interface CombinedPdfModalProps {
  record: NqasMisalRecord | null;
  onlyPointId?: string;
  filesByPoint: Record<string, EvidenceFile[]>;
  appsScriptUrl?: string;
  googleAccessToken?: string;
  googleDriveFolderUrl?: string;
  googleDriveFolderId?: string;
  targetDriveEmail?: string;
  onOpenDriveSetup?: () => void;
  onClose: () => void;
}

export const CombinedPdfModal: React.FC<CombinedPdfModalProps> = ({
  record,
  onlyPointId,
  filesByPoint,
  appsScriptUrl = '',
  googleAccessToken = '',
  googleDriveFolderUrl = 'https://drive.google.com/drive/my-drive',
  googleDriveFolderId = '',
  targetDriveEmail = 'nhpbhada@gmail.com',
  onOpenDriveSetup,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [driveStatus, setDriveStatus] = useState<{
    ok: boolean;
    message: string;
    viewUrl?: string;
  } | null>(null);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;

    async function generate() {
      if (!record) return;
      setLoading(true);
      setDriveStatus(null);
      try {
        const res = await buildCombinedPdfForRecord(record, filesByPoint, onlyPointId);
        if (!active) {
          URL.revokeObjectURL(res.blobUrl);
          return;
        }
        currentUrl = res.blobUrl;
        setPdfUrl(res.blobUrl);
        setPdfBytes(res.pdfBytes);
        setPageCount(res.pageCount);
        setFileCount(res.fileCount);
      } catch (err) {
        console.error('Error generating combined PDF:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    generate();

    return () => {
      active = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [record, onlyPointId, filesByPoint]);

  if (!record) return null;

  const targetPoints = onlyPointId
    ? record.points.filter((p) => p.id === onlyPointId)
    : record.points;

  const allIncludedFiles = targetPoints.flatMap((pt) =>
    (filesByPoint[pt.id] || []).map((f) => ({ file: f, point: pt }))
  );

  const downloadFileName = onlyPointId
    ? `NQAS_2026_${record.recordNo.replace(/\s+/g, '_')}_${
        targetPoints[0]?.rrNo || 'Point'
      }_Combined.pdf`
    : `NQAS_2026_${record.recordNo.replace(/\s+/g, '_')}_Misal_Combined.pdf`;

  const handleSaveCombinedToDrive = async () => {
    if (!pdfBytes || !pdfUrl) return;
    setIsUploadingDrive(true);
    const accountDriveUrl = buildAccountAwareDriveUrl(
      googleDriveFolderUrl,
      targetDriveEmail
    );
    try {
      // 1. Convert Uint8Array to base64 dataUrl
      let binary = '';
      const len = pdfBytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(pdfBytes[i]);
      }
      const base64DataUrl = `data:application/pdf;base64,${btoa(binary)}`;

      // 2. If Apps Script Direct Drive Bridge or Drive Access Token is configured, upload straight to nhpbhada@gmail.com Drive
      if (
        hasLiveGoogleDriveConnection({
          googleAppsScriptUrl: appsScriptUrl,
          googleAccessToken,
        })
      ) {
        const res = await uploadToGoogleDriveDirect({
          appsScriptUrl,
          googleAccessToken,
          googleDriveFolderUrl,
          googleDriveFolderId,
          targetDriveEmail,
          fileName: downloadFileName,
          mimeType: 'application/pdf',
          dataUrl: base64DataUrl,
          recordNo: record.recordNo,
          rrNo: onlyPointId ? targetPoints[0]?.rrNo || 'ALL' : 'ALL',
        });
        setDriveStatus({
          ok: res.success,
          message: res.message,
          viewUrl: res.driveViewUrl || accountDriveUrl,
        });
        return;
      }

      // 3. On mobile devices supporting Web Share API with files, invoke native "Save to Drive" app sheet
      const isMobileViewport =
        typeof window !== 'undefined' && window.innerWidth < 768;
      if (isMobileViewport && typeof navigator !== 'undefined' && navigator.share) {
        try {
          const pdfFile = new File([new Uint8Array(pdfBytes)], downloadFileName, {
            type: 'application/pdf',
          });
          if (!navigator.canShare || navigator.canShare({ files: [pdfFile] })) {
            await navigator.share({
              title: downloadFileName,
              text: `NQAS 2026 Combined Misal Cover & Evidence PDF (${record.recordNo})`,
              files: [pdfFile],
            });
            setDriveStatus({
              ok: true,
              message: `Shared "${downloadFileName}" directly to Google Drive App.`,
              viewUrl: accountDriveUrl,
            });
            return;
          }
        } catch {
          // Proceed to setup prompt
        }
      }

      // 4. Not connected yet: prompt user to connect the 30-second Drive bridge for nhpbhada@gmail.com
      setDriveStatus({
        ok: false,
        message: `${targetDriveEmail || 'nhpbhada@gmail.com'} Google Drive Bridge is not connected yet. Click "Connect Drive Bridge" to paste your 30-second Web App URL or Access Token so Combined PDFs upload directly into Google Drive.`,
        viewUrl: accountDriveUrl,
      });
    } finally {
      setIsUploadingDrive(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-2 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combined-pdf-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 md:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <h2
              id="combined-pdf-modal-title"
              className="text-sm md:text-base font-bold text-slate-900 truncate"
            >
              एकत्रित PDF प्रिव्ह्यू व Google Drive सेव्ह (Combined PDF: Misal Cover 2026 + Evidence)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
              Record: {record.recordNo} · Year: {record.year} · Pages:{' '}
              {pageCount || 1 + allIncludedFiles.length} · Evidence Files:{' '}
              {fileCount || allIncludedFiles.length}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pdfUrl && (
              <>
                <button
                  type="button"
                  disabled={isUploadingDrive}
                  onClick={handleSaveCombinedToDrive}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HardDrive className="w-4 h-4" />
                  <span>
                    {isUploadingDrive
                      ? 'Saving to Drive...'
                      : 'Save to Google Drive (Drive वर सेव्ह)'}
                  </span>
                </button>
                <a
                  href={pdfUrl}
                  download={downloadFileName}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </a>
              </>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print All Pages</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Combined PDF Preview"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Google Drive Status Strip */}
        {driveStatus && (
          <div
            className={`px-4 md:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
              driveStatus.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  driveStatus.ok ? 'text-emerald-700' : 'text-amber-700'
                }`}
              />
              <span>{driveStatus.message}</span>
            </div>
            <div className="flex items-center gap-2">
              {!driveStatus.ok && onOpenDriveSetup && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDriveSetup();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 font-bold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Connect Drive Bridge</span>
                </button>
              )}
              {driveStatus.viewUrl && (
                <a
                  href={driveStatus.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
                >
                  <span>Open in Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Modal Body: Left Included Evidence Index + Right Multi-Page Unified PDF Document Preview */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Panel: Sequence of merged pages */}
          <div className="hidden lg:block lg:col-span-4 border-r border-slate-200 bg-slate-50/60 p-4 overflow-y-auto space-y-4">
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Page 1 · Official 2026 Misal Cover Sheet
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Auto-generated Misal Cover sheet for <strong>{record.recordNo}</strong> (
                {record.subject}) with Year 2026 and live point completion table.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-900">
                  Pages 2–{1 + allIncludedFiles.length} · Merged PDF &amp; Photo Evidence (
                  {allIncludedFiles.length})
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {pageCount || 1 + allIncludedFiles.length} pages
                </span>
              </div>

              {allIncludedFiles.length === 0 ? (
                <div className="p-4 bg-white border border-slate-200 rounded text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800">
                    अद्याप या रेकॉर्डसाठी PDF किंवा फोटो अपलोड केलेले नाहीत.
                  </p>
                  <p>
                    The preview shows Page 1 (Official 2026 Misal Cover Sheet). Upload any
                    PDF or photo to a point to see it automatically merged here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {allIncludedFiles.map(({ file, point }, idx) => (
                    <a
                      key={file.id}
                      href={`#merged-page-${idx + 2}`}
                      className="block p-2.5 bg-white hover:bg-blue-50/40 border border-slate-200 rounded text-xs space-y-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-blue-800 tabular-nums">
                          Page {idx + 2} · {point.rrNo} (Sr.{point.srNo})
                        </span>
                        <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Merged
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-800 font-medium truncate">
                        {file.mimeType === 'application/pdf' ? (
                          <FileText className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        <span className="truncate">{file.name}</span>
                      </div>
                      <p className="text-slate-500 line-clamp-1">{point.description}</p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Unified Multi-Page PDF Document Renderer */}
          <div className="lg:col-span-8 bg-slate-200/80 overflow-y-auto p-3 md:p-6 space-y-6">
            {loading && (
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
                <Layers className="w-4 h-4 animate-spin text-blue-700" />
                <span>Compiling downloadable merged PDF binary...</span>
              </div>
            )}

            {/* PAGE 1: Official 2026 Misal Cover Sheet */}
            <div
              id="merged-page-1"
              className="bg-white border border-slate-300 shadow-xs rounded p-4 md:p-6 max-w-3xl mx-auto space-y-3 text-slate-900"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pb-2 border-b border-slate-200">
                <span>COMBINED PDF DOCUMENT — PAGE 1 OF {1 + allIncludedFiles.length}</span>
                <span>NQAS 2026 · {record.recordNo}</span>
              </div>

              <div className="flex flex-col items-center gap-1 pt-1">
                <div className="border-2 border-slate-800 px-6 py-1 text-center font-bold text-base text-blue-950 underline">
                  MISAL COVER मिसल कव्हर
                </div>
                <div className="border-2 border-slate-800 px-6 py-1 text-center font-bold text-sm text-blue-950 underline">
                  कार्यालय:- {record.officeName}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold text-blue-950">
                <div className="border-2 border-slate-800 px-3 py-1.5">
                  शाखा:- {record.branchName}
                </div>
                <div className="border-2 border-slate-800 px-3 py-1.5 font-mono tabular-nums">
                  वर्ष:- {record.year}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-bold text-blue-950">
                <div className="border-2 border-slate-800 px-2.5 py-1.5">
                  विभाग:- {record.department}
                </div>
                <div className="border-2 border-slate-800 px-2.5 py-1.5 font-mono tabular-nums">
                  फाईल नंबर:- {record.fileNo}
                </div>
                <div className="border-2 border-slate-800 px-2.5 py-1.5 font-mono tabular-nums text-slate-950">
                  रेकॉर्ड नंबर:- {record.recordNo}
                </div>
              </div>

              <div className="border-2 border-slate-800 text-xs">
                <div className="grid grid-cols-12 border-b-2 border-slate-800 bg-slate-50 font-bold text-blue-950 text-center">
                  <div className="col-span-3 py-1.5 border-r-2 border-slate-800">
                    प्रारंभीक दिनांक
                  </div>
                  <div className="col-span-6 py-1.5 border-r-2 border-slate-800">
                    Subject विषय
                  </div>
                  <div className="col-span-3 py-1.5">समाप्ती दिनांक</div>
                </div>
                <div className="grid grid-cols-12 text-center font-bold">
                  <div className="col-span-3 py-2 border-r-2 border-slate-800 font-mono tabular-nums text-blue-950">
                    {record.startDate}
                  </div>
                  <div className="col-span-6 py-2 px-3 border-r-2 border-slate-800 text-left text-slate-950">
                    {record.subject}
                  </div>
                  <div className="col-span-3 py-2 font-mono tabular-nums text-slate-700">
                    {record.endDate}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-2 border-slate-800 text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-blue-950 font-bold border-b-2 border-slate-800">
                      <th className="border-r-2 border-slate-800 py-1.5 px-2 w-14 text-center">
                        Sr No
                      </th>
                      <th className="border-r-2 border-slate-800 py-1.5 px-3 text-left">
                        Discription of Referance विवरण
                      </th>
                      <th className="border-r-2 border-slate-800 py-1.5 px-2 w-24 text-center">
                        No क्रमांक
                      </th>
                      <th className="py-1.5 px-2 w-28 text-center">स्थिती (Status)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-slate-800">
                    {targetPoints.map((pt) => {
                      const count = (filesByPoint[pt.id] || []).length;
                      return (
                        <tr key={pt.id}>
                          <td className="border-r-2 border-slate-800 py-2 px-2 text-center font-mono font-bold tabular-nums">
                            {pt.srNo}
                          </td>
                          <td className="border-r-2 border-slate-800 py-2 px-3 font-semibold">
                            {pt.description}
                          </td>
                          <td className="border-r-2 border-slate-800 py-2 px-2 text-center font-mono font-bold tabular-nums">
                            {pt.rrNo}
                          </td>
                          <td className="py-2 px-2 text-center font-semibold">
                            {count > 0 ? (
                              <span className="text-emerald-700">✓ पूर्ण ({count})</span>
                            ) : (
                              <span className="text-amber-800">○ बाकी</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PAGES 2..N: Each Merged PDF & Photo Evidence Page Rendered Together in One Document Stream */}
            {allIncludedFiles.map(({ file, point }, idx) => {
              const isPdf =
                file.mimeType === 'application/pdf' ||
                file.name.toLowerCase().endsWith('.pdf');

              return (
                <div
                  key={file.id}
                  id={`merged-page-${idx + 2}`}
                  className="bg-white border border-slate-300 shadow-xs rounded p-4 md:p-6 max-w-3xl mx-auto space-y-4"
                >
                  {/* Stamped NQAS 2026 Page Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-blue-900">
                    <div>
                      <div className="text-[11px] font-mono font-bold text-blue-800 tabular-nums">
                        COMBINED PDF DOCUMENT — PAGE {idx + 2} OF{' '}
                        {1 + allIncludedFiles.length} ·{' '}
                        {isPdf ? 'MERGED PDF DOCUMENT' : 'MERGED PHOTO EVIDENCE'}
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {point.recordNo} · {point.rrNo} (Sr. {point.srNo}):{' '}
                        {point.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white bg-blue-900 px-2.5 py-1 rounded tabular-nums">
                        NQAS 2026 | {point.rrNo}
                      </span>
                    </div>
                  </div>

                  {/* Evidence Content Sheet */}
                  {!isPdf ? (
                    <div className="space-y-2">
                      <div className="border border-slate-200 rounded bg-slate-50 p-3 flex items-center justify-center">
                        <img
                          src={file.dataUrl}
                          alt={file.name}
                          referrerPolicy="no-referrer"
                          className="max-h-[460px] w-auto object-contain rounded border border-slate-300 bg-white"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>Photo File: {file.name}</span>
                        <span>Verified for Year 2026</span>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-300 rounded bg-slate-50 p-4 md:p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-3">
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-6 h-6 text-red-600 shrink-0" />
                          <div>
                            <div className="text-sm font-bold text-slate-900">
                              {file.name}
                            </div>
                            <div className="text-xs text-slate-600 font-mono tabular-nums">
                              PDF Evidence Merged into Combined NQAS 2026 Document ·{' '}
                              {Math.max(1, Math.round(file.sizeBytes / 1024))} KB
                            </div>
                          </div>
                        </div>
                        <a
                          href={file.dataUrl}
                          download={file.name}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-blue-200 rounded transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Source PDF</span>
                        </a>
                      </div>

                      <div className="bg-white border border-slate-200 rounded p-4 space-y-2 text-xs text-slate-700">
                        <div className="font-bold text-blue-950">
                          PRIMARY HEALTH CENTRE BHADA — NQAS 2026 COMPLIANCE RECORD
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-slate-600">
                          <div>Record No: {point.recordNo}</div>
                          <div>Reference No: {point.rrNo}</div>
                          <div>Area: {point.areaOfConcern}</div>
                          <div>Audit Year: 2026 (01/04/2026 - 31/03/2027)</div>
                        </div>
                        <p className="pt-1 text-slate-800 font-medium">
                          All pages of <strong>{file.name}</strong> are embedded directly
                          into the downloadable Combined PDF file (
                          <code className="font-mono text-blue-800">{downloadFileName}</code>
                          ).
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
