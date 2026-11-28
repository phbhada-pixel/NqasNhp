import { EvidenceFile, NqasReferencePoint } from '../data/nqasData';

export interface DirectDriveUploadResult {
  success: boolean;
  mode:
    | 'drive-rest-api-v3'
    | 'apps-script-direct'
    | 'native-share-drive'
    | 'not-connected'
    | 'local-drive-package';
  driveViewUrl?: string;
  driveDownloadUrl?: string;
  driveFolderUrl?: string;
  driveFolderId?: string;
  fileId?: string;
  message: string;
}

export interface DriveConnectionTestResult {
  ok: boolean;
  mode: 'drive-rest-api-v3' | 'apps-script-direct' | 'none';
  folderId?: string;
  folderUrl?: string;
  accountEmail?: string;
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
  if (!trimmed.includes('/') && trimmed.length >= 15) {
    return trimmed;
  }
  return '';
}

export const DEFAULT_HARDCODED_DRIVE_EMAIL = 'nhpbhada@gmail.com';
export const DEFAULT_DRIVE_ROOT_FOLDER_NAME = 'NQAS_2026_PHC_Bhada';

/**
 * Checks whether a live network bridge (Apps Script Web App URL or Google Drive OAuth Access Token)
 * is configured for pushing files into nhpbhada@gmail.com's Google Drive.
 */
export function hasLiveGoogleDriveConnection(config: {
  googleAppsScriptUrl?: string;
  googleAccessToken?: string;
}): boolean {
  const scriptUrl = (config.googleAppsScriptUrl || '').trim();
  const token = (config.googleAccessToken || '').trim();
  return (
    scriptUrl.startsWith('https://script.google.com/macros/s/') ||
    token.length > 20
  );
}

/**
 * Builds a Google Drive URL that targets nhpbhada@gmail.com (or a specified Google account)
 * via authuser=<email> or Google AccountChooser.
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
    ? folderUrl.split('?')[0]
    : 'https://drive.google.com/drive/my-drive';

  const cleanEmail = (targetEmail || DEFAULT_HARDCODED_DRIVE_EMAIL).trim();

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
 * Helper: Finds or creates a folder in Google Drive via official Drive REST API v3.
 */
