import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNqasStats,
  filterNqasPoints,
  getRecordProgress,
  isPointCompleted,
  generateGitHubRepoReadme,
} from './nqasLogic';
import { NQAS_RECORDS_2026, ALL_NQAS_POINTS, EvidenceFile } from '../data/nqasData';

test('NQAS 2026 dataset contains all 54 Misal Cover records and 279 reference points for year 2026', () => {
  assert.equal(NQAS_RECORDS_2026.length, 54);
  assert.equal(ALL_NQAS_POINTS.length, 279);
  assert.equal(NQAS_RECORDS_2026[0].recordNo, 'ME A4.1');
  assert.equal(NQAS_RECORDS_2026[0].year, '2026');
  assert.equal(NQAS_RECORDS_2026[0].startDate, '01/04/2026');
  assert.equal(NQAS_RECORDS_2026[53].recordNo, 'ME H3.1');
});

test('computeNqasStats accurately calculates completed and pending points', () => {
  const sampleFile: EvidenceFile = {
    id: 'f1',
    pointId: 'ME_A4.1_1',
    name: 'malaria_register_2026.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 10240,
    dataUrl: 'data:application/pdf;base64,JVBERi0=',
    uploadedAt: '2026-04-02T10:00:00Z',
    storageLocation: 'local-indexeddb',
  };

  const filesByPoint: Record<string, EvidenceFile[]> = {
    'ME_A4.1_1': [sampleFile],
    'ME_A4.1_2': [{ ...sampleFile, id: 'f2', pointId: 'ME_A4.1_2' }],
  };

  assert.equal(isPointCompleted('ME_A4.1_1', filesByPoint), true);
  assert.equal(isPointCompleted('ME_A4.1_3', filesByPoint), false);

  const stats = computeNqasStats(NQAS_RECORDS_2026, filesByPoint);
  assert.equal(stats.totalPoints, 279);
  assert.equal(stats.completedPoints, 2);
  assert.equal(stats.pendingPoints, 277);
  assert.equal(stats.totalFilesUploaded, 2);
});

test('filterNqasPoints filters by areaCode, recordNo, pending/completed status, and search query', () => {
  const sampleFile: EvidenceFile = {
    id: 'f1',
    pointId: 'ME_A4.1_1',
    name: 'rr001.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 512,
    dataUrl: 'data:application/pdf;base64,JVBERi0=',
    uploadedAt: '2026-04-02T10:00:00Z',
    storageLocation: 'local-indexeddb',
  };
  const filesByPoint = { 'ME_A4.1_1': [sampleFile] };

  const completedOnly = filterNqasPoints({
    status: 'completed',
    filesByPoint,
  });
  assert.equal(completedOnly.length, 1);
  assert.equal(completedOnly[0].rrNo, 'RR-001');

  const pendingInA41 = filterNqasPoints({
    recordNo: 'ME A4.1',
    status: 'pending',
    filesByPoint,
  });
  assert.equal(pendingInA41.length, 5);

  const searchRR252 = filterNqasPoints({
    searchQuery: 'RR-252',
    filesByPoint,
  });
  assert.equal(searchRR252.length, 1);
  assert.equal(searchRR252[0].recordNo, 'ME H3.1');
});

test('getRecordProgress and generateGitHubRepoReadme produce valid output', () => {
  const recProgress = getRecordProgress(NQAS_RECORDS_2026[0], {});
  assert.equal(recProgress.total, 6);
  assert.equal(recProgress.pending, 6);
  assert.equal(recProgress.completed, 0);

  const stats = computeNqasStats(NQAS_RECORDS_2026, {});
  const readme = generateGitHubRepoReadme(stats);
  assert.ok(readme.includes('NQAS 2026'));
  assert.ok(readme.includes('279'));
});

