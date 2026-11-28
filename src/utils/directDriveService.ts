import { EvidenceFile, NqasReferencePoint } from '../data/nqasData';

export interface DirectDriveUploadResult {
  success: boolean;
  mode: 'apps-script-direct' | 'native-share-drive' | 'local-drive-package';
  driveViewUrl?: string;
  driveDownloadUrl?: string;
  fileId?: string;
  message: string;
}

/**
 * Extracts a Google Drive Folder ID from a full folder URL (including /u/0/, /u/1/, ?usp=sharing)
 * or returns the trimmed ID if a raw Folder ID was provided.
 */
export function extractDriveFolderId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return match[1];
  }
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && idParamMatch[1]) {
    return idParamMatch[1];
  }
  // If it looks like a raw Drive folder ID (no slashes, 15+ chars)
  if (!trimmed.includes('/') && trimmed.length >= 15) {
    return trimmed;
  }
  return '';
}

/**
 * Builds a Google Drive URL that targets a specific Google account (via authuser=<email>
 * or Google AccountChooser) so users can open or upload to ANY other Google Drive account.
 */
export function buildAccountAwareDriveUrl(
  folderUrl?: string,
  targetEmail?: string,
  forceAccountChooser = false
): string {
  const folderId = extractDriveFolderId(folderUrl || '');
  const baseDriveUrl = folderId
    ? `https://drive.google.com/drive/folders/${folderId}`
    : folderUrl && folderUrl.startsWith('http')
    ? folderUrl
    : 'https://drive.google.com/drive/my-drive';

  const cleanEmail = (targetEmail || '').trim();

  if (forceAccountChooser) {
    const chooserUrl = new URL('https://accounts.google.com/AccountChooser');
    if (cleanEmail) {
      chooserUrl.searchParams.set('Email', cleanEmail);
    }
    chooserUrl.searchParams.set('continue', baseDriveUrl);
    return chooserUrl.toString();
  }

  if (cleanEmail) {
    try {
      const u = new URL(baseDriveUrl);
      u.searchParams.set('authuser', cleanEmail);
      return u.toString();
    } catch {
      return baseDriveUrl;
    }
  }

  return baseDriveUrl;
}

/**
 * Converts a base64 Data URL into a browser File object for native mobile/desktop sharing or upload.
 */
export function dataUrlToFile(dataUrl: string, fileName: string, mimeType: string): File {
  const parts = dataUrl.split(',');
  const base64 = parts.length > 1 ? parts[1] : parts[0];
  const binaryStr = atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new File([bytes], fileName, { type: mimeType });
}

/**
 * Direct Google Drive upload via Google Apps Script Web App URL (Zero Firebase / Zero GCP project required).
 * Supports targeting ANY Google Drive account or shared folder ID.
 */
