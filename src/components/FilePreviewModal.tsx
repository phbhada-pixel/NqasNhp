import React, { useEffect, useState } from 'react';
import { X, Download, Trash2, Layers } from 'lucide-react';
import { EvidenceFile, NqasReferencePoint } from '../data/nqasData';
import {
  ContinuousEvidencePage,
  expandEvidenceFilesIntoContinuousPages,
} from '../utils/pdfMerger';
import {
  buildDriveImageThumbnailUrl,
  buildDrivePreviewUrl,
  extractDriveFileId,
} from '../utils/directDriveService';
import {
  downloadEvidenceFile,
  resolveAndCacheEvidenceDataUrl,
} from '../utils/storageService';

interface FilePreviewModalProps {
  file: EvidenceFile | null;
  point: NqasReferencePoint | null;
  onClose: () => void;
  onDeleteFile: (fileId: string, pointId: string) => void;
  onOpenCombinedForPoint: (point: NqasReferencePoint) => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  point,
  onClose,
  onDeleteFile,
  onOpenCombinedForPoint,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pages, setPages] = useState<ContinuousEvidencePage[]>([]);
  const [loadingPages, setLoadingPages] = useState(false);
  const [resolvedPhotoUrl, setResolvedPhotoUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    const urlsToRevoke: string[] = [];

    async function loadFilePages() {
      if (!file || !point) {
        setPages([]);
        setResolvedPhotoUrl('');
        return;
      }
      const isPdfFile =
        file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdfFile) {
        if (file.dataUrl && file.dataUrl.startsWith('data:')) {
          setResolvedPhotoUrl(file.dataUrl);
        } else {
          const driveId =
            file.driveFileId || extractDriveFileId(file.remoteUrl || file.dataUrl || file.id);
          const resolved = await resolveAndCacheEvidenceDataUrl(file);
          if (active) {
            setResolvedPhotoUrl(
              resolved || (driveId ? buildDriveImageThumbnailUrl(driveId) : file.dataUrl || '')
            );
          }
        }
        return;
      }

      setLoadingPages(true);
      try {
        const expanded = await expandEvidenceFilesIntoContinuousPages([{ file, point }]);
        for (const p of expanded) {
          if (p.singlePagePdfUrl && p.singlePagePdfUrl.startsWith('blob:')) {
            urlsToRevoke.push(p.singlePagePdfUrl);
          }
          if (p.fullFilePdfUrl && p.fullFilePdfUrl.startsWith('blob:')) {
            urlsToRevoke.push(p.fullFilePdfUrl);
          }
        }
        if (!active) {
          for (const u of urlsToRevoke) URL.revokeObjectURL(u);
          return;
        }
        setPages(expanded);
      } catch {
        if (active) setPages([]);
      } finally {
        if (active) setLoadingPages(false);
      }
    }

    loadFilePages();

    return () => {
      active = false;
      for (const u of urlsToRevoke) {
        URL.revokeObjectURL(u);
      }
    };
  }, [file, point]);

  if (!file || !point) return null;

  const isPdf =
    file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const driveId =
    file.driveFileId || extractDriveFileId(file.remoteUrl || file.dataUrl || file.id);
  const safeFallbackIframeUrl =
    file.dataUrl && file.dataUrl.startsWith('data:')
      ? file.dataUrl
      : driveId
      ? buildDrivePreviewUrl(driveId)
      : file.dataUrl;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-2 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-preview-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl h-[88vh] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 md:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <h2
              id="file-preview-modal-title"
              className="text-sm font-bold text-slate-900 truncate"
            >
              {file.name}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums truncate">
              {point.recordNo} · {point.rrNo} (Sr.{point.srNo}) · {point.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCombinedForPoint(point);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Combined PDF</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadEvidenceFile(file)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onDeleteFile(file.id, point.id);
                  setConfirmDelete(false);
                  onClose();
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
              >
                Confirm Delete
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close File Preview"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-200/80 overflow-y-auto p-3 md:p-6 space-y-4">
          {loadingPages && (
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
              <Layers className="w-4 h-4 animate-spin text-blue-700" />
              <span>Opening PDF pages inline...</span>
            </div>
          )}

          {!isPdf ? (
            <div className="bg-white border border-slate-300 rounded p-4 flex items-center justify-center max-w-3xl mx-auto">
              <img
                src={resolvedPhotoUrl || file.dataUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain bg-white rounded"
              />
            </div>
          ) : pages.length > 0 ? (
            pages.map((p) => {
              const rawFrameSrc = p.singlePagePdfUrl || safeFallbackIframeUrl || '';
              const frameSrc = rawFrameSrc.includes('drive.google.com/')
                ? rawFrameSrc
                : `${rawFrameSrc}#toolbar=0&navpanes=0&view=FitH`;
              return (
                <div
                  key={p.id}
                  className="bg-white border border-slate-300 rounded p-3 md:p-4 max-w-3xl mx-auto space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-600 border-b border-slate-200 pb-2">
                    <span>
                      {file.name} — Page {p.pageNumberInFile} of {p.totalPagesInFile}
                    </span>
                    <span>
                      {point.recordNo} · {point.rrNo}
                    </span>
                  </div>
                  {p.renderedImageUrl ? (
                    <img
                      src={p.renderedImageUrl}
                      alt={`${file.name} - Page ${p.pageNumberInFile}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain rounded border border-slate-200 bg-white"
                    />
                  ) : (
                    <iframe
                      src={frameSrc}
                      title={`${file.name} - Page ${p.pageNumberInFile}`}
                      className="w-full h-[800px] border border-slate-300 bg-white rounded"
                    />
                  )}
                </div>
              );
            })
          ) : loadingPages ? (
            <div className="bg-white border border-slate-300 rounded p-8 max-w-3xl mx-auto text-center text-sm font-semibold text-slate-700">
              Loading PDF preview...
            </div>
          ) : safeFallbackIframeUrl ? (
            <iframe
              src={safeFallbackIframeUrl}
              title={file.name}
              className="w-full h-full min-h-[75vh] border border-slate-300 bg-white rounded"
            />
          ) : (
            <div className="bg-white border border-slate-300 rounded p-8 max-w-3xl mx-auto text-center text-sm font-semibold text-slate-700">
              Preview unavailable. Please use Download to open this file.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