async function findOrCreateDriveFolderV3(params: {
  accessToken: string;
  folderName: string;
  parentId?: string;
}): Promise<{ id: string; webViewLink: string }> {
  const { accessToken, folderName, parentId } = params;
  const escapedName = folderName.replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : '';
  const q = `mimeType='application/vnd.google-apps.folder' and name='${escapedName}' and trashed=false${parentClause}`;

  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      q
    )}&fields=files(id,name,webViewLink)&pageSize=1`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!searchRes.ok) {
    const errText = await searchRes.text();
    throw new Error(`Drive API error (${searchRes.status}): ${errText}`);
  }

  const searchJson = await searchRes.json();
  if (searchJson.files && searchJson.files.length > 0) {
    const existing = searchJson.files[0];
    return {
      id: existing.id,
      webViewLink:
        existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
    };
  }

  const createBody: Record<string, unknown> = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    createBody.parents = [parentId];
  }

  const createRes = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(createBody),
    }
  );

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Failed to create Drive folder (${createRes.status}): ${errText}`);
  }

  const created = await createRes.json();
  return {
    id: created.id,
    webViewLink:
      created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

/**
 * Uploads a file directly to Google Drive via REST API v3 Multipart Upload
 * (`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`).
 */
async function uploadViaGoogleDriveRestApiV3(params: {
  accessToken: string;
  targetFolderId?: string;
  targetDriveEmail?: string;
  recordNo: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
}): Promise<DirectDriveUploadResult> {
  const {
    accessToken,
    targetFolderId,
    targetDriveEmail,
    recordNo,
    fileName,
    mimeType,
    dataUrl,
  } = params;

  const cleanEmail = (targetDriveEmail || DEFAULT_HARDCODED_DRIVE_EMAIL).trim();

  // 1. Resolve root folder (use explicit folder ID if valid, otherwise find/create NQAS_2026_PHC_Bhada)
  let rootFolderId = (targetFolderId || '').trim();
  if (!rootFolderId) {
    const rootFolder = await findOrCreateDriveFolderV3({
      accessToken,
      folderName: DEFAULT_DRIVE_ROOT_FOLDER_NAME,
    });
    rootFolderId = rootFolder.id;
  }

  // 2. Find or create record subfolder (e.g. "ME A4.1") inside root folder
  const recordFolder = await findOrCreateDriveFolderV3({
    accessToken,
    folderName: recordNo || 'General',
    parentId: rootFolderId,
  });

  // 3. Multipart upload to Drive REST API v3
  const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const metadata = {
    name: fileName,
    MimeType: mimeType,
    parents: [recordFolder.id],
  };

  const boundary = 'nqas2026_phc_bhada_multipart_boundary';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}\r\n` +
    'Content-Transfer-Encoding: base64\r\n\r\n' +
    base64Data +
    closeDelimiter;

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Drive v3 upload failed (${uploadRes.status}): ${errText}`);
  }

  const uploaded = await uploadRes.json();
  const fileId = uploaded.id as string;
  const rawViewUrl =
    uploaded.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
  const viewUrlWithAccount = cleanEmail
    ? `${rawViewUrl}${rawViewUrl.includes('?') ? '&' : '?'}authuser=${encodeURIComponent(
        cleanEmail
      )}`
    : rawViewUrl;

  return {
    success: true,
    mode: 'drive-rest-api-v3',
    fileId,
    driveFolderId: rootFolderId,
    driveFolderUrl: `https://drive.google.com/drive/folders/${recordFolder.id}?authuser=${encodeURIComponent(
      cleanEmail
    )}`,
    driveViewUrl: viewUrlWithAccount,
    driveDownloadUrl:
      uploaded.webContentLink ||
      `https://drive.google.com/uc?export=download&id=${fileId}`,
    message: `✓ Uploaded "${fileName}" directly to Google Drive (${cleanEmail}) → Folder "${DEFAULT_DRIVE_ROOT_FOLDER_NAME} / ${recordNo}".`,
  };
}

/**
 * Tests the live connection to nhpbhada@gmail.com's Google Drive and immediately creates
 * the "NQAS_2026_PHC_Bhada" folder so the user can see it in their Google Drive right away.
 */