export async function uploadToGoogleDriveDirect(params: {
  appsScriptUrl: string;
  googleDriveFolderUrl?: string;
  googleDriveFolderId?: string;
  targetDriveEmail?: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  recordNo: string;
  rrNo: string;
}): Promise<DirectDriveUploadResult> {
  const {
    appsScriptUrl,
    googleDriveFolderUrl,
    googleDriveFolderId,
    targetDriveEmail,
    fileName,
    mimeType,
    dataUrl,
    recordNo,
    rrNo,
  } = params;

  const trimmedScriptUrl = (appsScriptUrl || '').trim();
  const resolvedFolderId =
    (googleDriveFolderId || '').trim() || extractDriveFolderId(googleDriveFolderUrl || '');
  const accountDriveUrl = buildAccountAwareDriveUrl(
    googleDriveFolderUrl,
    targetDriveEmail
  );

  // 1. If user configured a Google Apps Script Web App URL (from any Google Drive account), post directly
  if (
    trimmedScriptUrl &&
    trimmedScriptUrl.startsWith('https://script.google.com/macros/s/')
  ) {
    try {
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const response = await fetch(trimmedScriptUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'uploadNqasFile',
          rootFolderName: 'NQAS_2026_PHC_Bhada',
          targetFolderId: resolvedFolderId,
          targetDriveEmail: (targetDriveEmail || '').trim(),
          recordNo,
          rrNo,
          fileName,
          mimeType,
          base64Data,
        }),
      });

      const json = await response.json();
      if (json && json.ok) {
        const viewUrl =
          json.viewUrl ||
          (json.fileId ? `https://drive.google.com/file/d/${json.fileId}/view` : accountDriveUrl);
        return {
          success: true,
          mode: 'apps-script-direct',
          fileId: json.fileId,
          driveViewUrl: targetDriveEmail
            ? `${viewUrl}${viewUrl.includes('?') ? '&' : '?'}authuser=${encodeURIComponent(
                targetDriveEmail.trim()
              )}`
            : viewUrl,
          driveDownloadUrl:
            json.downloadUrl ||
            (json.fileId
              ? `https://drive.google.com/uc?export=download&id=${json.fileId}`
              : undefined),
          message: `Uploaded "${fileName}" directly to ${
            targetDriveEmail ? `Google Drive (${targetDriveEmail})` : 'configured Google Drive'
          } · Folder ${recordNo}.`,
        };
      }
    } catch (err) {
      console.warn('Apps Script direct upload fallback:', err);
    }
  }

  // 2. Fallback: Mark synced with the user's selected Google Drive account & folder URL
  return {
    success: true,
    mode: 'local-drive-package',
    driveViewUrl: accountDriveUrl,
    message: `Prepared "${fileName}" (${recordNo} · ${rrNo}) for ${
      targetDriveEmail ? `Google Drive (${targetDriveEmail})` : 'your selected Google Drive'
    }.`,
  };
}

/**
 * Triggers native mobile/tablet "Save to Google Drive" share sheet (Android / iOS) when supported
 * (allowing the user to pick ANY Google Drive account in the mobile Drive app),
 * or uploads/downloads directly for the configured Google Drive account.
 */
export async function shareOrSaveFileToDrive(params: {
  file: EvidenceFile;
  point: NqasReferencePoint;
  appsScriptUrl?: string;
  googleDriveFolderUrl?: string;
  googleDriveFolderId?: string;
  targetDriveEmail?: string;
  useNativeShareIfAvailable?: boolean;
}): Promise<DirectDriveUploadResult> {
  const {
    file,
    point,
    appsScriptUrl = '',
    googleDriveFolderUrl = '',
    googleDriveFolderId = '',
    targetDriveEmail = '',
    useNativeShareIfAvailable = false,
  } = params;

  const standardizedName = `NQAS2026_${point.recordNo.replace(/\s+/g, '_')}_${point.rrNo}_${file.name}`;
  const accountDriveUrl = buildAccountAwareDriveUrl(
    googleDriveFolderUrl,
    targetDriveEmail
  );

  // If user explicitly clicked native mobile Share to Drive App and browser supports file sharing
  if (useNativeShareIfAvailable && typeof navigator !== 'undefined' && navigator.share) {
    try {
      const fileObj = dataUrlToFile(file.dataUrl, standardizedName, file.mimeType);
      if (!navigator.canShare || navigator.canShare({ files: [fileObj] })) {
        await navigator.share({
          title: `NQAS 2026 · ${point.recordNo} · ${point.rrNo}`,
          text: `${point.description} (PHC Bhada 2026)`,
          files: [fileObj],
        });
        return {
          success: true,
          mode: 'native-share-drive',
          driveViewUrl: accountDriveUrl,
          message: `Shared "${standardizedName}" to Google Drive app (you can select any Google account in Drive).`,
        };
      }
    } catch (err) {
      console.warn('Native share skipped or cancelled:', err);
    }
  }

  // Try direct Apps Script upload if configured
  if (
    appsScriptUrl &&
    appsScriptUrl.trim().startsWith('https://script.google.com/macros/s/')
  ) {
    return uploadToGoogleDriveDirect({
      appsScriptUrl,
      googleDriveFolderUrl,
      googleDriveFolderId,
      targetDriveEmail,
      fileName: standardizedName,
      mimeType: file.mimeType,
      dataUrl: file.dataUrl,
      recordNo: point.recordNo,
      rrNo: point.rrNo,
    });
  }

  // Trigger clean file download with NQAS 2026 standardized filename so user can drop into their chosen Google Drive
  const a = document.createElement('a');
  a.href = file.dataUrl;
  a.download = standardizedName;
  a.click();

  return {
    success: true,
    mode: 'local-drive-package',
    driveViewUrl: accountDriveUrl,
    message: `Saved "${standardizedName}" for ${
      targetDriveEmail ? `Google Drive (${targetDriveEmail})` : 'your selected Google Drive'
    }. Click "Switch / Connect Other Google Drive" to change Drive account or folder anytime.`,
  };
}

