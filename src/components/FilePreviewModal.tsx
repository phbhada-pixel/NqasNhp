import React from 'react';
import { X, Download, Trash2, Layers, HardDrive, ExternalLink } from 'lucide-react';
import { EvidenceFile, NqasReferencePoint } from '../data/nqasData';

interface FilePreviewModalProps {
  file: EvidenceFile | null;
  point: NqasReferencePoint | null;
  onClose: () => void;
  onDeleteFile: (fileId: string, pointId: string) => void;
  onOpenCombinedForPoint: (point: NqasReferencePoint) => void;
  onSaveFileToDrive?: (file: EvidenceFile, point: NqasReferencePoint) => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  point,
  onClose,
  onDeleteFile,
  onOpenCombinedForPoint,
  onSaveFileToDrive,
}) => {
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  if (!file || !point) return null;

  const isPdf =
    file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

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
            {onSaveFileToDrive && (
              <button
                type="button"
                onClick={() => onSaveFileToDrive(file, point)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Save to Drive (Drive वर सेव्ह)</span>
              </button>
            )}
            {file.remoteUrl && (
              <a
                href={file.remoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in Drive</span>
              </a>
            )}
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
            <a
              href={file.dataUrl}
              download={file.name}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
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

        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-2 md:p-4">
          {isPdf ? (
            <iframe
              src={file.dataUrl}
              title={file.name}
              className="w-full h-full border border-slate-300 bg-white rounded"
            />
          ) : (
            <img
              src={file.dataUrl}
              alt={file.name}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain bg-white border border-slate-300 rounded p-2"
            />
          )}
        </div>
      </div>
    </div>
  );
};