export async function testGoogleDriveConnection(params: {
  appsScriptUrl?: string;
  googleAccessToken?: string;
  googleDriveFolderUrl?: string;
  googleDriveFolderId?: string;
  targetDriveEmail?: string;
}): Promise<DriveConnectionTestResult> {
  const trimmedScriptUrl = (params.appsScriptUrl || '').trim();
  const trimmedToken = (params.googleAccessToken || '').trim();
  const cleanEmail = (params.targetDriveEmail || DEFAULT_HARDCODED_DRIVE_EMAIL).trim();
  const resolvedFolderId =
    (params.googleDriveFolderId || '').trim() ||
    extractDriveFolderId(params.googleDriveFolderUrl || '');

  // 1. Test via Direct Google Drive REST API v3 Access Token if provided
  if (trimmedToken.length > 20) {
    try {
      const folder = await findOrCreateDriveFolderV3({
        accessToken: trimmedToken,
        folderName: DEFAULT_DRIVE_ROOT_FOLDER_NAME,
        parentId: resolvedFolderId || undefined,
      });
      const folderUrl = `${folder.webViewLink}${
        folder.webViewLink.includes('?') ? '&' : '?'
      }authuser=${encodeURIComponent(cleanEmail)}`;
      return {
        ok: true,
        mode: 'drive-rest-api-v3',
        folderId: folder.id,
        folderUrl,
        accountEmail: cleanEmail,
        message: `✓ Connected to Google Drive (${cleanEmail})! Folder "${DEFAULT_DRIVE_ROOT_FOLDER_NAME}" is ready in Drive.`,
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'drive-rest-api-v3',
        message: `Google Drive Access Token check failed: ${
          err instanceof Error ? err.message : String(err)
        }`,
      };
    }
  }

  // 2. Test via Google Apps Script Web App URL if provided
  if (trimmedScriptUrl.startsWith('https://script.google.com/macros/s/')) {
    try {
      const response = await fetch(trimmedScriptUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'testAndCreateRootFolder',
          rootFolderName: DEFAULT_DRIVE_ROOT_FOLDER_NAME,
          targetFolderId: resolvedFolderId,
          targetDriveEmail: cleanEmail,
        }),
      });

      const text = await response.text();
      let json: Record<string, unknown> | null = null;
      try {
        json = JSON.parse(text);
      } catch {
        // If Apps Script returned an HTML login/permission page instead of JSON
        return {
          ok: false,
          mode: 'apps-script-direct',
          message:
            'Apps Script returned a permission page instead of JSON. In script.google.com, click "Run" on setupAndAuthorizeDrive() once to accept Drive permissions, and set "Who has access" to "Anyone" in Deploy -> Manage deployments.',
        };
      }

      if (json && json.ok) {
        const folderId = String(json.folderId || resolvedFolderId || '');
        const rawFolderUrl = String(
          json.folderUrl ||
            (folderId
              ? `https://drive.google.com/drive/folders/${folderId}`
              : `https://drive.google.com/drive/my-drive`)
        );
        const folderUrl = cleanEmail
          ? `${rawFolderUrl}${
              rawFolderUrl.includes('?') ? '&' : '?'
            }authuser=${encodeURIComponent(cleanEmail)}`
          : rawFolderUrl;

        return {
          ok: true,
          mode: 'apps-script-direct',
          folderId,
          folderUrl,
          accountEmail: String(json.accountEmail || cleanEmail),
          message: `✓ Verified connection to ${cleanEmail} Google Drive! Folder "${DEFAULT_DRIVE_ROOT_FOLDER_NAME}" created in Drive.`,
        };
      }

      return {
        ok: false,
        mode: 'apps-script-direct',
        message: `Apps Script error: ${String(
          (json && json.error) || 'Unknown error. Ensure DriveApp permission was authorized.'
        )}`,
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'apps-script-direct',
        message: `Could not reach Apps Script Web App URL (${
          err instanceof Error ? err.message : String(err)
        }). Make sure "Who has access" is set to "Anyone".`,
      };
    }
  }

  return {
    ok: false,
    mode: 'none',
    message: `To make uploaded files appear inside ${cleanEmail}'s Google Drive, paste either the 30-second Apps Script Web App URL or a Google Drive Access Token below.`,
  };
}

/**
 * Direct Google Drive upload via either:
 * 1. Google Drive REST API v3 (`googleAccessToken`)
 * 2. Google Apps Script Web App (`appsScriptUrl`)
 *
 * Never fakes `success: true` when neither is connected — returns `success: false, mode: 'not-connected'`
 * so the UI clearly tells the user to connect `nhpbhada@gmail.com`'s Drive bridge.
 */