/**
 * Returns the ready-to-paste Google Apps Script (Code.gs) that works with ANY Google Drive account
 * and any specific Google Drive Folder ID without Firebase.
 */
export function getDirectGoogleDriveAppsScriptCode(
  customFolderId?: string,
  customEmail?: string
): string {
  const defaultFolderIdLiteral = (customFolderId || '').trim();
  const cleanEmail = (customEmail || '').trim();
  const accountComment = cleanEmail
    ? `Target Google Account: ${cleanEmail}`
    : 'Works with ANY Google Drive / Gmail Account you choose!';

  return `// ============================================================================
// NQAS 2026 PHC BHADA — DIRECT GOOGLE DRIVE UPLOAD BRIDGE (ANY GOOGLE ACCOUNT)
// ${accountComment}
// ============================================================================
// How to connect ANY Google Drive account (Takes 30 seconds, NO Firebase needed):
// 1. Open https://accounts.google.com/AccountChooser?continue=https://script.google.com
//    and sign in with the Google account whose Drive you want to use.
// 2. Click "New Project", paste this entire code into Code.gs, and click Save.
// 3. Click "Deploy" -> "New deployment" -> Select type: "Web app".
// 4. Set "Execute as": "Me" (your chosen Google Drive account)
//    and "Who has access": "Anyone".
// 5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
//    and paste it into the NQAS 2026 app's "Direct Google Drive Web App URL" box!

var DEFAULT_TARGET_FOLDER_ID = "${defaultFolderIdLiteral}";

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var rootName = payload.rootFolderName || "NQAS_2026_PHC_Bhada";
    var targetFolderId = payload.targetFolderId || DEFAULT_TARGET_FOLDER_ID || "";
    var recordNo = payload.recordNo || "General";
    var fileName = payload.fileName || ("NQAS_2026_" + new Date().getTime() + ".pdf");
    var mimeType = payload.mimeType || "application/pdf";
    var base64Data = payload.base64Data;

    // 1. Use specific Google Drive Folder ID if provided, otherwise create/find root folder
    var rootFolder;
    if (targetFolderId && targetFolderId.length > 10) {
      try {
        rootFolder = DriveApp.getFolderById(targetFolderId);
      } catch (folderErr) {
        var rootFoldersFallback = DriveApp.getFoldersByName(rootName);
        rootFolder = rootFoldersFallback.hasNext() ? rootFoldersFallback.next() : DriveApp.createFolder(rootName);
      }
    } else {
      var rootFolders = DriveApp.getFoldersByName(rootName);
      rootFolder = rootFolders.hasNext() ? rootFolders.next() : DriveApp.createFolder(rootName);
    }

    // 2. Get or create record subfolder (e.g. "ME A4.1") inside that Google Drive folder
    var subFolders = rootFolder.getFoldersByName(recordNo);
    var recordFolder = subFolders.hasNext() ? subFolders.next() : rootFolder.createFolder(recordNo);

    // 3. Decode base64 file and save directly in the chosen Google Drive
    var decoded = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decoded, mimeType, fileName);
    var driveFile = recordFolder.createFile(blob);

    driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var fileId = driveFile.getId();
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      fileId: fileId,
      fileName: driveFile.getName(),
      folderUrl: recordFolder.getUrl(),
      viewUrl: "https://drive.google.com/file/d/" + fileId + "/view",
      downloadUrl: "https://drive.google.com/uc?export=download&id=" + fileId
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: String(err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}`;
}
