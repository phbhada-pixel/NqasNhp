import React, { useState } from 'react';
import { X, Download, Upload, Github, FolderSync, CheckCircle2, Trash2 } from 'lucide-react';
import { EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import { NqasProgressStats, generateGitHubRepoReadme } from '../utils/nqasLogic';
import { CloudSyncConfig, loadCloudConfig, saveCloudConfig } from '../utils/storageService';

interface CloudGitHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: NqasMisalRecord[];
  filesByPoint: Record<string, EvidenceFile[]>;
  stats: NqasProgressStats;
  onImportArchive: (filesByPoint: Record<string, EvidenceFile[]>) => Promise<void>;
  onResetAllEvidence: () => Promise<void>;
}

export const CloudGitHubModal: React.FC<CloudGitHubModalProps> = ({
  isOpen,
  onClose,
  records,
  filesByPoint,
  stats,
  onImportArchive,
  onResetAllEvidence,
}) => {
  const [config, setConfig] = useState<CloudSyncConfig>(() => loadCloudConfig());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CloudSyncConfig = {
      ...config,
      lastSyncedAt: new Date().toISOString(),
    };
    setConfig(updated);
    saveCloudConfig(updated);
    setStatusMsg('GitHub & Cloud Drive workspace configuration saved and synced for Year 2026.');
  };

  const handleDownloadJsonArchive = () => {
    const payload = {
      project: 'NQAS 2026 Misal Cover & Evidence Manager - PHC Bhada',
      year: '2026',
      exportedAt: new Date().toISOString(),
      stats,
      records,
      filesByPoint,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NQAS_2026_PHC_Bhada_Full_Backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Full 2026 NQAS Evidence Backup JSON downloaded (ready for GitHub or Google Drive upload).');
  };

  const handleDownloadReadme = () => {
    const md = generateGitHubRepoReadme(stats);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('GitHub Repository README.md with 2026 NQAS progress table downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.filesByPoint === 'object') {
        await onImportArchive(parsed.filesByPoint);
        setStatusMsg('Successfully restored 2026 NQAS evidence archive.');
      } else {
        setStatusMsg('Invalid backup file format.');
      }
    } catch {
      setStatusMsg('Failed to parse backup JSON file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-github-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 id="cloud-github-modal-title" className="text-base font-bold text-slate-900">
              GitHub Project & Cloud Drive Backup Manager (वर्ष २०२६)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Export your complete 2026 NQAS project for GitHub or Google Drive, restore from backup, or configure repository sync
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close GitHub and Backup Modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {statusMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Export / Import Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleDownloadJsonArchive}
              className="flex flex-col items-start p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 font-bold text-xs text-blue-800 mb-1">
                <Download className="w-4 h-4" />
                <span>Download 2026 Archive (.json)</span>
              </div>
              <p className="text-xs text-slate-600">
                Save all uploaded PDFs, photos, and 286 point statuses into a portable file for Google Drive or GitHub.
              </p>
            </button>

            <button
              type="button"
              onClick={handleDownloadReadme}
              className="flex flex-col items-start p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900 mb-1">
                <Github className="w-4 h-4" />
                <span>Export GitHub README.md</span>
              </div>
              <p className="text-xs text-slate-600">
                Generate a complete Markdown report of completed vs. remaining points (राहिलेले मुद्दे) for your GitHub repository.
              </p>
            </button>

            <label className="flex flex-col items-start p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer">
              <div className="flex items-center gap-2 font-bold text-xs text-emerald-800 mb-1">
                <Upload className="w-4 h-4" />
                <span>Restore Backup (.json)</span>
              </div>
              <p className="text-xs text-slate-600">
                Load a previously saved NQAS 2026 archive from your computer or downloaded Google Drive folder.
              </p>
              <input
                type="file"
                accept="application/json"
                className="sr-only"
                onChange={handleImportFile}
              />
            </label>
          </div>

          {/* GitHub & Cloud Folder Configuration Form */}
          <form onSubmit={handleSaveConfig} className="space-y-4 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-bold text-slate-900">
              GitHub Repository & Cloud Drive Reference Links
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="github-repo-url" className="block text-xs font-semibold text-slate-700 mb-1">
                  GitHub Repository URL
                </label>
                <input
                  id="github-repo-url"
                  type="url"
                  value={config.githubRepoUrl}
                  onChange={(e) => setConfig({ ...config, githubRepoUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="https://github.com/phc-bhada/nqas-2026"
                />
              </div>
              <div>
                <label htmlFor="drive-folder-url" className="block text-xs font-semibold text-slate-700 mb-1">
                  Shared Drive Archive Folder Link
                </label>
                <input
                  id="drive-folder-url"
                  type="url"
                  value={config.googleDriveFolderUrl}
                  onChange={(e) => setConfig({ ...config, googleDriveFolderUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="https://drive.google.com/drive/folders/..."
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                {config.lastSyncedAt
                  ? `Last saved: ${new Date(config.lastSyncedAt).toLocaleString()}`
                  : 'All files persisted locally in browser IndexedDB'}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
              >
                <FolderSync className="w-4 h-4" />
                <span>Save Repository Settings</span>
              </button>
            </div>
          </form>

          {/* Destructive Operation Confirmation Section */}
          <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-900">Reset Uploaded Evidence</h4>
              <p className="text-xs text-slate-600">
                Clear all uploaded PDFs and photos from local storage.
              </p>
            </div>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Evidence</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-red-700">Confirm delete all files?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await onResetAllEvidence();
                    setConfirmClear(false);
                    setStatusMsg('All uploaded evidence files have been cleared.');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