export async function uploadToGoogleDriveDirect(params: {
  appsScriptUrl?: string;
  googleAccessToken?: string;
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
    googleAccessToken,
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
  const trimmedToken = (googleAccessToken || '').trim();
  const cleanEmail = (targetDriveEmail || DEFAULT_HARDCODED_DRIVE_EMAIL).trim();
  const resolvedFolderId =
    (googleDriveFolderId || '').trim() ||
    extractDriveFolderId(googleDriveFolderUrl || '');
  const accountDriveUrl = buildAccountAwareDriveUrl(
    googleDriveFolderUrl,
    cleanEmail
  );

  // 1. If user provided a Google Drive OAuth Access Token, upload directly via Google Drive REST API v3
  if (trimmedToken.length > 20) {
    try {
      return await uploadViaGoogleDriveRestApiV3({
        accessToken: trimmedToken,
        targetFolderId: resolvedFolderId,
        targetDriveEmail: cleanEmail,
        recordNo,
        fileName,
        mimeType,
        dataUrl,
      });
    } catch (err) {
      return {
        success: false,
        mode: 'not-connected',
        driveViewUrl: accountDriveUrl,
        message: `Google Drive API upload failed (${
          err instanceof Error ? err.message : String(err)
        }). Check or refresh your Access Token / Apps Script URL.`,
      };
    }
  }

  // 2. If user configured a Google Apps Script Web App URL (from nhpbhada@gmail.com), post directly
  if (
    trimmedScriptUrl &&
    trimmedScriptUrl.startsWith('https://script.google.com/macros/s/')
  ) {
    try {
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const response = await fetch(trimmedScriptUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'uploadNqasFile',
          rootFolderName: DEFAULT_DRIVE_ROOT_FOLDER_NAME,
          targetFolderId: resolvedFolderId,
          targetDriveEmail: cleanEmail,
          recordNo,
          rrNo,
          fileName,
          mimeType,
          base64Data,
        }),
      });

      const text = await response.text();
      let json: Record<string, unknown> | null = null;
      try {
        json = JSON.parse(text);
      } catch {
        return {
          success: false,
          mode: 'not-connected',
          driveViewUrl: accountDriveUrl,
          message: `Apps Script returned an HTML permission page instead of uploading "${fileName}". Open script.google.com (${cleanEmail}), click "Run" on setupAndAuthorizeDrive() once to grant Drive permission, and deploy with "Who has access: Anyone".`,
        };
      }

      if (json && json.ok) {
        const fileId = String(json.fileId || '');
        const folderId = String(json.folderId || resolvedFolderId || '');
        const rawViewUrl =
          String(json.viewUrl || '') ||
          (fileId
            ? `https://drive.google.com/file/d/${fileId}/view`
            : accountDriveUrl);
        const viewUrlWithAccount = cleanEmail
          ? `${rawViewUrl}${
              rawViewUrl.includes('?') ? '&' : '?'
            }authuser=${encodeURIComponent(cleanEmail)}`
          : rawViewUrl;

        return {
          success: true,
          mode: 'apps-script-direct',
          fileId,
          driveFolderId: folderId,
          driveFolderUrl: json.folderUrl ? String(json.folderUrl) : accountDriveUrl,
          driveViewUrl: viewUrlWithAccount,
          driveDownloadUrl:
            (json.downloadUrl ? String(json.downloadUrl) : undefined) ||
            (fileId
              ? `https://drive.google.com/uc?export=download&id=${fileId}`
              : undefined),
          message: `✓ Uploaded "${fileName}" directly to Google Drive (${cleanEmail}) → Folder "${DEFAULT_DRIVE_ROOT_FOLDER_NAME} / ${recordNo}".`,
        };
      }

      return {
        success: false,
        mode: 'not-connected',
        driveViewUrl: accountDriveUrl,
        message: `Google Drive upload error from Apps Script: ${String(
          (json && json.error) || 'Ensure setupAndAuthorizeDrive() was run in script.google.com.'
        )}`,
      };
    } catch (err) {
      return {
        success: false,
        mode: 'not-connected',
        driveViewUrl: accountDriveUrl,
        message: `Could not reach Google Apps Script URL (${
          err instanceof Error ? err.message : String(err)
        }). Check that "Who has access" is set to "Anyone".`,
      };
    }
  }

  // 3. Honest response when neither Apps Script URL nor Drive Access Token is connected yet
  return {
    success: false,
    mode: 'not-connected',
    driveViewUrl: accountDriveUrl,
    message: `Saved "${fileName}" in browser storage, but ${cleanEmail} Google Drive Bridge is NOT connected yet — connect the 30-second Web App URL or Access Token so files upload into Google Drive.`,
  };
}

/**
 * Triggers native mobile/tablet "Save to Google Drive" share sheet (Android / iOS) when supported,
 * or uploads directly to `nhpbhada@gmail.com` if connected. If not connected on PC, returns
 * `mode: 'not-connected'` so the app can open the 30-second connection modal while also
 * downloading the standardized file.
 */
