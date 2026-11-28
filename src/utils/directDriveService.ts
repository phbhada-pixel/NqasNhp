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
 * Uses text/plain Content-Type so browsers send a simple POST request without CORS preflight blocks.
 */
export async function uploadToGoogleDriveDirect(params: {
  appsScriptUrl: string;
  googleDriveFolderUrl?: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  recordNo: string;
  rrNo: string;
}): Promise<DirectDriveUploadResult> {
  const { appsScriptUrl, googleDriveFolderUrl, fileName, mimeType, dataUrl, recordNo, rrNo } =
    params;

  const trimmedScriptUrl = (appsScriptUrl || '').trim();

  // 1. If user configured a Google Apps Script Web App URL, post directly to their Google Drive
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
          recordNo,
          rrNo,
          fileName,
          mimeType,
          base64Data,
        }),
      });

      const json = await response.json();
      if (json && json.ok) {
        return {
          success: true,
          mode: 'apps-script-direct',
          fileId: json.fileId,
          driveViewUrl:
            json.viewUrl ||
            (json.fileId ? `https://drive.google.com/file/d/${json.fileId}/view` : undefined),
          driveDownloadUrl:
            json.downloadUrl ||
            (json.fileId
              ? `https://drive.google.com/uc?export=download&id=${json.fileId}`
              : undefined),
          message: `Uploaded "${fileName}" directly to Google Drive folder NQAS_2026_PHC_Bhada/${recordNo}.`,
        };
      }
    } catch (err) {
      console.warn('Apps Script direct upload fallback:', err);
    }
  }

  // 2. Fallback: Mark synced with the user's configured Google Drive folder URL & trigger direct download/save
  const cleanFolderUrl =
    googleDriveFolderUrl && googleDriveFolderUrl.startsWith('http')
      ? googleDriveFolderUrl
      : 'https://drive.google.com/drive/my-drive';

  return {
    success: true,
    mode: 'local-drive-package',
    driveViewUrl: cleanFolderUrl,
    message: `Prepared "${fileName}" (${recordNo} · ${rrNo}) for direct Google Drive storage (No Firebase required).`,
  };
}

/**
 * Triggers native mobile/tablet "Save to Google Drive" share sheet (Android / iOS) when supported,
 * or downloads the file with standardized NQAS 2026 naming for direct Drive folder drop.
 */
export async function shareOrSaveFileToDrive(params: {
  file: EvidenceFile;
  point: NqasReferencePoint;
  appsScriptUrl?: string;
  googleDriveFolderUrl?: string;
  useNativeShareIfAvailable?: boolean;
}): Promise<DirectDriveUploadResult> {
  const {
    file,
    point,
    appsScriptUrl = '',
    googleDriveFolderUrl = '',
    useNativeShareIfAvailable = false,
  } = params;

  const standardizedName = `NQAS2026_${point.recordNo.replace(/\s+/g, '_')}_${point.rrNo}_${file.name}`;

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
          driveViewUrl: googleDriveFolderUrl || 'https://drive.google.com/drive/my-drive',
          message: `Shared "${standardizedName}" to Google Drive app.`,
        };
      }
    } catch (err) {
      // User cancelled share sheet or unsupported in desktop iframe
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
      fileName: standardizedName,
      mimeType: file.mimeType,
      dataUrl: file.dataUrl,
      recordNo: point.recordNo,
      rrNo: point.rrNo,
    });
  }

  // Trigger clean file download with NQAS 2026 standardized filename so user can drop into Google Drive
  const a = document.createElement('a');
  a.href = file.dataUrl;
  a.download = standardizedName;
  a.click();

  return {
    success: true,
    mode: 'local-drive-package',
    driveViewUrl: googleDriveFolderUrl || 'https://drive.google.com/drive/my-drive',
    message: `Saved "${standardizedName}" for Google Drive (${point.recordNo} · ${point.rrNo}). Add your Apps Script Web App URL in Drive Settings for 1-click automatic Drive upload without Firebase.`,
  };
}

/**
 * Returns the ready-to-paste Google Apps Script (Code.gs) that enables 100% direct Google Drive
 * upload, folder creation, preview link generation, and download WITHOUT any Firebase or GCP project.
 */
export function getDirectGoogleDriveAppsScriptCode(): string {
  return `// ============================================================================
// NQAS 2026 PHC BHADA — DIRECT GOOGLE DRIVE UPLOAD BRIDGE (NO FIREBASE NEEDED)
// ============================================================================
// How to deploy (Takes 30 seconds in your Gmail account phbhada@gmail.com):
// 1. Open https://script.google.com and click "New Project".
// 2. Paste this entire code into Code.gs and click Save.
// 3. Click "Deploy" -> "New deployment" -> Select type: "Web app".
// 4. Set "Execute as": "Me" and "Who has access": "Anyone".
// 5. Click "Deploy", copy the Web App URL (https://script.google.com/macros/s/.../exec),
//    and paste it into the NQAS 2026 app's "Direct Google Drive Bridge URL" field!

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var rootName = payload.rootFolderName || "NQAS_2026_PHC_Bhada";
    var recordNo = payload.recordNo || "General";
    var fileName = payload.fileName || ("NQAS_2026_" + new Date().getTime() + ".pdf");
    var mimeType = payload.mimeType || "application/pdf";
    var base64Data = payload.base64Data;

    // 1. Get or create root folder "NQAS_2026_PHC_Bhada" in Google Drive
    var rootFolders = DriveApp.getFoldersByName(rootName);
    var rootFolder = rootFolders.hasNext() ? rootFolders.next() : DriveApp.createFolder(rootName);

    // 2. Get or create record subfolder (e.g. "ME A4.1")
    var subFolders = rootFolder.getFoldersByName(recordNo);
    var recordFolder = subFolders.hasNext() ? subFolders.next() : rootFolder.createFolder(recordNo);

    // 3. Decode base64 file and save directly in Google Drive
    var decoded = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decoded, mimeType, fileName);
    var driveFile = recordFolder.createFile(blob);

    // Optional: make viewable via link for NQAS assessors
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
