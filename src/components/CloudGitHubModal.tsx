import React, { useState } from 'react';
import {
  X,
  Download,
  Upload,
  Github,
  FolderSync,
  CheckCircle2,
  Trash2,
  HardDrive,
  Copy,
  ExternalLink,
  Code2,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import { NqasProgressStats, generateGitHubRepoReadme } from '../utils/nqasLogic';
import { CloudSyncConfig, loadCloudConfig, saveCloudConfig } from '../utils/storageService';
import {
  getDirectGoogleDriveAppsScriptCode,
  uploadToGoogleDriveDirect,
} from '../utils/directDriveService';

interface CloudGitHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: NqasMisalRecord[];
  filesByPoint: Record<string, EvidenceFile[]>;
  stats: NqasProgressStats;
  onImportArchive: (filesByPoint: Record<string, EvidenceFile[]>) => Promise<void>;
  onResetAllEvidence: () => Promise<void>;
  onConfigUpdated?: (config: CloudSyncConfig) => void;
  onSyncAllToDrive?: () => Promise<void>;
}

export const CloudGitHubModal: React.FC<CloudGitHubModalProps> = ({
  isOpen,
  onClose,
  records,
  filesByPoint,
  stats,
  onImportArchive,
  onResetAllEvidence,
  onConfigUpdated,
  onSyncAllToDrive,
}) => {
  const [config, setConfig] = useState<CloudSyncConfig>(() => loadCloudConfig());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [isBatchSyncing, setIsBatchSyncing] = useState(false);

  if (!isOpen) return null;

  const totalUploadedFiles = (Object.values(filesByPoint) as EvidenceFile[][]).reduce(
    (acc, arr) => acc + arr.length,
    0
  );

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CloudSyncConfig = {
      ...config,
      lastSyncedAt: new Date().toISOString(),
    };
    setConfig(updated);
    saveCloudConfig(updated);
    if (onConfigUpdated) {
      onConfigUpdated(updated);
    }
    setStatusMsg(
      'Direct Google Drive (No Firebase) & GitHub settings saved for Year 2026.'
    );
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(getDirectGoogleDriveAppsScriptCode());
      setStatusMsg(
        'Copied Google Apps Script (Code.gs) to clipboard! Paste it at script.google.com to upload directly to Google Drive without Firebase.'
      );
    } catch {
      setStatusMsg('Select and copy the script code from the box below.');
    }
  };

  const handleBatchSyncAllToDrive = async () => {
    setIsBatchSyncing(true);
    try {
      if (onSyncAllToDrive) {
        await onSyncAllToDrive();
      } else {
        const allPoints = records.flatMap((r) => r.points);
        for (const pt of allPoints) {
          const list = filesByPoint[pt.id] || [];
          for (const f of list) {
            await uploadToGoogleDriveDirect({
              appsScriptUrl: config.googleAppsScriptUrl,
              googleDriveFolderUrl: config.googleDriveFolderUrl,
              fileName: `NQAS2026_${pt.recordNo.replace(/\s+/g, '_')}_${pt.rrNo}_${f.name}`,
              mimeType: f.mimeType,
              dataUrl: f.dataUrl,
              recordNo: pt.recordNo,
              rrNo: pt.rrNo,
            });
          }
        }
      }
      const updated: CloudSyncConfig = {
        ...config,
        lastSyncedAt: new Date().toISOString(),
      };
      setConfig(updated);
      saveCloudConfig(updated);
      if (onConfigUpdated) onConfigUpdated(updated);
      setStatusMsg(
        `Synced ${totalUploadedFiles} NQAS 2026 evidence file(s) directly to Google Drive workflow (No Firebase).`
      );
    } finally {
      setIsBatchSyncing(false);
    }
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
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NQAS_2026_PHC_Bhada_Full_Backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(
      'Full 2026 NQAS Evidence Backup JSON downloaded (ready for direct Google Drive or GitHub upload).'
    );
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
    setStatusMsg(
      'GitHub Repository README.md with 2026 NQAS progress table downloaded.'
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.filesByPoint === 'object') {
        await onImportArchive(parsed.filesByPoint);
        setStatusMsg('Successfully restored 2026 NQAS evidence archive from Google Drive / local backup.');
      } else {
        setStatusMsg('Invalid backup file format.');
      }
    } catch {
      setStatusMsg('Failed to parse backup JSON file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-3 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-github-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 md:px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2
              id="cloud-github-modal-title"
              className="text-sm md:text-base font-bold text-slate-900"
            >
              Direct Google Drive Upload (No Firebase) &amp; GitHub Sync — वर्ष २०२६
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Firebase प्रोजेक्टशिवाय थेट Google Drive वर PDF, फोटो व एकत्रित PDF सेव्ह, प्रिव्ह्यू आणि डाउनलोड करा (Mobile &amp; PC)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Direct Google Drive and GitHub Modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 md:p-6 overflow-y-auto space-y-5">
          {statusMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Direct Google Drive Highlight Banner (No Firebase) */}
          <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-blue-700 shrink-0" />
                <h3 className="text-xs md:text-sm font-bold text-blue-950">
                  थेट Google Drive अपलोड (Zero Firebase · Direct Drive Folder &amp; Apps Script Bridge)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={config.googleDriveFolderUrl || 'https://drive.google.com/drive/my-drive'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-blue-300 rounded-md transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Google Drive Folder</span>
                </a>
                <button
                  type="button"
                  disabled={isBatchSyncing}
                  onClick={handleBatchSyncAllToDrive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>
                    {isBatchSyncing
                      ? 'Syncing to Drive...'
                      : `Sync All Files to Drive (${totalUploadedFiles})`}
                  </span>
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              <strong>Mobile &amp; PC Direct Drive Workflow:</strong> On mobile phones, tap{' '}
              <strong>&ldquo;Drive वर सेव्ह करा&rdquo;</strong> on any point or Combined PDF to share directly to the{' '}
              <strong>Google Drive App</strong> or download directly into your Drive folder. For 1-click automatic background uploads to{' '}
              <code className="font-mono text-blue-900">phbhada@gmail.com</code> Drive without any Firebase project, paste a 30-second Google Apps Script Web App URL below.
            </p>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setShowScriptCode((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:underline cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>
                  {showScriptCode
                    ? 'Hide Direct Google Drive Script (Code.gs)'
                    : 'View / Copy Free 30-Second Google Apps Script (No Firebase Required)'}
                </span>
              </button>
              {showScriptCode && (
                <button
                  type="button"
                  onClick={handleCopyAppsScript}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-blue-800 bg-white border border-blue-300 rounded hover:bg-blue-50 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Script</span>
                </button>
              )}
            </div>

            {showScriptCode && (
              <pre className="p-3 bg-slate-900 text-slate-100 rounded text-[11px] font-mono overflow-x-auto max-h-52">
                {getDirectGoogleDriveAppsScriptCode()}
              </pre>
            )}
          </div>

          {/* Direct Drive & GitHub Form */}
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="drive-folder-url"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Google Drive Folder Link (थेट Google Drive फोल्डर लिंक)
                </label>
                <input
                  id="drive-folder-url"
                  type="url"
                  value={config.googleDriveFolderUrl}
                  onChange={(e) =>
                    setConfig({ ...config, googleDriveFolderUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="https://drive.google.com/drive/folders/..."
                />
              </div>

              <div>
                <label
                  htmlFor="apps-script-url"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Direct Google Drive Web App URL (Optional · No Firebase)
                </label>
                <input
                  id="apps-script-url"
                  type="url"
                  value={config.googleAppsScriptUrl}
                  onChange={(e) =>
                    setConfig({ ...config, googleAppsScriptUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="https://script.google.com/macros/s/.../exec"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <label
                  htmlFor="github-repo-url"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  GitHub Repository URL
                </label>
                <input
                  id="github-repo-url"
                  type="url"
                  value={config.githubRepoUrl}
                  onChange={(e) =>
                    setConfig({ ...config, githubRepoUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="https://github.com/phc-bhada/nqas-2026"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-4 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoUploadToDrive}
                  onChange={(e) =>
                    setConfig({ ...config, autoUploadToDrive: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                <span>
                  Auto-sync every uploaded PDF &amp; Photo to Google Drive (स्वयंचलित Drive सेव्ह)
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                {config.lastSyncedAt
                  ? `Last Drive Sync: ${new Date(config.lastSyncedAt).toLocaleString()}`
                  : 'Ready for direct Google Drive & local IndexedDB storage'}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
              >
                <FolderSync className="w-4 h-4" />
                <span>Save Google Drive &amp; GitHub Settings</span>
              </button>
            </div>
          </form>

          {/* Export / Import Actions for Drive & GitHub */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleDownloadJsonArchive}
              className="flex flex-col items-start p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 font-bold text-xs text-blue-800 mb-1">
                <Download className="w-4 h-4" />
                <span>Download Drive Archive (.json)</span>
              </div>
              <p className="text-xs text-slate-600">
                Save all uploaded PDFs, photos, and 279 point statuses into one portable file for Google Drive.
              </p>
            </button>

            <button
              type="button"
              onClick={handleDownloadReadme}
              className="flex flex-col items-start p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900 mb-1">
                <Github className="w-4 h-4" />
                <span>Export GitHub README.md</span>
              </div>
              <p className="text-xs text-slate-600">
                Generate a Markdown report of completed vs. remaining points (राहिलेले मुद्दे) for GitHub.
              </p>
            </button>

            <label className="flex flex-col items-start p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer">
              <div className="flex items-center gap-2 font-bold text-xs text-emerald-800 mb-1">
                <Upload className="w-4 h-4" />
                <span>Load from Google Drive (.json)</span>
              </div>
              <p className="text-xs text-slate-600">
                Restore an NQAS 2026 archive downloaded from your Google Drive folder on Mobile or PC.
              </p>
              <input
                type="file"
                accept="application/json"
                className="sr-only"
                onChange={handleImportFile}
              />
            </label>
          </div>

          {/* Destructive Operation Confirmation Section */}
          <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-slate-900">Reset Uploaded Evidence</h4>
              <p className="text-xs text-slate-600">
                Clear all uploaded PDFs and photos from local browser storage.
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
                <span className="text-xs font-semibold text-red-700">
                  Confirm delete all files?
                </span>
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