export async function shareOrSaveFileToDrive(params: {
  file: EvidenceFile;
  point: NqasReferencePoint;
  appsScriptUrl?: string;
  googleAccessToken?: string;
  googleDriveFolderUrl?: string;
  googleDriveFolderId?: string;
  targetDriveEmail?: string;
  useNativeShareIfAvailable?: boolean;
}): Promise<DirectDriveUploadResult> {
  const {
    file,
    point,
    appsScriptUrl = '',
    googleAccessToken = '',
    googleDriveFolderUrl = '',
    googleDriveFolderId = '',
    targetDriveEmail = DEFAULT_HARDCODED_DRIVE_EMAIL,
    useNativeShareIfAvailable = false,
  } = params;

  const standardizedName = `NQAS2026_${point.recordNo.replace(/\s+/g, '_')}_${point.rrNo}_${file.name}`;
  const cleanEmail = (targetDriveEmail || DEFAULT_HARDCODED_DRIVE_EMAIL).trim();
  const accountDriveUrl = buildAccountAwareDriveUrl(
    googleDriveFolderUrl,
    cleanEmail
  );

  // 1. First try real direct upload (Drive REST API v3 or Apps Script Web App) if configured!
  if (
    hasLiveGoogleDriveConnection({
      googleAppsScriptUrl: appsScriptUrl,
      googleAccessToken,
    })
  ) {
    return uploadToGoogleDriveDirect({
      appsScriptUrl,
      googleAccessToken,
      googleDriveFolderUrl,
      googleDriveFolderId,
      targetDriveEmail: cleanEmail,
      fileName: standardizedName,
      mimeType: file.mimeType,
      dataUrl: file.dataUrl,
      recordNo: point.recordNo,
      rrNo: point.rrNo,
    });
  }

  // 2. On Mobile/Tablet devices with native file share sheet (Android/iOS Google Drive app)
  const isMobileViewport =
    typeof window !== 'undefined' && window.innerWidth < 768;
  if (
    useNativeShareIfAvailable &&
    isMobileViewport &&
    typeof navigator !== 'undefined' &&
    navigator.share
  ) {
    try {
      const fileObj = dataUrlToFile(file.dataUrl, standardizedName, file.mimeType);
      if (!navigator.canShare || navigator.canShare({ files: [fileObj] })) {
        await navigator.share({
          title: `NQAS 2026 · ${point.recordNo} · ${point.rrNo}`,
          text: `${point.description} (PHC Bhada 2026 - ${cleanEmail})`,
          files: [fileObj],
        });
        return {
          success: true,
          mode: 'native-share-drive',
          driveViewUrl: accountDriveUrl,
          message: `Shared "${standardizedName}" to Google Drive app (${cleanEmail}).`,
        };
      }
    } catch (err) {
      console.warn('Native share skipped or cancelled:', err);
    }
  }

  // 3. Not connected to live Drive bridge yet: inform user clearly so they can connect nhpbhada@gmail.com
  return {
    success: false,
    mode: 'not-connected',
    driveViewUrl: accountDriveUrl,
    message: `To automatically upload "${standardizedName}" into ${cleanEmail}'s Google Drive without downloading manually, paste your 30-second Apps Script Web App URL or Google Drive Access Token in the Drive Setup modal.`,
  };
}

/**
 * Returns the ready-to-paste Google Apps Script (Code.gs) hardcoded for `nhpbhada@gmail.com`
 * with `setupAndAuthorizeDrive()` as the very first function so clicking "Run" once in
 * `script.google.com` grants `DriveApp` permissions and immediately creates `NQAS_2026_PHC_Bhada`.
 */
