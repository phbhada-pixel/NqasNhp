import React, { useEffect, useState } from 'react';
import { AlertTriangle, Lock, ShieldAlert, Trash2, X } from 'lucide-react';
import { EvidenceFile, NqasReferencePoint } from '../data/nqasData';
import {
  SAFE_DELETE_CONFIRM_WORD,
  isDeleteConfirmationValid,
} from '../utils/nqasLogic';

interface SafeDeleteModalProps {
  target: { file: EvidenceFile; point: NqasReferencePoint } | null;
  isLocked: boolean;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirmDelete: (fileId: string, pointId: string) => Promise<void> | void;
}

export const SafeDeleteModal: React.FC<SafeDeleteModalProps> = ({
  target,
  isLocked,
  isDeleting = false,
  onCancel,
  onConfirmDelete,
}) => {
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    setIsAcknowledged(false);
    setConfirmText('');
  }, [target?.file.id, target?.point.id]);

  if (!target) return null;

  const canConfirm =
    !isLocked &&
    !isDeleting &&
    isDeleteConfirmationValid(confirmText, isAcknowledged, SAFE_DELETE_CONFIRM_WORD);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    await onConfirmDelete(target.file.id, target.point.id);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safe-delete-modal-title"
    >
      <div className="bg-white border-2 border-red-300 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-red-50 border-b-2 border-red-200">
          <div className="flex items-center gap-2.5 text-red-900">
            <ShieldAlert className="w-6 h-6 text-red-700 shrink-0" />
            <h2 id="safe-delete-modal-title" className="text-base md:text-lg font-extrabold">
              सुरक्षित डिलीट खात्री (Safe Delete Confirmation)
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close Safe Delete Dialog"
            className="p-1.5 text-slate-600 hover:text-slate-950 rounded-md cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-slate-950">
          <div className="bg-slate-50 border-2 border-slate-300 rounded-lg p-3.5 space-y-1">
            <div className="text-xs font-mono font-extrabold text-blue-900">
              {target.point.recordNo} · सब-पॉईंट क्र. {target.point.srNo} ({target.point.rrNo})
            </div>
            <div className="text-sm md:text-base font-extrabold text-slate-950 break-all">
              फाईल: {target.file.name}
            </div>
            <div className="text-xs font-bold text-slate-700 line-clamp-2">
              {target.point.marathiCheckpoint}
            </div>
          </div>

          {isLocked ? (
            <div className="bg-amber-50 border-2 border-amber-400 rounded-lg p-4 flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm md:text-base font-extrabold text-amber-950">
                  ही फाईल किंवा मुद्दा लॉक केलेला आहे (Locked)
                </div>
                <p className="text-sm font-bold text-amber-900">
                  न बदलणारा / लॉक केलेला डेटा डिलीट करता येत नाही. डिलीट करणे खरोखर आवश्यक असल्यास आधी संबंधित फाईल किंवा सब-पॉईंट अनलॉक करा.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="bg-red-50/70 border-2 border-red-200 rounded-lg p-3.5 flex items-start gap-2.5 text-sm font-bold text-red-900">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <span>
                  ही फाईल Google Drive मधून कायमची Trash (डिलीट) केली जाईल. चुकून डिलीट होऊ नये म्हणून खालील दोन्ही अटी पूर्ण करा:
                </span>
              </div>

              <label className="flex items-start gap-3 p-3 bg-slate-50 border-2 border-slate-300 rounded-lg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isAcknowledged}
                  onChange={(e) => setIsAcknowledged(e.target.checked)}
                  disabled={isDeleting}
                  className="mt-1 w-4 h-4 accent-red-700 shrink-0 cursor-pointer"
                />
                <span className="text-sm md:text-base font-extrabold text-slate-900">
                  होय, ही फाईल सुरक्षितपणे डिलीट करायची आहे याची मला पूर्ण खात्री आहे.
                </span>
              </label>

              <div className="space-y-1.5">
                <label
                  htmlFor="safe-delete-confirm-input"
                  className="block text-sm font-extrabold text-slate-900"
                >
                  खात्री करण्यासाठी खाली{' '}
                  <span className="font-mono bg-red-100 text-red-900 px-1.5 py-0.5 rounded border border-red-300">
                    {SAFE_DELETE_CONFIRM_WORD}
                  </span>{' '}
                  टाईप करा:
                </label>
                <input
                  id="safe-delete-confirm-input"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={SAFE_DELETE_CONFIRM_WORD}
                  autoComplete="off"
                  disabled={isDeleting}
                  className="w-full px-3.5 py-2.5 text-base font-mono font-extrabold text-slate-950 bg-white border-2 border-slate-400 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="px-4 py-2 text-sm md:text-base font-extrabold text-slate-800 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 rounded-md cursor-pointer disabled:opacity-50"
            >
              रद्द करा (Cancel)
            </button>
            {!isLocked && (
              <button
                type="submit"
                disabled={!canConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm md:text-base font-extrabold text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'डिलीट होत आहे...' : 'कायमची डिलीट करा'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
