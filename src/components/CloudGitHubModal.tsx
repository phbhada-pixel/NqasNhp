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
  UserPlus,
  Users,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import { NqasProgressStats, generateGitHubRepoReadme } from '../utils/nqasLogic';
import {
  CloudSyncConfig,
  GoogleDriveAccountProfile,
  loadCloudConfig,
  saveCloudConfig,
} from '../utils/storageService';
import {
  buildAccountAwareDriveUrl,
  extractDriveFolderId,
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

  const detectedFolderId =
    config.googleDriveFolderId || extractDriveFolderId(config.googleDriveFolderUrl);

  const accountDriveOpenUrl = buildAccountAwareDriveUrl(
    config.googleDriveFolderUrl,
    config.targetDriveEmail,
    false
  );

  const accountChooserDriveUrl = buildAccountAwareDriveUrl(
    config.googleDriveFolderUrl,
    config.targetDriveEmail,
    true
  );

  const persistAndNotify = (updated: CloudSyncConfig, msg: string) => {
    setConfig(updated);
    saveCloudConfig(updated);
    if (onConfigUpdated) {
      onConfigUpdated(updated);
    }
    setStatusMsg(msg);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const extractedId = extractDriveFolderId(config.googleDriveFolderUrl);
    const updated: CloudSyncConfig = {
      ...config,
      googleDriveFolderId: extractedId || config.googleDriveFolderId,
      lastSyncedAt: new Date().toISOString(),
    };
    persistAndNotify(
      updated,
      `Switched active Google Drive to "${
        updated.targetDriveEmail || updated.targetDriveLabel || 'Custom Google Drive'
      }"${extractedId ? ` (Folder ID: ${extractedId})` : ''}.`
    );
  };

  const handleSaveAsNewDriveProfile = () => {
    const extractedId = extractDriveFolderId(config.googleDriveFolderUrl);
    const newProfile: GoogleDriveAccountProfile = {
      id: `drive_${Date.now()}`,
      label:
        config.targetDriveLabel.trim() ||
        config.targetDriveEmail.trim() ||
        `Google Drive Account ${(config.savedDriveAccounts?.length || 0) + 1}`,
      email: config.targetDriveEmail.trim(),
      folderUrl: config.googleDriveFolderUrl.trim() || 'https://drive.google.com/drive/my-drive',
      folderId: extractedId || config.googleDriveFolderId,
      appsScriptUrl: config.googleAppsScriptUrl.trim(),
    };
    const updated: CloudSyncConfig = {
      ...config,
      googleDriveFolderId: newProfile.folderId,
      savedDriveAccounts: [...(config.savedDriveAccounts || []), newProfile],
      lastSyncedAt: new Date().toISOString(),
    };
    persistAndNotify(
      updated,
      `Added and activated new Google Drive account profile: "${newProfile.label}" (${
        newProfile.email || 'Any Google Account'
      }).`
    );
  };

  const handleSelectSavedProfile = (profile: GoogleDriveAccountProfile) => {
    const updated: CloudSyncConfig = {
      ...config,
      targetDriveLabel: profile.label,
      targetDriveEmail: profile.email,
      googleDriveFolderUrl: profile.folderUrl,
      googleDriveFolderId: profile.folderId || extractDriveFolderId(profile.folderUrl),
      googleAppsScriptUrl: profile.appsScriptUrl,
      lastSyncedAt: new Date().toISOString(),
    };
    persistAndNotify(
      updated,
      `Switched active Google Drive to "${profile.label}"${
        profile.email ? ` (${profile.email})` : ''
      }.`
    );
  };

  const handlePrepareBlankOtherDrive = () => {
    setConfig((prev) => ({
      ...prev,
      targetDriveLabel: `Other Google Drive ${(prev.savedDriveAccounts?.length || 1) + 1}`,
      targetDriveEmail: '',
      googleDriveFolderUrl: '',
      googleDriveFolderId: '',
      googleAppsScriptUrl: '',
    }));
    setStatusMsg(
      'Enter your other Google Drive email, folder link, or Apps Script URL below and click "Save & Use This Google Drive".'
    );
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(
        getDirectGoogleDriveAppsScriptCode(detectedFolderId, config.targetDriveEmail)
      );
      setStatusMsg(
        'Copied Google Apps Script (Code.gs) configured for your selected Google Drive account & folder!'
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
              googleDriveFolderId: detectedFolderId,
              targetDriveEmail: config.targetDriveEmail,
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
      persistAndNotify(
        updated,
        `Synced ${totalUploadedFiles} NQAS 2026 evidence file(s) directly to ${
          config.targetDriveEmail || config.targetDriveLabel || 'your selected Google Drive'
        }.`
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
      targetDriveEmail: config.targetDriveEmail,
      targetDriveFolderUrl: config.googleDriveFolderUrl,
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
      'Full 2026 NQAS Evidence Backup JSON downloaded (ready to upload to any Google Drive account).'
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
        setStatusMsg(
          'Successfully restored 2026 NQAS evidence archive from your Google Drive backup.'
        );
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
              Use Any Google Drive Account (दुसरे Google Drive खाते निवडा / जोडा) — वर्ष २०२६
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Connect any Gmail / Google Drive account or shared Drive folder without Firebase (Mobile &amp; PC)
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

          {/* Multi-Account Google Drive Switcher Strip */}
          <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700 shrink-0" />
                <h3 className="text-xs md:text-sm font-bold text-blue-950">
                  Google Drive Account Switcher (कोणतेही दुसरे Google Drive वापरा)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrepareBlankOtherDrive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-blue-300 rounded-md transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Switch to Other Google Drive</span>
                </button>
                <a
                  href={accountChooserDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors"
                  title="Opens Google Account Chooser so you can sign into a different Gmail account"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Choose Other Google Account</span>
                </a>
              </div>
            </div>

            {/* Saved Google Drive Account Profiles */}
            {config.savedDriveAccounts && config.savedDriveAccounts.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-600">
                  Saved Google Drive Profiles (Click to switch active Drive):
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {config.savedDriveAccounts.map((prof) => {
                    const isCurrent =
                      prof.label === config.targetDriveLabel &&
                      prof.email === config.targetDriveEmail &&
                      prof.folderUrl === config.googleDriveFolderUrl;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => handleSelectSavedProfile(prof)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-blue-700 text-white border-blue-700 font-bold'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 font-medium'
                        }`}
                      >
                        <HardDrive className="w-3.5 h-3.5" />
                        <span>
                          {prof.label}
                          {prof.email ? ` (${prof.email})` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-200/70">
              <div className="text-xs text-slate-700">
                Active Target Drive:{' '}
                <strong className="text-blue-950 font-mono">
                  {config.targetDriveEmail || config.targetDriveLabel || 'Any Chosen Google Drive'}
                </strong>
                {detectedFolderId && (
                  <span className="ml-2 font-mono text-[11px] text-emerald-800">
                    (Folder ID: {detectedFolderId})
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={accountDriveOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-blue-300 rounded-md transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Active Drive Folder</span>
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
                      : `Upload All Files to This Drive (${totalUploadedFiles})`}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Configure Other Google Drive Account & Folder Form */}
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="target-drive-email"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Other Google Drive Email / Account (दुसरा Google Drive ईमेल)
                </label>
                <input
                  id="target-drive-email"
                  type="email"
                  value={config.targetDriveEmail}
                  onChange={(e) =>
                    setConfig({ ...config, targetDriveEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="Enter any other Gmail (e.g. your.other.drive@gmail.com)"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  All Drive links &amp; uploads will automatically route to this Google account.
                </p>
              </div>

              <div>
                <label
                  htmlFor="target-drive-label"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Drive Profile Name (खात्याचे नाव)
                </label>
                <input
                  id="target-drive-label"
                  type="text"
                  value={config.targetDriveLabel}
                  onChange={(e) =>
                    setConfig({ ...config, targetDriveLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                  placeholder="e.g. PHC Bhada Secondary Drive / Personal Drive"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="drive-folder-url"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Other Google Drive Folder Link or Folder ID (फोल्डर लिंक किंवा ID)
                </label>
                <input
                  id="drive-folder-url"
                  type="text"
                  value={config.googleDriveFolderUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfig({
                      ...config,
                      googleDriveFolderUrl: val,
                      googleDriveFolderId: extractDriveFolderId(val),
                    });
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="https://drive.google.com/drive/folders/1AbCdEfG..."
                />
                {detectedFolderId && (
                  <p className="text-[11px] font-mono text-emerald-700 mt-1">
                    ✓ Detected Target Folder ID: {detectedFolderId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="apps-script-url"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Direct Google Drive Web App URL from that Account (No Firebase)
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

            {/* Expandable 30-second Script tailored to the user's Other Google Drive Account & Folder ID */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowScriptCode((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:underline cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>
                    {showScriptCode
                      ? 'Hide Script for Other Google Drive Account'
                      : 'Get 30-Second Direct Upload Script for Your Other Google Drive Account'}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://accounts.google.com/AccountChooser?${
                      config.targetDriveEmail
                        ? `Email=${encodeURIComponent(config.targetDriveEmail)}&`
                        : ''
                    }continue=https://script.google.com`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open script.google.com in Other Account</span>
                  </a>
                  {showScriptCode && (
                    <button
                      type="button"
                      onClick={handleCopyAppsScript}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-800 bg-white border border-blue-300 rounded hover:bg-blue-50 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Script</span>
                    </button>
                  )}
                </div>
              </div>

              {showScriptCode && (
                <pre className="p-3 bg-slate-900 text-slate-100 rounded text-[11px] font-mono overflow-x-auto max-h-48">
                  {getDirectGoogleDriveAppsScriptCode(
                    detectedFolderId,
                    config.targetDriveEmail
                  )}
                </pre>
              )}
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
                  Auto-upload every new PDF &amp; Photo to this Google Drive
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSaveAsNewDriveProfile}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Save as New Drive Account Profile</span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
              >
                <FolderSync className="w-4 h-4" />
                <span>Save &amp; Use This Google Drive</span>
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
                Export all uploaded PDFs, photos, and 279 point statuses to upload into any Google Drive account.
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
                <span>Load from Any Google Drive (.json)</span>
              </div>
              <p className="text-xs text-slate-600">
                Restore an NQAS 2026 archive downloaded from any Google Drive account on Mobile or PC.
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