export function getDirectGoogleDriveAppsScriptCode(
  customFolderId?: string,
  customEmail?: string
): string {
  const defaultFolderIdLiteral = (customFolderId || '').trim();
  const cleanEmail = (customEmail || DEFAULT_HARDCODED_DRIVE_EMAIL).trim();

  return `// ============================================================================
// NQAS 2026 PHC BHADA — DIRECT GOOGLE DRIVE UPLOAD BRIDGE (${cleanEmail})
// Hardcoded Target Google Drive Account: ${cleanEmail}
// ============================================================================
// WHY FILES WEREN'T SHOWING BEFORE & HOW TO FIX IN 30 SECONDS:
// 1. Open https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(
    cleanEmail
  )}&continue=https://script.google.com
// 2. Click "New Project", replace all code in Code.gs with this code, and press Ctrl+S (Save).
// 3. IMPORTANT: Make sure "setupAndAuthorizeDrive" is selected in the top toolbar dropdown
//    and click the "Run" button ONCE.
//    -> Click "Review permissions" -> Choose ${cleanEmail} -> "Advanced" ->
//       "Go to Untitled project (unsafe)" -> "Allow".
//    -> This immediately creates the "NQAS_2026_PHC_Bhada" folder in ${cleanEmail}'s Google Drive!
// 4. Click "Deploy" -> "New deployment" -> Select type: "Web app".
//    -> Execute as: "Me (${cleanEmail})"
//    -> Who has access: "Anyone"
//    -> Click "Deploy" and copy the Web App URL (https://script.google.com/macros/s/.../exec).
// 5. Paste that Web App URL into the NQAS 2026 app and click "Test & Upload All Files to Drive"!

var HARDCODED_DRIVE_ACCOUNT = "${cleanEmail}";
var DEFAULT_TARGET_FOLDER_ID = "${defaultFolderIdLiteral}";
var ROOT_FOLDER_NAME = "${DEFAULT_DRIVE_ROOT_FOLDER_NAME}";

// STEP 1: Click "Run" on this function first to authorize DriveApp & create the folder!
function setupAndAuthorizeDrive() {
  var rootFolder = getOrCreateRootFolder_(ROOT_FOLDER_NAME, DEFAULT_TARGET_FOLDER_ID);
  var testFile = rootFolder.createFile(
    "NQAS_2026_PHC_Bhada_Drive_Connected.txt",
    "NQAS 2026 Direct Google Drive Bridge is active for " + HARDCODED_DRIVE_ACCOUNT + " at " + new Date().toISOString()
  );
  Logger.log("SUCCESS! Folder created in Google Drive: " + rootFolder.getUrl());
  Logger.log("Verification file created: " + testFile.getUrl());
}

function getOrCreateRootFolder_(rootName, targetFolderId) {
  if (targetFolderId && targetFolderId.length > 10) {
    try {
      return DriveApp.getFolderById(targetFolderId);
    } catch (e) {}
  }
  var folders = DriveApp.getFoldersByName(rootName);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(rootName);
}

function doGet(e) {
  try {
    var rootFolder = getOrCreateRootFolder_(ROOT_FOLDER_NAME, DEFAULT_TARGET_FOLDER_ID);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      accountEmail: HARDCODED_DRIVE_ACCOUNT,
      folderId: rootFolder.getId(),
      folderName: rootFolder.getName(),
      folderUrl: rootFolder.getUrl(),
      message: "NQAS 2026 Google Drive Bridge is active for " + HARDCODED_DRIVE_ACCOUNT
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: String(err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var action = payload.action || "uploadNqasFile";
    var rootName = payload.rootFolderName || ROOT_FOLDER_NAME;
    var targetFolderId = payload.targetFolderId || DEFAULT_TARGET_FOLDER_ID || "";
    var rootFolder = getOrCreateRootFolder_(rootName, targetFolderId);

    // Connection test & immediate root folder creation in ${cleanEmail} Drive
    if (action === "testAndCreateRootFolder") {
      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        accountEmail: HARDCODED_DRIVE_ACCOUNT,
        folderId: rootFolder.getId(),
        folderName: rootFolder.getName(),
        folderUrl: rootFolder.getUrl()
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Upload PDF or Photo into NQAS_2026_PHC_Bhada / <recordNo>
    var recordNo = payload.recordNo || "General";
    var fileName = payload.fileName || ("NQAS_2026_" + new Date().getTime() + ".pdf");
    var mimeType = payload.mimeType || "application/pdf";
    var base64Data = payload.base64Data;

    var subFolders = rootFolder.getFoldersByName(recordNo);
    var recordFolder = subFolders.hasNext() ? subFolders.next() : rootFolder.createFolder(recordNo);

    var decoded = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decoded, mimeType, fileName);
    var driveFile = recordFolder.createFile(blob);

    try {
      driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {}

    var fileId = driveFile.getId();
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      accountEmail: HARDCODED_DRIVE_ACCOUNT,
      folderId: rootFolder.getId(),
      folderUrl: recordFolder.getUrl(),
      fileId: fileId,
      fileName: driveFile.getName(),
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