test('extractDriveFolderId and buildAccountAwareDriveUrl support switching to any other Google Drive account', async () => {
  const { extractDriveFolderId, buildAccountAwareDriveUrl } = await import(
    './directDriveService'
  );
  assert.equal(
    extractDriveFolderId('https://drive.google.com/drive/u/2/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz?usp=sharing'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );
  assert.equal(
    extractDriveFolderId('1AbCdEfGhIjKlMnOpQrStUvWxYz'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );
  const accountUrl = buildAccountAwareDriveUrl(
    'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz',
    'other.account@gmail.com',
    false
  );
  assert.ok(accountUrl.includes('authuser=other.account%40gmail.com'));

  const chooserUrl = buildAccountAwareDriveUrl(
    'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz',
    'other.account@gmail.com',
    true
  );
  assert.ok(chooserUrl.startsWith('https://accounts.google.com/AccountChooser'));
  assert.ok(chooserUrl.includes('Email=other.account%40gmail.com'));
});

test('uploadToGoogleDriveDirect does not fake upload when Drive Bridge is not connected and script includes setupAndAuthorizeDrive', async () => {
  const {
    uploadToGoogleDriveDirect,
    getDirectGoogleDriveAppsScriptCode,
    hasLiveGoogleDriveConnection,
  } = await import('./directDriveService');

  assert.equal(
    hasLiveGoogleDriveConnection({ googleAppsScriptUrl: '', googleAccessToken: '' }),
    false
  );
  assert.equal(
    hasLiveGoogleDriveConnection({
      googleAppsScriptUrl: 'https://script.google.com/macros/s/AKfycb123/exec',
      googleAccessToken: '',
    }),
    true
  );

  const res = await uploadToGoogleDriveDirect({
    appsScriptUrl: '',
    googleAccessToken: '',
    targetDriveEmail: 'nhpbhada@gmail.com',
    fileName: 'RR-001_Evidence_2026.pdf',
    mimeType: 'application/pdf',
    dataUrl: 'data:application/pdf;base64,JVBERi0=',
    recordNo: 'ME A4.1',
    rrNo: 'RR-001',
  });
  assert.equal(res.success, false);
  assert.equal(res.mode, 'not-connected');
  assert.ok(res.message.includes('nhpbhada@gmail.com'));

  const code = getDirectGoogleDriveAppsScriptCode('', 'nhpbhada@gmail.com');
  assert.ok(code.includes('function setupAndAuthorizeDrive()'));
  assert.ok(code.includes('nhpbhada@gmail.com'));
  assert.ok(code.includes('testAndCreateRootFolder'));
});

test('buildChartDataFromStats transforms NQAS stats into Recharts pieData and areaBarData for Areas A-H', async () => {
  const { buildChartDataFromStats } = await import('./nqasLogic');
  const sampleFile: EvidenceFile = {
    id: 'f1',
    pointId: 'ME_A4.1_1',
    name: 'malaria_register_2026.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 10240,
    dataUrl: 'data:application/pdf;base64,JVBERi0=',
    uploadedAt: '2026-04-02T10:00:00Z',
    storageLocation: 'local-indexeddb',
  };

  const stats = computeNqasStats(NQAS_RECORDS_2026, { 'ME_A4.1_1': [sampleFile] });
  const chartData = buildChartDataFromStats(stats);

  assert.equal(chartData.pieData.length, 2);
  assert.equal(chartData.pieData[0].statusKey, 'completed');
  assert.equal(chartData.pieData[0].value, 1);
  assert.equal(chartData.pieData[1].statusKey, 'pending');
  assert.equal(chartData.pieData[1].value, 278);

  assert.equal(chartData.areaBarData.length, 8);
  assert.equal(chartData.areaBarData[0].name, 'Area A');
  assert.equal(chartData.areaBarData[0].Completed, 1);
  assert.equal(chartData.areaBarData[0].Pending, 52);
  assert.equal(chartData.areaBarData[7].name, 'Area H');
});

test('DEFAULT_HARDCODED_APPS_SCRIPT_URL and HARDCODED_APPS_SCRIPT_URL are hardcoded to the configured Web App URL', async () => {
  const { DEFAULT_HARDCODED_APPS_SCRIPT_URL } = await import('./directDriveService');
  const { HARDCODED_APPS_SCRIPT_URL } = await import('./storageService');
  const expectedUrl =
    'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';
  assert.equal(DEFAULT_HARDCODED_APPS_SCRIPT_URL, expectedUrl);
  assert.equal(HARDCODED_APPS_SCRIPT_URL, expectedUrl);
});

test('All 54 ME records and 279 points have explicit Marathi Checkpoints, Assessment Methods, and Means of Verification from PHC Toolkit NHP PDF', async () => {
  const { POINT_TOOLKIT_META, RECORD_TOOLKIT_META } = await import(
    '../data/nqasToolkitMarathiData'
  );

  assert.equal(Object.keys(RECORD_TOOLKIT_META).length, 54);
  assert.equal(Object.keys(POINT_TOOLKIT_META).length, 279);

  for (const rec of NQAS_RECORDS_2026) {
    assert.ok(
      RECORD_TOOLKIT_META[rec.recordNo],
      `Missing RECORD_TOOLKIT_META for ${rec.recordNo}`
    );
    assert.ok(rec.measurableElement.length > 5);
    assert.ok(rec.marathiMeasurableElement.length > 5);
  }

  for (const pt of ALL_NQAS_POINTS) {
    assert.ok(
      POINT_TOOLKIT_META[pt.id],
      `Missing POINT_TOOLKIT_META for point ${pt.id} (${pt.recordNo} - ${pt.rrNo})`
    );
    assert.ok(pt.marathiCheckpoint.length > 5);
    assert.ok(pt.assessmentMethod.length >= 2);
    assert.ok(pt.marathiAssessmentMethod.length > 5);
    assert.ok(pt.meansOfVerification.length >= 2);
    assert.ok(pt.marathiMeansOfVerification.length > 5);
  }

  // Verify Marathi keyword search works in filterNqasPoints
  const malariaMarathiPoints = filterNqasPoints({
    searchQuery: 'मच्छरदाणी',
    filesByPoint: {},
  });
  assert.ok(malariaMarathiPoints.length >= 2);

  const sputumMarathiPoints = filterNqasPoints({
    searchQuery: 'बेडका',
    filesByPoint: {},
  });
  assert.ok(sputumMarathiPoints.length >= 5);
});

test('expandEvidenceFilesIntoContinuousPages opens multi-page PDFs and expands all pages continuously alongside photos', async () => {
  const { PDFDocument } = await import('pdf-lib');
  const { expandEvidenceFilesIntoContinuousPages } = await import('./pdfMerger');

  // Create a real 3-page PDF in memory
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  doc.addPage([595, 842]);
  doc.addPage([595, 842]);
  const bytes = await doc.save();
  const base64 = Buffer.from(bytes).toString('base64');
  const multiPagePdfDataUrl = `data:application/pdf;base64,${base64}`;

  const pt = ALL_NQAS_POINTS[0];
  const pdfFile: EvidenceFile = {
    id: 'test_pdf_3pages',
    pointId: pt.id,
    name: 'NVBDCP_Register_3Pages.pdf',
    mimeType: 'application/pdf',
    sizeBytes: bytes.byteLength,
    dataUrl: multiPagePdfDataUrl,
    uploadedAt: '2026-04-02T10:00:00Z',
    storageLocation: 'cloud-drive',
  };
  const photoFile: EvidenceFile = {
    id: 'test_photo_1',
    pointId: pt.id,
    name: 'Field_Photo.png',
    mimeType: 'image/png',
    sizeBytes: 1200,
    dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    uploadedAt: '2026-04-02T10:01:00Z',
    storageLocation: 'cloud-drive',
  };

  const expanded = await expandEvidenceFilesIntoContinuousPages([
    { file: pdfFile, point: pt },
    { file: photoFile, point: pt },
  ]);

  // 3 pages from the PDF + 1 page from the photo = 4 continuous evidence pages (Combined pages 2, 3, 4, 5)
  assert.equal(expanded.length, 4);
  assert.equal(expanded[0].pageNumberInCombined, 2);
  assert.equal(expanded[0].isPdf, true);
  assert.equal(expanded[0].pageNumberInFile, 1);
  assert.equal(expanded[0].totalPagesInFile, 3);

  assert.equal(expanded[1].pageNumberInCombined, 3);
  assert.equal(expanded[1].pageNumberInFile, 2);
  assert.equal(expanded[1].totalPagesInFile, 3);

  assert.equal(expanded[2].pageNumberInCombined, 4);
  assert.equal(expanded[2].pageNumberInFile, 3);
  assert.equal(expanded[2].totalPagesInFile, 3);

  assert.equal(expanded[3].pageNumberInCombined, 5);
  assert.equal(expanded[3].isPdf, false);
  assert.equal(expanded[3].pageNumberInFile, 1);
});

test('filterNqasPoints supports subPointId cascade filtering and pointNotes mark points as completed', () => {
  const pointNotes = { 'ME_A4.1_2': 'MF-2 रजिस्टर २०२६ पूर्ण' };
  const singleSub = filterNqasPoints({
    areaCode: 'A',
    recordNo: 'ME A4.1',
    subPointId: 'ME_A4.1_2',
    filesByPoint: {},
    pointNotes,
  });
  assert.equal(singleSub.length, 1);
  assert.equal(singleSub[0].rrNo, 'RR-002');

  const stats = computeNqasStats(NQAS_RECORDS_2026, {}, pointNotes);
  assert.equal(stats.completedPoints, 1);
  assert.equal(stats.pendingPoints, 278);

  const completedOnly = filterNqasPoints({
    status: 'completed',
    filesByPoint: {},
    pointNotes,
  });
  assert.equal(completedOnly.length, 1);
  assert.equal(completedOnly[0].id, 'ME_A4.1_2');
});

test('extractDriveFileId and Apps Script cross-origin helpers support AI Studio and GitHub Pages sync', async () => {
  const {
    extractDriveFileId,
    buildDrivePreviewUrl,
    buildDriveDownloadUrl,
    getDirectGoogleDriveAppsScriptCode,
  } = await import('./directDriveService');

  assert.equal(
    extractDriveFileId('/api/drive/file/1ABCdefGHIjklMNOpqrstUVWxyz12?mimeType=application%2Fpdf'),
    '1ABCdefGHIjklMNOpqrstUVWxyz12'
  );
  assert.equal(
    extractDriveFileId('https://drive.google.com/file/d/1ABCdefGHIjklMNOpqrstUVWxyz12/view'),
    '1ABCdefGHIjklMNOpqrstUVWxyz12'
  );
  assert.equal(extractDriveFileId('1ABCdefGHIjklMNOpqrstUVWxyz12'), '1ABCdefGHIjklMNOpqrstUVWxyz12');
  assert.equal(extractDriveFileId('drive_ME_A4.1_1_17123456'), '');

  assert.equal(
    buildDrivePreviewUrl('1ABCdefGHIjklMNOpqrstUVWxyz12'),
    'https://drive.google.com/file/d/1ABCdefGHIjklMNOpqrstUVWxyz12/preview'
  );
  assert.equal(
    buildDriveDownloadUrl('1ABCdefGHIjklMNOpqrstUVWxyz12'),
    'https://drive.google.com/uc?export=download&id=1ABCdefGHIjklMNOpqrstUVWxyz12'
  );

  const code = getDirectGoogleDriveAppsScriptCode('', 'nhpbhada@gmail.com');
  assert.ok(code.includes('action === "listNqasFiles"'));
  assert.ok(code.includes('action === "getNqasFile"'));
  assert.ok(code.includes('action === "saveManifest"'));
  assert.ok(code.includes('action === "deleteNqasFile"'));
  assert.ok(code.includes('isDriveFileActive_'));
  assert.ok(code.includes('isTrashed()'));
  assert.ok(code.includes('trashed: true'));
  assert.ok(code.includes('11FTeFRcljL4YQv0ivQhgI9TYEArY7NCS'));
});

test('storageService initial state starts clean without localStorage resurrection', async () => {
  const {
    loadSavedFilesByPoint,
    loadSavedPointNotes,
    loadSavedRecordsMeta,
    purgeAllLocalBrowserStorage,
  } = await import('./storageService');

  purgeAllLocalBrowserStorage();
  assert.deepEqual(loadSavedFilesByPoint(), {});
  assert.deepEqual(loadSavedPointNotes(), {});
  assert.equal(loadSavedRecordsMeta().length, 54);
});

test('DriveLockState helpers protect locked points, records, and individual files', async () => {
  const {
    EMPTY_LOCK_STATE,
    applyLockToggle,
    canDeleteFile,
    canEditPoint,
    canEditRecord,
    isFileLocked,
    isPointLocked,
    isRecordLocked,
    normalizeLockState,
  } = await import('./nqasLogic');

  let locks = normalizeLockState(EMPTY_LOCK_STATE);
  assert.equal(canEditPoint('ME_A4.1_1', locks), true);
  assert.equal(canEditRecord('ME A4.1', locks), true);
  assert.equal(canDeleteFile('file_1', 'ME_A4.1_1', locks), true);

  // Locking a point protects both editing that point AND deleting any file attached to it
  locks = applyLockToggle(locks, 'point', 'ME_A4.1_1', true);
  assert.equal(isPointLocked('ME_A4.1_1', locks), true);
  assert.equal(canEditPoint('ME_A4.1_1', locks), false);
  assert.equal(isFileLocked('file_1', 'ME_A4.1_1', locks), true);
  assert.equal(canDeleteFile('file_1', 'ME_A4.1_1', locks), false);
  assert.equal(canDeleteFile('file_other', 'ME_A4.1_2', locks), true);

  // Locking an individual file protects it even after the parent point is unlocked
  locks = applyLockToggle(locks, 'file', 'file_1', true);
  locks = applyLockToggle(locks, 'point', 'ME_A4.1_1', false);
  assert.equal(canEditPoint('ME_A4.1_1', locks), true);
  assert.equal(canDeleteFile('file_1', 'ME_A4.1_1', locks), false);
  assert.equal(canDeleteFile('file_2', 'ME_A4.1_1', locks), true);

  // Unlocking the file restores delete permission
  locks = applyLockToggle(locks, 'file', 'file_1', false);
  assert.equal(canDeleteFile('file_1', 'ME_A4.1_1', locks), true);

  // Locking a Misal Cover record protects permanent metadata fields
  locks = applyLockToggle(locks, 'record', 'ME A4.1', true);
  assert.equal(isRecordLocked('ME A4.1', locks), true);
  assert.equal(canEditRecord('ME A4.1', locks), false);
  locks = applyLockToggle(locks, 'record', 'ME A4.1', false);
  assert.equal(canEditRecord('ME A4.1', locks), true);
});

test('isDeleteConfirmationValid requires both acknowledgement checkbox and DELETE confirmation text', async () => {
  const { isDeleteConfirmationValid } = await import('./nqasLogic');

  assert.equal(isDeleteConfirmationValid('', false), false);
  assert.equal(isDeleteConfirmationValid('DELETE', false), false);
  assert.equal(isDeleteConfirmationValid('', true), false);
  assert.equal(isDeleteConfirmationValid('DEL', true), false);
  assert.equal(isDeleteConfirmationValid('DELETE', true), true);
  assert.equal(isDeleteConfirmationValid(' delete ', true), true);
});

test('normalizeSelectedFiles snapshots selected files independently before input clear and computeUploadProgress calculates percentages', async () => {
  const {
    normalizeSelectedFiles,
    computeUploadProgress,
    nextDriveSyncStatus,
  } = await import('./nqasLogic');

  // Simulate live FileList-like object that gets cleared when input.value = ''
  const liveFileList: { length: number; [index: number]: string } = {
    0: 'page1.pdf',
    1: 'photo2.png',
    2: 'page3.pdf',
    length: 3,
  };
  const snapshot = normalizeSelectedFiles(liveFileList);
  liveFileList.length = 0; // simulate input reset
  assert.deepEqual(snapshot, ['page1.pdf', 'photo2.png', 'page3.pdf']);
  assert.deepEqual(normalizeSelectedFiles(null), []);

  const p0 = computeUploadProgress({
    pointId: 'ME_A4.1_1',
    recordNo: 'ME A4.1',
    rrNo: 'RR-001',
    totalFiles: 3,
    completedFiles: 0,
    currentFileName: 'page1.pdf',
  });
  assert.equal(p0.percent, 0);

  const p1 = computeUploadProgress({
    pointId: 'ME_A4.1_1',
    recordNo: 'ME A4.1',
    rrNo: 'RR-001',
    totalFiles: 3,
    completedFiles: 1,
    currentFileName: 'photo2.png',
  });
  assert.equal(p1.percent, 33);

  const p2 = computeUploadProgress({
    pointId: 'ME_A4.1_1',
    recordNo: 'ME A4.1',
    rrNo: 'RR-001',
    totalFiles: 3,
    completedFiles: 2,
    currentFileName: 'page3.pdf',
  });
  assert.equal(p2.percent, 67);

  const p3 = computeUploadProgress({
    pointId: 'ME_A4.1_1',
    recordNo: 'ME A4.1',
    rrNo: 'RR-001',
    totalFiles: 3,
    completedFiles: 3,
    currentFileName: 'page3.pdf',
  });
  assert.equal(p3.percent, 100);

  assert.equal(nextDriveSyncStatus(2, true), 'saving');
  assert.equal(nextDriveSyncStatus(1, false), 'saving');
  assert.equal(nextDriveSyncStatus(0, true), 'saved');
  assert.equal(nextDriveSyncStatus(0, false), 'error');
});

test('extractLocksFromManifestPayload, embedLocksIntoRecordsMeta, and decodeBase64Utf8Json persist locks across refreshes even when listNqasFiles omits top-level lock keys', async () => {
  const {
    LOCK_META_KEY,
    decodeBase64Utf8Json,
    embedLocksIntoRecordsMeta,
    extractLocksFromManifestPayload,
  } = await import('./nqasLogic');

  const initialMeta = {
    'ME A4.1': { department: 'NVBDCP', fileNo: 'F-01', year: '2026' },
  };
  const activeLocks = {
    lockedPoints: { 'ME_A4.1_1': true, 'ME_D8.1_2': true },
    lockedRecords: { 'ME A4.1': true },
    lockedFileIds: { drive_file_99: true },
  };

  // Embedding locks preserves existing Misal Cover metadata
  const embeddedMeta = embedLocksIntoRecordsMeta(initialMeta, activeLocks);
  assert.deepEqual(embeddedMeta['ME A4.1'], initialMeta['ME A4.1']);
  assert.deepEqual(embeddedMeta[LOCK_META_KEY], activeLocks);

  // Legacy listNqasFiles omits top-level lock keys, but keeps recordsMeta
  const legacyListResponse = {
    filesByPoint: {},
    recordsMeta: embeddedMeta,
  };
  const fromLegacy = extractLocksFromManifestPayload(legacyListResponse);
  assert.equal(fromLegacy.hasAuthoritativeLocks, true);
  assert.deepEqual(fromLegacy.locks, activeLocks);

  // When all locks are unlocked and saved, empty embedded/top-level state persists cleanly
  const clearedMeta = embedLocksIntoRecordsMeta(initialMeta, {
    lockedPoints: {},
    lockedRecords: {},
    lockedFileIds: {},
  });
  const afterUnlock = extractLocksFromManifestPayload(
    { recordsMeta: clearedMeta },
    activeLocks
  );
  assert.equal(afterUnlock.hasAuthoritativeLocks, true);
  assert.deepEqual(afterUnlock.locks, {
    lockedPoints: {},
    lockedRecords: {},
    lockedFileIds: {},
  });

  // When a response has neither top-level nor embedded lock info, fallbackLocks are preserved
  const missingLockInfo = extractLocksFromManifestPayload(
    { recordsMeta: initialMeta },
    activeLocks
  );
  assert.equal(missingLockInfo.hasAuthoritativeLocks, false);
  assert.deepEqual(missingLockInfo.locks, activeLocks);

  // Recovering pre-existing top-level locks via getNqasFile base64 JSON (with Marathi UTF-8 text)
  const manifestJson = JSON.stringify({
    version: 1,
    pointNotes: { 'ME_A4.1_1': 'प्राथमिक आरोग्य केंद्र भादा तपासणी पूर्ण' },
    lockedPoints: { 'ME_D8.1_2': true },
    lockedRecords: {},
    lockedFileIds: {},
    recordsMeta: {},
  });
  const base64 = Buffer.from(manifestJson, 'utf-8').toString('base64');
  const decoded = decodeBase64Utf8Json(base64);
  assert.ok(decoded);
  const recovered = extractLocksFromManifestPayload(decoded);
  assert.equal(recovered.hasAuthoritativeLocks, true);
  assert.deepEqual(recovered.locks.lockedPoints, { 'ME_D8.1_2': true });
});

test('buildAreaRadarData and rankAreasNeedingAttention compute Area A-H completion percentages and prioritize lagging areas', async () => {
  const { buildAreaRadarData, rankAreasNeedingAttention } = await import('./nqasLogic');

  const filesByPoint: Record<string, EvidenceFile[]> = {};
  // Complete all 4 points in Area F -> 100%
  const areaFPoints = NQAS_RECORDS_2026.filter((r) => r.areaCode === 'F').flatMap((r) => r.points);
  for (const pt of areaFPoints) {
    filesByPoint[pt.id] = [
      {
        id: `f_${pt.id}`,
        pointId: pt.id,
        name: `${pt.rrNo}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        dataUrl: 'data:application/pdf;base64,JVBERi0=',
        uploadedAt: new Date().toISOString(),
        storageLocation: 'cloud-drive',
      },
    ];
  }

  // Complete 4 of 7 points in Area B -> 57%
  const areaBPoints = NQAS_RECORDS_2026.filter((r) => r.areaCode === 'B').flatMap((r) => r.points);
  for (const pt of areaBPoints.slice(0, 4)) {
    filesByPoint[pt.id] = [
      {
        id: `f_${pt.id}`,
        pointId: pt.id,
        name: `${pt.rrNo}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        dataUrl: 'data:application/pdf;base64,JVBERi0=',
        uploadedAt: new Date().toISOString(),
        storageLocation: 'cloud-drive',
      },
    ];
  }

  const stats = computeNqasStats(NQAS_RECORDS_2026, filesByPoint);
  const radarData = buildAreaRadarData(stats);
  assert.equal(radarData.length, 8);
  assert.deepEqual(
    radarData.map((d) => d.subject),
    ['Area A', 'Area B', 'Area C', 'Area D', 'Area E', 'Area F', 'Area G', 'Area H']
  );

  const areaF = radarData.find((d) => d.areaCode === 'F');
  const areaB = radarData.find((d) => d.areaCode === 'B');
  const areaE = radarData.find((d) => d.areaCode === 'E');
  assert.equal(areaF?.completionPercentage, 100);
  assert.equal(areaF?.attentionLevel, 'strong');
  assert.equal(areaB?.completionPercentage, 57);
  assert.equal(areaB?.attentionLevel, 'moderate');
  assert.equal(areaE?.completionPercentage, 0);
  assert.equal(areaE?.attentionLevel, 'critical');

  // Ranking should put 0% areas ordered by highest pending first (Area E has 110 pending), and Area F (100%) last
  const ranked = rankAreasNeedingAttention(stats);
  assert.equal(ranked[0].areaCode, 'E');
  assert.equal(ranked[ranked.length - 1].areaCode, 'F');
});

test('smartSearchNqas searches RR codes, ME records, registers/MOV, uploaded files, notes, and respects scopes', async () => {
  const { smartSearchNqas, getSmartSearchReasonLabel } = await import('./nqasLogic');

  const pt1 = ALL_NQAS_POINTS.find((p) => p.rrNo === 'RR-001');
  const ptTb = ALL_NQAS_POINTS.find((p) => p.rrNo === 'RR-007');
  assert.ok(pt1 && ptTb);

  const sampleFilesByPoint: Record<string, EvidenceFile[]> = {
    [pt1.id]: [
      {
        id: 'file_mf2_scan',
        pointId: pt1.id,
        name: 'Bhada_Malaria_MF2_April2026.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 24500,
        dataUrl: 'data:application/pdf;base64,JVBERi0=',
        uploadedAt: '2026-04-12T08:00:00Z',
        storageLocation: 'cloud-drive',
      },
    ],
  };

  const sampleNotes: Record<string, string> = {
    [ptTb.id]: 'क्षयरोग निदान व निक्क्षय पोर्टल नोंद २०२६ अद्ययावत',
  };

  // 1. Exact RR code search (even without hyphen "rr001") ranks RR-001 first
  const byRr = smartSearchNqas({
    query: 'rr001',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.ok(byRr.length > 0);
  assert.equal(byRr[0].type, 'point');
  assert.equal(byRr[0].point?.rrNo, 'RR-001');
  assert.ok(byRr[0].matchReasons.includes('rrNo'));

  // 2. Exact ME Record search ("ME A4.1" or "A4.1") ranks record & its points at top
  const byRecord = smartSearchNqas({
    query: 'A4.1',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.ok(byRecord.length > 0);
  assert.equal(byRecord[0].type, 'record');
  assert.equal(byRecord[0].record.recordNo, 'ME A4.1');

  // 3. Register / Means of Verification search ("MF-2" and multi-token "malaria register")
  const byRegister = smartSearchNqas({
    query: 'MF-2',
    scope: 'registers',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.ok(byRegister.length > 0);
  assert.ok(byRegister.some((r) => r.point?.rrNo === 'RR-001'));
  assert.ok(byRegister[0].matchReasons.includes('registerMov'));

  // 4. Uploaded file name search surfaces dedicated file result & parent point
  const byFile = smartSearchNqas({
    query: 'Bhada_Malaria_MF2',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.ok(byFile.some((r) => r.type === 'file' && r.file?.id === 'file_mf2_scan'));

  const filesOnly = smartSearchNqas({
    query: '',
    scope: 'files',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.equal(filesOnly.length, 1);
  assert.equal(filesOnly[0].file?.name, 'Bhada_Malaria_MF2_April2026.pdf');

  // 5. Saved Marathi note search finds the exact point by note text
  const byNote = smartSearchNqas({
    query: 'निक्क्षय पोर्टल',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.ok(byNote.length > 0);
  assert.equal(byNote[0].point?.rrNo, 'RR-007');
  assert.ok(byNote[0].matchReasons.includes('note'));

  // 6. Pending scope excludes completed points (RR-001 has file, RR-007 has note)
  const pendingMalaria = smartSearchNqas({
    query: 'malaria',
    scope: 'pending',
    filesByPoint: sampleFilesByPoint,
    pointNotes: sampleNotes,
  });
  assert.ok(pendingMalaria.length > 0);
  assert.equal(pendingMalaria.some((r) => r.point?.rrNo === 'RR-001'), false);
  assert.equal(pendingMalaria.every((r) => !r.isCompleted), true);

  // 7. Reason labels are non-empty localized strings
  assert.equal(getSmartSearchReasonLabel('registerMov'), 'रजिस्टर / पुरावा (MOV)');
  assert.equal(getSmartSearchReasonLabel('file'), 'अपलोड फाईल');
});

