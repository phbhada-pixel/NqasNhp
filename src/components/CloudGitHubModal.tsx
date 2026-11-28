import React, { useState } from 'react';
import {
  X,
  Download,
  Upload,
  Github,
  FolderSync,
  CheckCircle2,
  AlertCircle,
  Trash2,
  HardDrive,
  Copy,
  ExternalLink,
  Code2,
  UserPlus,
  Users,
  KeyRound,
  Play,
} from 'lucide-react';
import { EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import { NqasProgressStats, generateGitHubRepoReadme } from '../utils/nqasLogic';
import {
  CloudSyncConfig,
  GoogleDriveAccountProfile,
  HARDCODED_DRIVE_EMAIL,
  loadCloudConfig,
  saveCloudConfig,
} from '../utils/storageService';
import {
  DEFAULT_DRIVE_ROOT_FOLDER_NAME,
  buildAccountAwareDriveUrl,
  extractDriveFolderId,
  getDirectGoogleDriveAppsScriptCode,
  hasLiveGoogleDriveConnection,
  testGoogleDriveConnection,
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
  onSyncAllToDrive?: (overrideConfig?: CloudSyncConfig) => Promise<{
    uploadedCount: number;
    failedCount: number;
    lastMessage: string;
    folderUrl?: string;
  }>;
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
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
    folderUrl?: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(true);
  const [isTestingDrive, setIsTestingDrive] = useState(false);
  const [isBatchSyncing, setIsBatchSyncing] = useState(false);

  if (!isOpen) return null;

  const allEvidenceFiles = (Object.values(filesByPoint) as EvidenceFile[][]).flat();
  const totalUploadedFiles = allEvidenceFiles.length;
  const cloudSyncedCount = allEvidenceFiles.filter(
    (f) => f.storageLocation === 'cloud-drive'
  ).length;
  const localOnlyCount = totalUploadedFiles - cloudSyncedCount;

  const detectedFolderId =
    config.googleDriveFolderId || extractDriveFolderId(config.googleDriveFolderUrl);

  const isLiveConnected = hasLiveGoogleDriveConnection({
    googleAppsScriptUrl: config.googleAppsScriptUrl,
    googleAccessToken: config.googleAccessToken,
  });

  const activeEmail = (config.targetDriveEmail || HARDCODED_DRIVE_EMAIL).trim();

  const accountDriveOpenUrl = buildAccountAwareDriveUrl(
    config.googleDriveFolderUrl,
    activeEmail,
    false
  );

  const accountChooserDriveUrl = buildAccountAwareDriveUrl(
    config.googleDriveFolderUrl,
    activeEmail,
    true
  );

  const persistAndNotify = (
    updated: CloudSyncConfig,
    msg: string,
    type: 'success' | 'warning' | 'error' = 'success',
    folderUrl?: string
  ) => {
    setConfig(updated);
    saveCloudConfig(updated);
    if (onConfigUpdated) {
      onConfigUpdated(updated);
    }
    setStatusMsg({ type, text: msg, folderUrl });
  };

  const handleTestAndVerifyDrive = async () => {
    setIsTestingDrive(true);
    setStatusMsg(null);
    try {
      const extractedId = extractDriveFolderId(config.googleDriveFolderUrl);
      const testRes = await testGoogleDriveConnection({
        appsScriptUrl: config.googleAppsScriptUrl,
        googleAccessToken: config.googleAccessToken,
        googleDriveFolderUrl: config.googleDriveFolderUrl,
        googleDriveFolderId: extractedId || config.googleDriveFolderId,
        targetDriveEmail: activeEmail,
      });

      if (testRes.ok) {
        const updated: CloudSyncConfig = {
          ...config,
          targetDriveEmail: activeEmail,
          googleDriveFolderId: testRes.folderId || extractedId || config.googleDriveFolderId,
          googleDriveFolderUrl: testRes.folderUrl || config.googleDriveFolderUrl,
          isDriveVerified: true,
          lastSyncedAt: new Date().toISOString(),
        };
        persistAndNotify(updated, testRes.message, 'success', testRes.folderUrl);
      } else {
        const updated: CloudSyncConfig = {
          ...config,
          targetDriveEmail: activeEmail,
          googleDriveFolderId: extractedId || config.googleDriveFolderId,
          isDriveVerified: false,
        };
        persistAndNotify(updated, testRes.message, 'error');
      }
    } finally {
      setIsTestingDrive(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const extractedId = extractDriveFolderId(config.googleDriveFolderUrl);
    const nextConfig: CloudSyncConfig = {
      ...config,
      targetDriveEmail: activeEmail,
      googleDriveFolderId: extractedId || config.googleDriveFolderId,
      lastSyncedAt: new Date().toISOString(),
    };

    if (
      hasLiveGoogleDriveConnection({
        googleAppsScriptUrl: nextConfig.googleAppsScriptUrl,
        googleAccessToken: nextConfig.googleAccessToken,
      })
    ) {
      setIsTestingDrive(true);
      try {
        const testRes = await testGoogleDriveConnection({
          appsScriptUrl: nextConfig.googleAppsScriptUrl,
          googleAccessToken: nextConfig.googleAccessToken,
          googleDriveFolderUrl: nextConfig.googleDriveFolderUrl,
          googleDriveFolderId: nextConfig.googleDriveFolderId,
          targetDriveEmail: activeEmail,
        });
        nextConfig.isDriveVerified = testRes.ok;
        if (testRes.folderId) {
          nextConfig.googleDriveFolderId = testRes.folderId;
        }
        if (testRes.folderUrl) {
          nextConfig.googleDriveFolderUrl = testRes.folderUrl;
        }
        persistAndNotify(
          nextConfig,
          testRes.message,
          testRes.ok ? 'success' : 'error',
          testRes.folderUrl
        );
      } finally {
        setIsTestingDrive(false);
      }
    } else {
      nextConfig.isDriveVerified = false;
      persistAndNotify(
        nextConfig,
        `Saved Google Drive settings for "${activeEmail}". Paste your 30-second Apps Script Web App URL or Access Token below so uploaded files appear in ${activeEmail}'s Google Drive.`,
        'warning'
      );
    }
  };

  const handleBatchSyncAllToDrive = async () => {
    const extractedId = extractDriveFolderId(config.googleDriveFolderUrl);
    const activeConfig: CloudSyncConfig = {
      ...config,
      targetDriveEmail: activeEmail,
      googleDriveFolderId: extractedId || config.googleDriveFolderId,
    };

    if (
      !hasLiveGoogleDriveConnection({
        googleAppsScriptUrl: activeConfig.googleAppsScriptUrl,
        googleAccessToken: activeConfig.googleAccessToken,
      })
    ) {
      setStatusMsg({
        type: 'error',
        text: `Cannot push files to ${activeEmail} Google Drive yet because both the "Direct Google Drive Web App URL" and "Google Drive Access Token" fields are empty. Complete the 30-second setup below first!`,
      });
      return;
    }

    setIsBatchSyncing(true);
    setStatusMsg(null);
    try {
      saveCloudConfig(activeConfig);
      if (onConfigUpdated) {
        onConfigUpdated(activeConfig);
      }

      if (onSyncAllToDrive) {
        const res = await onSyncAllToDrive(activeConfig);
        const updated: CloudSyncConfig = {
          ...activeConfig,
          isDriveVerified: res.uploadedCount > 0,
          lastSyncedAt: new Date().toISOString(),
        };
        persistAndNotify(
          updated,
          res.lastMessage,
          res.failedCount === 0 && res.uploadedCount > 0 ? 'success' : 'error',
          res.folderUrl || accountDriveOpenUrl
        );
      } else {
        let uploaded = 0;
        let lastErr = '';
        const allPoints = records.flatMap((r) => r.points);
        for (const pt of allPoints) {
          const list = filesByPoint[pt.id] || [];
          for (const f of list) {
            const up = await uploadToGoogleDriveDirect({
              appsScriptUrl: activeConfig.googleAppsScriptUrl,
              googleAccessToken: activeConfig.googleAccessToken,
              googleDriveFolderUrl: activeConfig.googleDriveFolderUrl,
              googleDriveFolderId: activeConfig.googleDriveFolderId,
              targetDriveEmail: activeEmail,
              fileName: `NQAS2026_${pt.recordNo.replace(/\s+/g, '_')}_${pt.rrNo}_${f.name}`,
              mimeType: f.mimeType,
              dataUrl: f.dataUrl,
              recordNo: pt.recordNo,
              rrNo: pt.rrNo,
            });
            if (up.success) {
              uploaded++;
            } else {
              lastErr = up.message;
            }
          }
        }
        const updated: CloudSyncConfig = {
          ...activeConfig,
          isDriveVerified: uploaded > 0,
          lastSyncedAt: new Date().toISOString(),
        };
        persistAndNotify(
          updated,
          uploaded > 0
            ? `✓ Uploaded ${uploaded} NQAS 2026 file(s) directly into ${activeEmail} Google Drive folder "${DEFAULT_DRIVE_ROOT_FOLDER_NAME}"!`
            : lastErr || 'No files uploaded.',
          uploaded > 0 ? 'success' : 'error',
          accountDriveOpenUrl
        );
      }
    } finally {
      setIsBatchSyncing(false);
    }
  };

  const handleSaveAsNewDriveProfile = () => {
    const extractedId = extractDriveFolderId(config.googleDriveFolderUrl);
    const newProfile: GoogleDriveAccountProfile = {
      id: `drive_${Date.now()}`,
      label:
        config.targetDriveLabel.trim() ||
        activeEmail ||
        `Google Drive Account ${(config.savedDriveAccounts?.length || 0) + 1}`,
      email: activeEmail,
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
      `Saved Google Drive profile: "${newProfile.label}" (${newProfile.email}).`,
      'success'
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
      `Switched active Google Drive to "${profile.label}" (${profile.email}).`,
      'success'
    );
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(
        getDirectGoogleDriveAppsScriptCode(detectedFolderId, activeEmail)
      );
      setStatusMsg({
        type: 'success',
        text: `✓ Copied Code.gs script hardcoded for ${activeEmail}! Now click "Open script.google.com", paste it, click "Run (setupAndAuthorizeDrive)" once, and deploy as Web App.`,
      });
    } catch {
      setStatusMsg({
        type: 'warning',
        text: 'Select and copy the script code from the box below.',
      });
    }
  };

  const handleDownloadJsonArchive = () => {
    const payload = {
      project: 'NQAS 2026 Misal Cover & Evidence Manager - PHC Bhada',
      year: '2026',
      exportedAt: new Date().toISOString(),
      targetDriveEmail: activeEmail,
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
    setStatusMsg({
      type: 'success',
      text: 'Full 2026 NQAS Evidence Backup JSON downloaded.',
    });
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
    setStatusMsg({
      type: 'success',
      text: 'GitHub Repository README.md with 2026 NQAS progress table downloaded.',
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.filesByPoint === 'object') {
        await onImportArchive(parsed.filesByPoint);
        setStatusMsg({
          type: 'success',
          text: 'Successfully restored 2026 NQAS evidence archive from backup.',
        });
      } else {
        setStatusMsg({ type: 'error', text: 'Invalid backup file format.' });
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to parse backup JSON file.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-2 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-github-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div>
            <h2
              id="cloud-github-modal-title"
              className="text-sm md:text-base font-bold text-slate-900"
            >
              Google Drive Direct Upload Setup — {activeEmail} (वर्ष २०२६)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Hardcoded Target Drive:{' '}
              <strong className="font-mono text-blue-900">{activeEmail}</strong> · Folder:{' '}
              <strong className="font-mono text-slate-800">
                {DEFAULT_DRIVE_ROOT_FOLDER_NAME}
              </strong>{' '}
              (No Firebase required)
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
          {/* Diagnostic / Why Uploaded Files Are Not Showing Banner */}
          {!isLiveConnected ? (
            <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-lg space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-xs md:text-sm font-bold text-amber-950">
                    Why uploaded files are not showing in {activeEmail}&apos;s Google Drive yet (महत्त्वाची सूचना):
                  </h3>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Google Drive blocks websites from writing files into{' '}
                    <strong className="font-mono">{activeEmail}</strong> unless you authorize
                    either a <strong>30-second Google Apps Script Web App URL</strong> or a{' '}
                    <strong>Google Drive OAuth Access Token</strong> under{' '}
                    <strong className="font-mono">{activeEmail}</strong>. Currently{' '}
                    <strong className="font-mono">{localOnlyCount}</strong> of{' '}
                    <strong className="font-mono">{totalUploadedFiles}</strong> uploaded files
                    are saved only in this browser.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-lg flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-xs md:text-sm font-bold text-emerald-950">
                    Direct Google Drive Bridge Configured for {activeEmail}
                  </div>
                  <div className="text-xs text-emerald-800">
                    Synced on Drive: <strong className="font-mono">{cloudSyncedCount}</strong> ·
                    Waiting in Browser:{' '}
                    <strong className="font-mono">{localOnlyCount}</strong> · Target Folder:{' '}
                    <strong className="font-mono">{DEFAULT_DRIVE_ROOT_FOLDER_NAME}</strong>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isTestingDrive}
                  onClick={handleTestAndVerifyDrive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-white hover:bg-emerald-100 border border-emerald-400 rounded-md cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {isTestingDrive ? 'Testing...' : 'Test & Create Folder in Drive'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={isBatchSyncing}
                  onClick={handleBatchSyncAllToDrive}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>
                    {isBatchSyncing
                      ? 'Uploading to Drive...'
                      : `Push All ${totalUploadedFiles} Files to Drive Now`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Action Feedback Message */}
          {statusMsg && (
            <div
              className={`p-3.5 rounded-md border flex flex-wrap items-center justify-between gap-2 text-xs font-medium ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : statusMsg.type === 'warning'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {statusMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
                )}
                <span>{statusMsg.text}</span>
              </div>
              {statusMsg.folderUrl && (
                <a
                  href={statusMsg.folderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 font-bold text-emerald-900 bg-white border border-emerald-300 rounded hover:bg-emerald-100"
                >
                  <span>Open Folder in {activeEmail} Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* STEP-BY-STEP 30-SECOND SETUP WIZARD FOR NHPBHADA@GMAIL.COM */}
          <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs md:text-sm font-bold text-blue-950">
                30-Second Setup so Every Upload Appears Inside {activeEmail}&apos;s Google Drive:
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAppsScript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Step 1: Copy Script for {activeEmail}</span>
                </button>
                <a
                  href={`https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(
                    activeEmail
                  )}&continue=https://script.google.com`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-900 bg-white hover:bg-blue-50 border border-blue-300 rounded-md"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Step 2: Open script.google.com ({activeEmail})</span>
                </a>
              </div>
            </div>

            <ol className="list-decimal list-inside text-xs text-slate-800 space-y-1.5 bg-white p-3 rounded border border-blue-200">
              <li>
                Click <strong>&ldquo;Step 1: Copy Script&rdquo;</strong> above, then click{' '}
                <strong>&ldquo;Step 2: Open script.google.com&rdquo;</strong> and sign in with{' '}
                <strong className="font-mono text-blue-900">{activeEmail}</strong>.
              </li>
              <li>
                Click <strong>New Project</strong>, paste the copied code into{' '}
                <code className="font-mono bg-slate-100 px-1 rounded">Code.gs</code>, and press{' '}
                <strong>Save (Ctrl+S)</strong>.
              </li>
              <li>
                <strong className="text-red-700">CRITICAL STEP:</strong> At the top toolbar,
                keep <code className="font-mono bg-amber-100 px-1 rounded">setupAndAuthorizeDrive</code>{' '}
                selected and click <strong>Run</strong> once → Click{' '}
                <em>Review permissions → {activeEmail} → Advanced → Go to project → Allow</em>.
                (This immediately creates the{' '}
                <strong className="font-mono">{DEFAULT_DRIVE_ROOT_FOLDER_NAME}</strong> folder in
                your Google Drive!)
              </li>
              <li>
                Click <strong>Deploy → New deployment</strong> → Select type:{' '}
                <strong>Web app</strong> → Set <em>Execute as:</em>{' '}
                <strong>Me ({activeEmail})</strong> and <em>Who has access:</em>{' '}
                <strong>Anyone</strong> → Click <strong>Deploy</strong>.
              </li>
              <li>
                Copy the <strong>Web App URL</strong> (
                <code className="font-mono text-[11px]">
                  https://script.google.com/macros/s/.../exec
                </code>
                ), paste it in the box below, and click{' '}
                <strong>&ldquo;Test &amp; Push All Files to Google Drive&rdquo;</strong>!
              </li>
            </ol>

            {/* Toggleable Script Code Preview */}
            <div>
              <button
                type="button"
                onClick={() => setShowScriptCode((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:underline cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>
                  {showScriptCode
                    ? 'Hide Google Apps Script Code (Code.gs)'
                    : 'View Google Apps Script Code (Code.gs)'}
                </span>
              </button>
              {showScriptCode && (
                <pre className="mt-2 p-3 bg-slate-900 text-slate-100 rounded text-[11px] font-mono overflow-x-auto max-h-44">
                  {getDirectGoogleDriveAppsScriptCode(detectedFolderId, activeEmail)}
                </pre>
              )}
            </div>
          </div>

          {/* Connection Form: Web App URL OR Direct OAuth Access Token */}
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 p-3.5 bg-slate-50 border border-slate-300 rounded-lg space-y-2">
                <label
                  htmlFor="apps-script-url"
                  className="block text-xs font-bold text-slate-900"
                >
                  Option A (Permanent 24/7 Bridge): Paste Google Apps Script Web App URL from{' '}
                  <span className="font-mono text-blue-800">{activeEmail}</span>
                </label>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    id="apps-script-url"
                    type="url"
                    value={config.googleAppsScriptUrl}
                    onChange={(e) =>
                      setConfig({ ...config, googleAppsScriptUrl: e.target.value })
                    }
                    className="flex-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  />
                  <button
                    type="button"
                    disabled={isTestingDrive}
                    onClick={handleTestAndVerifyDrive}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {isTestingDrive ? 'Verifying...' : 'Test & Create Folder in Drive'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="md:col-span-2 p-3.5 bg-slate-50 border border-slate-300 rounded-lg space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="google-access-token"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-900"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      Option B (Instant Direct Google Drive API v3): Paste OAuth Access Token for{' '}
                      <span className="font-mono text-blue-800">{activeEmail}</span>
                    </span>
                  </label>
                  <a
                    href="https://developers.google.com/oauthplayground/#step1&apisSelect=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdrive.file&url=https%3A%2F%2F&content_type=application%2Fjson&http_method=GET&useDefaultOauthCred=checked&oauthEndpointSelect=Google&include_granted_scopes=true"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-800 hover:underline"
                  >
                    <span>Get 1-Click Drive Token from Google OAuth Playground</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  id="google-access-token"
                  type="password"
                  value={config.googleAccessToken || ''}
                  onChange={(e) =>
                    setConfig({ ...config, googleAccessToken: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="ya29.a0AX... (Optional if Web App URL is used above — uploads directly via googleapis.com/upload/drive/v3/files)"
                />
              </div>

              <div>
                <label
                  htmlFor="target-drive-email"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Target Google Drive Email (Hardcoded Default: nhpbhada@gmail.com)
                </label>
                <input
                  id="target-drive-email"
                  type="email"
                  value={config.targetDriveEmail}
                  onChange={(e) =>
                    setConfig({ ...config, targetDriveEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                  placeholder="nhpbhada@gmail.com"
                />
              </div>

              <div>
                <label
                  htmlFor="drive-folder-url"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  Specific Google Drive Folder Link or Folder ID (Optional)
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
                  placeholder="Leave default to auto-create NQAS_2026_PHC_Bhada folder"
                />
                {detectedFolderId && (
                  <p className="text-[11px] font-mono text-emerald-700 mt-1">
                    ✓ Active Folder ID: {detectedFolderId}
                  </p>
                )}
              </div>
            </div>

            {/* Saved Google Drive Account Profiles */}
            {config.savedDriveAccounts && config.savedDriveAccounts.length > 0 && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-700" />
                    <span>Saved Google Drive Profiles:</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveAsNewDriveProfile}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-800 bg-white border border-blue-300 rounded hover:bg-blue-50 cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Save Current as Profile</span>
                    </button>
                    <a
                      href={accountChooserDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open {activeEmail} Drive</span>
                    </a>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {config.savedDriveAccounts.map((prof) => {
                    const isCurrent = prof.email === config.targetDriveEmail;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => handleSelectSavedProfile(prof)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-blue-700 text-white border-blue-700 font-bold'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 font-medium'
                        }`}
                      >
                        <HardDrive className="w-3 h-3" />
                        <span>
                          {prof.label} ({prof.email || HARDCODED_DRIVE_EMAIL})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoUploadToDrive}
                  onChange={(e) =>
                    setConfig({ ...config, autoUploadToDrive: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                <span>
                  Auto-upload every new PDF &amp; Photo to {activeEmail} Google Drive
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isBatchSyncing}
                  onClick={handleBatchSyncAllToDrive}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer"
                >
                  <HardDrive className="w-4 h-4" />
                  <span>
                    {isBatchSyncing
                      ? 'Uploading All Files...'
                      : `Push All ${totalUploadedFiles} Files to ${activeEmail} Drive`}
                  </span>
                </button>
                <button
                  type="submit"
                  disabled={isTestingDrive}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
                >
                  <FolderSync className="w-4 h-4" />
                  <span>Save &amp; Verify Drive Connection</span>
                </button>
              </div>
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
                Export all uploaded PDFs, photos, and 279 point statuses as a backup file.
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
                Generate a Markdown report of completed vs. remaining points (राहिलेले मुद्दे).
              </p>
            </button>

            <label className="flex flex-col items-start p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer">
              <div className="flex items-center gap-2 font-bold text-xs text-emerald-800 mb-1">
                <Upload className="w-4 h-4" />
                <span>Restore Drive Backup (.json)</span>
              </div>
              <p className="text-xs text-slate-600">
                Restore an NQAS 2026 archive downloaded from Google Drive on Mobile or PC.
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
                    setStatusMsg({
                      type: 'warning',
                      text: 'All uploaded evidence files have been cleared from browser storage.',
                    });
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
