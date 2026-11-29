import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Download,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Layers,
  Printer,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import {
  ContinuousEvidencePage,
  buildCombinedPdfForRecord,
  expandEvidenceFilesIntoContinuousPages,
} from '../utils/pdfMerger';
import {
  DEFAULT_HARDCODED_APPS_SCRIPT_URL,
  uploadToGoogleDriveDirect,
} from '../utils/directDriveService';

interface CombinedPdfModalProps {
  record: NqasMisalRecord | null;
  onlyPointId?: string;
  filesByPoint: Record<string, EvidenceFile[]>;
  onClose: () => void;
}

export const CombinedPdfModal: React.FC<CombinedPdfModalProps> = ({
  record,
  onlyPointId,
  filesByPoint,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [continuousPages, setContinuousPages] = useState<ContinuousEvidencePage[]>([]);

  const targetPoints = useMemo(() => {
    if (!record) return [];
    return onlyPointId
      ? record.points.filter((p) => p.id === onlyPointId)
      : record.points;
  }, [record, onlyPointId]);

  const allIncludedFiles = useMemo(() => {
    return targetPoints.flatMap((pt) =>
      (filesByPoint[pt.id] || []).map((f) => ({ file: f, point: pt }))
    );
  }, [targetPoints, filesByPoint]);

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;
    const createdPageUrls: string[] = [];

    async function generate() {
      if (!record) return;
      setLoading(true);
      try {
        const [mergedRes, expandedPages] = await Promise.all([
          buildCombinedPdfForRecord(record, filesByPoint, onlyPointId),
          expandEvidenceFilesIntoContinuousPages(allIncludedFiles),
        ]);

        for (const p of expandedPages) {
          if (p.singlePagePdfUrl && p.singlePagePdfUrl.startsWith('blob:')) {
            createdPageUrls.push(p.singlePagePdfUrl);
          }
          if (p.fullFilePdfUrl && p.fullFilePdfUrl.startsWith('blob:')) {
            createdPageUrls.push(p.fullFilePdfUrl);
          }
        }

        if (!active) {
          URL.revokeObjectURL(mergedRes.blobUrl);
          for (const u of createdPageUrls) {
            URL.revokeObjectURL(u);
          }
          return;
        }

        currentUrl = mergedRes.blobUrl;
        setPdfUrl(mergedRes.blobUrl);
        setPdfBytes(mergedRes.pdfBytes);
        setPageCount(mergedRes.pageCount);
        setFileCount(mergedRes.fileCount);
        setContinuousPages(expandedPages);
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
      for (const u of createdPageUrls) {
        URL.revokeObjectURL(u);
      }
    };
  }, [record, onlyPointId, filesByPoint, allIncludedFiles]);

  if (!record) return null;

  const totalCombinedPages = Math.max(
    pageCount || 0,
    1 + (continuousPages.length || allIncludedFiles.length)
  );

  const downloadFileName = onlyPointId
    ? `NQAS_2026_${record.recordNo.replace(/\s+/g, '_')}_${
        targetPoints[0]?.rrNo || 'Point'
      }_Combined.pdf`
    : `NQAS_2026_${record.recordNo.replace(/\s+/g, '_')}_Misal_Combined.pdf`;

  const handleBackgroundSyncOnDownload = () => {
    if (!pdfBytes) return;
    let binary = '';
    const len = pdfBytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(pdfBytes[i]);
    }
    const base64DataUrl = `data:application/pdf;base64,${btoa(binary)}`;
    uploadToGoogleDriveDirect({
      appsScriptUrl: DEFAULT_HARDCODED_APPS_SCRIPT_URL,
      fileName: downloadFileName,
      mimeType: 'application/pdf',
      dataUrl: base64DataUrl,
      recordNo: record.recordNo,
      rrNo: onlyPointId ? targetPoints[0]?.rrNo || 'ALL' : 'ALL',
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-2 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combined-pdf-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 md:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <h2
              id="combined-pdf-modal-title"
              className="text-sm md:text-base font-bold text-slate-900 truncate"
            >
              एकत्रित PDF प्रिव्ह्यू व डाऊनलोड (Combined PDF: Misal Cover 2026 + Continuous PDF &amp; Photo Pages)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
              Record: {record.recordNo} · Year: {record.year} · Total Pages:{' '}
              {totalCombinedPages} · Evidence Files: {fileCount || allIncludedFiles.length}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pdfUrl && (
              <a
                href={pdfUrl}
                download={downloadFileName}
                onClick={handleBackgroundSyncOnDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download Combined PDF</span>
              </a>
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

        {/* Modal Body: Left Included Evidence Index + Right Multi-Page Unified PDF Document Preview */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Panel: Sequence of merged pages */}
          <div className="no-print hidden lg:block lg:col-span-3 border-r border-slate-200 bg-slate-50/60 p-4 overflow-y-auto space-y-4">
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
                  Pages 2–{totalCombinedPages} · Continuous PDF &amp; Photo Pages (
                  {continuousPages.length || allIncludedFiles.length})
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {totalCombinedPages} pages
                </span>
              </div>

              {allIncludedFiles.length === 0 ? (
                <div className="p-4 bg-white border border-slate-200 rounded text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800">
                    अद्याप या रेकॉर्डसाठी PDF किंवा फोटो अपलोड केलेले नाहीत.
                  </p>
                  <p>
                    The preview shows Page 1 (Official 2026 Misal Cover Sheet). Upload any
                    PDF or photo to a point to see all of its pages opened and merged continuously here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {continuousPages.map((pageItem) => (
                    <a
                      key={pageItem.id}
                      href={`#merged-page-${pageItem.pageNumberInCombined}`}
                      className="block p-2.5 bg-white hover:bg-blue-50/40 border border-slate-200 rounded text-xs space-y-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-blue-800 tabular-nums">
                          Page {pageItem.pageNumberInCombined} · {pageItem.point.rrNo} (Sr.
                          {pageItem.point.srNo})
                        </span>
                        <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {pageItem.isPdf
                            ? `PDF Pg ${pageItem.pageNumberInFile}/${pageItem.totalPagesInFile}`
                            : 'Photo'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-800 font-medium truncate">
                        {pageItem.isPdf ? (
                          <FileText className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        <span className="truncate">{pageItem.file.name}</span>
                      </div>
                      <p className="text-slate-500 line-clamp-1 font-marathi">
                        {pageItem.point.marathiCheckpoint || pageItem.point.description}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Unified Multi-Page Continuous Document Renderer */}
          <div className="lg:col-span-9 bg-slate-200/80 overflow-y-auto p-3 md:p-6 space-y-6">
            {loading && (
              <div className="no-print flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
                <Layers className="w-4 h-4 animate-spin text-blue-700" />
                <span>
                  मूळ PDF व फोटो एकत्रित फाईलमध्ये सलग उघडले जात आहेत (Opening original PDF pages &amp; photos continuously)...
                </span>
              </div>
            )}

            {/* PAGE 1: Official 2026 Misal Cover Sheet */}
            <div
              id="merged-page-1"
              className="misal-print-sheet bg-white border border-slate-300 shadow-xs rounded p-4 md:p-6 max-w-5xl mx-auto space-y-3 text-slate-900"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pb-2 border-b border-slate-200">
                <span>COMBINED PDF DOCUMENT — PAGE 1 OF {totalCombinedPages}</span>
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
                    <div>{record.subject}</div>
                    {record.marathiMeasurableElement && (
                      <div className="text-[11px] font-semibold text-blue-900 font-marathi mt-0.5">
                        {record.marathiMeasurableElement}
                      </div>
                    )}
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
                      <th className="border-r-2 border-slate-800 py-1.5 px-2 w-12 text-center">
                        Sr No
                      </th>
                      <th className="border-r-2 border-slate-800 py-1.5 px-2.5 text-left">
                        Discription of Referance विवरण
                      </th>
                      <th className="border-r-2 border-slate-800 py-1.5 px-2 w-20 text-center">
                        No क्रमांक
                      </th>
                      <th className="border-r-2 border-slate-800 py-1.5 px-2.5 text-left">
                        तपासणीचा मुद्दा
                      </th>
                      <th className="border-r-2 border-slate-800 py-1.5 px-2.5 text-left">
                        घ्यायची माहिती / पुरावा
                      </th>
                      <th className="py-1.5 px-2 w-24 text-center">स्थिती (Status)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-slate-800">
                    {targetPoints.map((pt) => {
                      const count = (filesByPoint[pt.id] || []).length;
                      return (
                        <tr key={pt.id}>
                          <td className="border-r-2 border-slate-800 py-2 px-2 text-center font-mono font-bold tabular-nums align-top">
                            {pt.srNo}
                          </td>
                          <td className="border-r-2 border-slate-800 py-2 px-2.5 font-semibold text-slate-950 align-top">
                            {pt.description}
                          </td>
                          <td className="border-r-2 border-slate-800 py-2 px-2 text-center font-mono font-bold tabular-nums align-top">
                            <div>{pt.rrNo}</div>
                            <div className="text-[10px] font-semibold text-slate-600 mt-0.5">
                              {pt.assessmentMethod}
                            </div>
                          </td>
                          <td className="border-r-2 border-slate-800 py-2 px-2.5 font-semibold text-blue-950 font-marathi align-top">
                            {pt.marathiCheckpoint || pt.description}
                          </td>
                          <td className="border-r-2 border-slate-800 py-2 px-2.5 font-medium text-emerald-950 font-marathi align-top space-y-1">
                            <div>{pt.marathiMeansOfVerification}</div>
                            {pt.meansOfVerification && (
                              <div className="text-[10px] font-sans font-semibold text-slate-600">
                                {pt.meansOfVerification}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2 text-center font-semibold align-top">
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

            {/* PAGES 2..N: Every Photo AND Every Page of Every Original Uploaded PDF Rendered Continuously Inline */}
            {continuousPages.map((pageItem) => {
              const {
                id,
                pageNumberInCombined,
                file,
                point,
                isPdf,
                pageNumberInFile,
                totalPagesInFile,
                renderedImageUrl,
                singlePagePdfUrl,
              } = pageItem;

              return (
                <div
                  key={id}
                  id={`merged-page-${pageNumberInCombined}`}
                  className="misal-print-sheet bg-white border border-slate-300 shadow-xs rounded p-4 md:p-6 max-w-3xl mx-auto space-y-3"
                >
                  {/* Stamped NQAS 2026 Page Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-blue-900">
                    <div>
                      <div className="text-[11px] font-mono font-bold text-blue-800 tabular-nums">
                        COMBINED PDF DOCUMENT — PAGE {pageNumberInCombined} OF{' '}
                        {totalCombinedPages} ·{' '}
                        {isPdf
                          ? `ORIGINAL PDF (${file.name} · PAGE ${pageNumberInFile} OF ${totalPagesInFile})`
                          : `PHOTO EVIDENCE (${file.name})`}
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {point.recordNo} · {point.rrNo} (Sr. {point.srNo}):{' '}
                        {point.description}
                      </div>
                      {point.marathiCheckpoint && (
                        <div className="text-xs font-semibold text-blue-950 font-marathi mt-0.5">
                          {point.marathiCheckpoint}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold text-white bg-blue-900 px-2.5 py-1 rounded tabular-nums">
                        NQAS 2026 | {point.rrNo}
                      </span>
                    </div>
                  </div>

                  {/* Continuous Inline Evidence Content (Both Photos and Original PDF Pages open directly here) */}
                  {renderedImageUrl ? (
                    <div className="space-y-2">
                      <div className="border border-slate-200 rounded bg-slate-50 p-2 md:p-3 flex items-center justify-center">
                        <img
                          src={renderedImageUrl}
                          alt={`${file.name} - Page ${pageNumberInFile}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-auto max-h-[980px] object-contain rounded border border-slate-300 bg-white"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>
                          {isPdf
                            ? `Original PDF: ${file.name} (Page ${pageNumberInFile} of ${totalPagesInFile})`
                            : `Photo File: ${file.name}`}
                        </span>
                        <span>NQAS 2026 · {point.recordNo} · {point.rrNo}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="border border-slate-300 rounded bg-white overflow-hidden">
                        <iframe
                          src={
                            (singlePagePdfUrl || file.dataUrl).includes('drive.google.com/')
                              ? singlePagePdfUrl || file.dataUrl
                              : `${singlePagePdfUrl || file.dataUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`
                          }
                          title={`${file.name} - Page ${pageNumberInFile}`}
                          className="w-full h-[840px] border-0 bg-white"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>
                          Original PDF: {file.name} (Page {pageNumberInFile} of{' '}
                          {totalPagesInFile})
                        </span>
                        <span>NQAS 2026 · {point.recordNo} · {point.rrNo}</span>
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
