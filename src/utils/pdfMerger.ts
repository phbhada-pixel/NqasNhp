import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { EvidenceFile, NqasMisalRecord, NqasReferencePoint } from '../data/nqasData';
import {
  buildDriveImageThumbnailUrl,
  buildDrivePreviewUrl,
  extractDriveFileId,
} from './directDriveService';
import { resolveAndCacheEvidenceDataUrl } from './storageService';

const resolvedBytesCache = new Map<string, Uint8Array>();

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64Index = dataUrl.indexOf(';base64,');
  const base64 = base64Index !== -1 ? dataUrl.slice(base64Index + 8) : dataUrl;
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function resolveEvidenceFileBytes(file: EvidenceFile): Promise<Uint8Array> {
  const cacheKey = file.driveFileId || file.id;
  const cached = resolvedBytesCache.get(cacheKey);
  if (cached) return cached;

  if (file.dataUrl && file.dataUrl.startsWith('data:')) {
    const decoded = dataUrlToUint8Array(file.dataUrl);
    resolvedBytesCache.set(cacheKey, decoded);
    return decoded;
  }

  // Try cross-origin Apps Script or AI Studio proxy resolution & IndexedDB caching
  const resolvedDataUrl = await resolveAndCacheEvidenceDataUrl(file);
  if (resolvedDataUrl && resolvedDataUrl.startsWith('data:')) {
    const decoded = dataUrlToUint8Array(resolvedDataUrl);
    resolvedBytesCache.set(cacheKey, decoded);
    return decoded;
  }

  const isStaticGh =
    typeof window !== 'undefined' &&
    (window.location.hostname.endsWith('github.io') ||
      Boolean((window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__));

  if (file.dataUrl && !(isStaticGh && file.dataUrl.startsWith('/api/drive/file/'))) {
    const response = await fetch(file.dataUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch evidence file from Drive (${response.status})`);
    }
    const arrayBuf = await response.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    resolvedBytesCache.set(cacheKey, bytes);
    return bytes;
  }

  throw new Error('Could not load PDF/Photo binary bytes from cross-origin storage');
}

function uint8ArrayToDataUrl(bytes: Uint8Array, mimeType = 'application/pdf'): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

// Sanitizes text to WinAnsi-safe ASCII for standard PDF fonts
function toSafePdfText(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = toSafePdfText(text).split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxCharsPerLine) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Generates a real valid single-page PDF document for demo or quick-evidence testing.
 */
export async function createSampleEvidencePdf(
  point: NqasReferencePoint,
  year = '2026'
): Promise<string> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  // Header border box
  page.drawRectangle({
    x: 40,
    y: height - 130,
    width: width - 80,
    height: 90,
    borderColor: rgb(0.1, 0.25, 0.55),
    borderWidth: 1.5,
    color: rgb(0.95, 0.97, 1),
  });

  page.drawText(`PRIMARY HEALTH CENTRE BHADA - NQAS EVIDENCE RECORD (${year})`, {
    x: 55,
    y: height - 65,
    size: 13,
    font: boldFont,
    color: rgb(0.08, 0.2, 0.48),
  });

  page.drawText(
    `Record No: ${toSafePdfText(point.recordNo)}   |   Ref No: ${toSafePdfText(point.rrNo)}   |   Date: 01/04/${year}`,
    {
      x: 55,
      y: height - 88,
      size: 10,
      font: boldFont,
      color: rgb(0.2, 0.25, 0.35),
    }
  );

  page.drawText(`Area of Concern: ${toSafePdfText(point.areaOfConcern)}`, {
    x: 55,
    y: height - 108,
    size: 9.5,
    font,
    color: rgb(0.3, 0.35, 0.45),
  });

  // Content box
  page.drawText('CHECKLIST REFERENCE POINT:', {
    x: 45,
    y: height - 170,
    size: 10,
    font: boldFont,
    color: rgb(0.1, 0.1, 0.15),
  });

  const descLines = wrapText(`${point.srNo}. ${point.description}`, 75);
  let yCursor = height - 190;
  for (const line of descLines) {
    page.drawText(line, {
      x: 45,
      y: yCursor,
      size: 11,
      font,
      color: rgb(0.15, 0.2, 0.28),
    });
    yCursor -= 16;
  }

  yCursor -= 16;
  page.drawRectangle({
    x: 45,
    y: yCursor - 175,
    width: width - 90,
    height: 170,
    borderColor: rgb(0.75, 0.8, 0.88),
    borderWidth: 1,
    color: rgb(0.99, 0.99, 1),
  });

  page.drawText(`MEANS OF VERIFICATION & COMPLIANCE SUMMARY (${year}-${Number(year) + 1})`, {
    x: 60,
    y: yCursor - 26,
    size: 10.5,
    font: boldFont,
    color: rgb(0.06, 0.45, 0.25),
  });

  const movText = toSafePdfText(point.meansOfVerification || point.description);
  const movLines = wrapText(`Means of Verification: ${movText}`, 72).slice(0, 2);

  const complianceLines = [
    `1. Facility: Primary Health Centre Bhada (National Health Programme Branch)`,
    `2. Standard Reference Code: ${toSafePdfText(point.recordNo)} / ${toSafePdfText(point.rrNo)}`,
    `3. Assessment Method: ${toSafePdfText(point.assessmentMethod || 'RR/SI')}`,
    ...movLines.map((l, idx) => (idx === 0 ? `4. ${l}` : `   ${l}`)),
    `5. Audit Period: 01/04/${year} to 31/03/${Number(year) + 1} (Verified by MO I/C, PHC Bhada)`,
  ];

  let cy = yCursor - 46;
  for (const line of complianceLines) {
    page.drawText(line, {
      x: 60,
      y: cy,
      size: 9.2,
      font,
      color: rgb(0.2, 0.25, 0.3),
    });
    cy -= 16;
  }

  const pdfBytes = await pdfDoc.save();
  return uint8ArrayToDataUrl(pdfBytes, 'application/pdf');
}

/**
 * Generates a clean PNG image data URL on an HTML5 canvas representing a photographed register/certificate for a point.
 */
export function createSampleEvidencePhoto(
  point: NqasReferencePoint,
  year = '2026'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer border
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Top banner
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(20, 20, canvas.width - 40, 82);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`PHC BHADA - NQAS ${year} PHOTOGRAPHIC EVIDENCE`, 42, 55);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#bfdbfe';
  ctx.fillText(
    `Record: ${point.recordNo}  |  Ref: ${point.rrNo}  |  Date: 01/04/${year}`,
    42,
    82
  );

  // Body card
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(42, 125, canvas.width - 84, 380);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 125, canvas.width - 84, 380);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Point #${point.srNo} (${point.rrNo}):`, 64, 165);

  const lines = wrapText(point.description, 65);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#1e293b';
  lines.forEach((l, i) => {
    ctx.fillText(l, 64, 195 + i * 24);
  });

  // Simulated Register / Stamp Table inside photo
  const tableTop = 270;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(64, tableTop, canvas.width - 128, 36);
  ctx.strokeStyle = '#94a3b8';
  ctx.strokeRect(64, tableTop, canvas.width - 128, 140);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('FIELD INSPECTION & REGISTER VERIFICATION LOG (YEAR 2026)', 80, tableTop + 23);

  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('• Office: Primary Health Centre Bhada (प्राथमिक आरोग्य केंद्र भादा)', 80, tableTop + 58);
  ctx.fillText('• Branch: National Health Programme (राष्ट्रीय आरोग्य कार्यक्रम)', 80, tableTop + 82);
  ctx.fillText(`• Verification Period: 01/04/${year} - 31/03/${Number(year) + 1}`, 80, tableTop + 106);
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('✓ Verified & Geotagged Photo Evidence Uploaded for NQAS 2026', 80, tableTop + 128);

  // Verified Seal
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(canvas.width - 230, 440, 165, 46);
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('NQAS 2026 VERIFIED', canvas.width - 216, 468);

  return canvas.toDataURL('image/png');
}

/**
 * Merges a Misal Cover Record (or a subset of points) and all their uploaded PDFs and Photos
 * into a single unified PDF document ("एकत्रित PDF") and returns a Blob URL + Uint8Array.
 */
export async function buildCombinedPdfForRecord(
  record: NqasMisalRecord,
  filesByPoint: Record<string, EvidenceFile[]>,
  onlyPointId?: string
): Promise<{ blobUrl: string; pdfBytes: Uint8Array; pageCount: number; fileCount: number }> {
  const mergedPdf = await PDFDocument.create();
  const font = await mergedPdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await mergedPdf.embedFont(StandardFonts.HelveticaBold);

  const targetPoints = onlyPointId
    ? record.points.filter((p) => p.id === onlyPointId)
    : record.points;

  // Page 1: Official 2026 Misal Cover Sheet
  const coverPage = mergedPdf.addPage([595.28, 841.89]); // A4 Portrait
  const { width, height } = coverPage.getSize();

  // Header boxes matching the attached Misal Cover PDF layout
  coverPage.drawRectangle({
    x: 165,
    y: height - 55,
    width: 265,
    height: 26,
    borderColor: rgb(0.15, 0.25, 0.45),
    borderWidth: 1.2,
  });
  coverPage.drawText('MISAL COVER (NQAS 2026)', {
    x: 205,
    y: height - 46,
    size: 13,
    font: boldFont,
    color: rgb(0.12, 0.25, 0.55),
  });

  coverPage.drawRectangle({
    x: 135,
    y: height - 84,
    width: 325,
    height: 25,
    borderColor: rgb(0.15, 0.25, 0.45),
    borderWidth: 1.2,
  });
  coverPage.drawText('Office: Primary Health Centre Bhada (PHC Bhada)', {
    x: 150,
    y: height - 75,
    size: 11,
    font: boldFont,
    color: rgb(0.12, 0.22, 0.48),
  });

  // Row 1: Branch & Year 2026
  coverPage.drawRectangle({
    x: 35,
    y: height - 118,
    width: 270,
    height: 25,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText('Branch: National Health Programme', {
    x: 42,
    y: height - 109,
    size: 10,
    font: boldFont,
    color: rgb(0.1, 0.2, 0.45),
  });

  coverPage.drawRectangle({
    x: 310,
    y: height - 118,
    width: 250,
    height: 25,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText(`Year: ${toSafePdfText(record.year || '2026')}`, {
    x: 318,
    y: height - 109,
    size: 11,
    font: boldFont,
    color: rgb(0.1, 0.2, 0.45),
  });

  // Row 2: Department, File No, Record No
  coverPage.drawRectangle({
    x: 35,
    y: height - 146,
    width: 175,
    height: 24,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText(`Dept: ${toSafePdfText(record.department || 'PHC Bhada')}`, {
    x: 42,
    y: height - 138,
    size: 9.5,
    font: boldFont,
  });

  coverPage.drawRectangle({
    x: 214,
    y: height - 146,
    width: 160,
    height: 24,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText(`File No: ${toSafePdfText(record.fileNo)}`, {
    x: 220,
    y: height - 138,
    size: 9.5,
    font: boldFont,
  });

  coverPage.drawRectangle({
    x: 378,
    y: height - 146,
    width: 182,
    height: 24,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText(`Record No: ${toSafePdfText(record.recordNo)}`, {
    x: 384,
    y: height - 138,
    size: 10.5,
    font: boldFont,
    color: rgb(0.05, 0.05, 0.1),
  });

  // Row 3: Start Date, Subject, End Date
  coverPage.drawRectangle({
    x: 35,
    y: height - 200,
    width: 100,
    height: 46,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText('Start Date', {
    x: 55,
    y: height - 168,
    size: 9,
    font: boldFont,
    color: rgb(0.1, 0.2, 0.45),
  });
  coverPage.drawText(toSafePdfText(record.startDate || '01/04/2026'), {
    x: 52,
    y: height - 188,
    size: 9.5,
    font: boldFont,
  });

  coverPage.drawRectangle({
    x: 138,
    y: height - 200,
    width: 318,
    height: 46,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText('Subject', {
    x: 270,
    y: height - 168,
    size: 9,
    font: boldFont,
    color: rgb(0.1, 0.2, 0.45),
  });
  coverPage.drawText(toSafePdfText(record.subject), {
    x: 146,
    y: height - 188,
    size: 10.5,
    font: boldFont,
  });

  coverPage.drawRectangle({
    x: 459,
    y: height - 200,
    width: 101,
    height: 46,
    borderColor: rgb(0.2, 0.2, 0.2),
    borderWidth: 1,
  });
  coverPage.drawText('End Date', {
    x: 486,
    y: height - 168,
    size: 9,
    font: boldFont,
    color: rgb(0.1, 0.2, 0.45),
  });
  coverPage.drawText(toSafePdfText(record.endDate || '31/03/2027'), {
    x: 480,
    y: height - 188,
    size: 9.5,
    font,
  });

  // Table Header
  let tableY = height - 236;
  coverPage.drawRectangle({
    x: 35,
    y: tableY,
    width: 45,
    height: 26,
    borderColor: rgb(0.15, 0.15, 0.15),
    borderWidth: 1,
    color: rgb(0.94, 0.96, 0.99),
  });
  coverPage.drawText('Sr No', { x: 44, y: tableY + 9, size: 9, font: boldFont });

  coverPage.drawRectangle({
    x: 80,
    y: tableY,
    width: 325,
    height: 26,
    borderColor: rgb(0.15, 0.15, 0.15),
    borderWidth: 1,
    color: rgb(0.94, 0.96, 0.99),
  });
  coverPage.drawText('Description of Reference', {
    x: 180,
    y: tableY + 9,
    size: 9,
    font: boldFont,
  });

  coverPage.drawRectangle({
    x: 405,
    y: tableY,
    width: 75,
    height: 26,
    borderColor: rgb(0.15, 0.15, 0.15),
    borderWidth: 1,
    color: rgb(0.94, 0.96, 0.99),
  });
  coverPage.drawText('Ref No', { x: 425, y: tableY + 9, size: 9, font: boldFont });

  coverPage.drawRectangle({
    x: 480,
    y: tableY,
    width: 80,
    height: 26,
    borderColor: rgb(0.15, 0.15, 0.15),
    borderWidth: 1,
    color: rgb(0.94, 0.96, 0.99),
  });
  coverPage.drawText('Status / Files', { x: 488, y: tableY + 9, size: 8.5, font: boldFont });

  let currentPage = coverPage;
  let yCursor = tableY;

  for (const pt of targetPoints) {
    const ptFiles = filesByPoint[pt.id] || [];
    const lines = wrapText(pt.description, 56);
    const rowHeight = Math.max(26, lines.length * 13 + 10);

    if (yCursor - rowHeight < 50) {
      currentPage = mergedPdf.addPage([595.28, 841.89]);
      yCursor = height - 50;
    }

    yCursor -= rowHeight;

    // Draw cells
    currentPage.drawRectangle({
      x: 35,
      y: yCursor,
      width: 45,
      height: rowHeight,
      borderColor: rgb(0.2, 0.2, 0.2),
      borderWidth: 0.8,
    });
    currentPage.drawText(String(pt.srNo), {
      x: 52,
      y: yCursor + rowHeight - 16,
      size: 9.5,
      font: boldFont,
    });

    currentPage.drawRectangle({
      x: 80,
      y: yCursor,
      width: 325,
      height: rowHeight,
      borderColor: rgb(0.2, 0.2, 0.2),
      borderWidth: 0.8,
    });
    lines.forEach((line, idx) => {
      currentPage.drawText(line, {
        x: 86,
        y: yCursor + rowHeight - 15 - idx * 13,
        size: 9.2,
        font,
      });
    });

    currentPage.drawRectangle({
      x: 405,
      y: yCursor,
      width: 75,
      height: rowHeight,
      borderColor: rgb(0.2, 0.2, 0.2),
      borderWidth: 0.8,
    });
    currentPage.drawText(toSafePdfText(pt.rrNo), {
      x: 413,
      y: yCursor + rowHeight - 16,
      size: 9,
      font: boldFont,
    });

    currentPage.drawRectangle({
      x: 480,
      y: yCursor,
      width: 80,
      height: rowHeight,
      borderColor: rgb(0.2, 0.2, 0.2),
      borderWidth: 0.8,
    });
    const statusText = ptFiles.length > 0 ? `DONE (${ptFiles.length})` : 'PENDING';
    currentPage.drawText(statusText, {
      x: 488,
      y: yCursor + rowHeight - 16,
      size: 8.5,
      font: boldFont,
      color: ptFiles.length > 0 ? rgb(0.08, 0.5, 0.24) : rgb(0.75, 0.3, 0.05),
    });
  }

  // Append all uploaded PDFs and Photos for each point in sequential order
  let totalFilesMerged = 0;

  for (const pt of targetPoints) {
    const ptFiles = filesByPoint[pt.id] || [];
    for (const file of ptFiles) {
      try {
        const rawBytes = await resolveEvidenceFileBytes(file);
        if (file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          const uploadedPdf = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
          const copiedPages = await mergedPdf.copyPages(
            uploadedPdf,
            uploadedPdf.getPageIndices()
          );
          for (const cp of copiedPages) {
            // Stamp top-right header with NQAS 2026 Record & Point Reference
            const { width: pw, height: ph } = cp.getSize();
            cp.drawRectangle({
              x: pw - 230,
              y: ph - 24,
              width: 220,
              height: 18,
              color: rgb(0.1, 0.22, 0.5),
            });
            cp.drawText(
              `NQAS 2026 | ${toSafePdfText(pt.recordNo)} | ${toSafePdfText(pt.rrNo)}`,
              {
                x: pw - 222,
                y: ph - 18,
                size: 8,
                font: boldFont,
                color: rgb(1, 1, 1),
              }
            );
            mergedPdf.addPage(cp);
          }
          totalFilesMerged += 1;
        } else {
          // Image file (PNG or JPEG): embed onto a dedicated A4 page with NQAS metadata header
          const imgPage = mergedPdf.addPage([595.28, 841.89]);
          const { width: pw, height: ph } = imgPage.getSize();

          // Header banner on photo page
          imgPage.drawRectangle({
            x: 35,
            y: ph - 85,
            width: pw - 70,
            height: 55,
            color: rgb(0.95, 0.97, 1),
            borderColor: rgb(0.15, 0.3, 0.6),
            borderWidth: 1,
          });
          imgPage.drawText(
            `NQAS 2026 PHOTO EVIDENCE — ${toSafePdfText(pt.recordNo)} (${toSafePdfText(pt.rrNo)})`,
            {
              x: 45,
              y: ph - 50,
              size: 11,
              font: boldFont,
              color: rgb(0.1, 0.22, 0.5),
            }
          );
          const shortDesc = toSafePdfText(`${pt.srNo}. ${pt.description}`).slice(0, 82);
          imgPage.drawText(shortDesc, {
            x: 45,
            y: ph - 66,
            size: 9,
            font,
            color: rgb(0.2, 0.25, 0.35),
          });
          imgPage.drawText(`File: ${toSafePdfText(file.name)}`, {
            x: 45,
            y: ph - 79,
            size: 8,
            font,
            color: rgb(0.4, 0.45, 0.55),
          });

          const isPng =
            file.mimeType === 'image/png' ||
            file.dataUrl.startsWith('data:image/png');
          const embeddedImage = isPng
            ? await mergedPdf.embedPng(rawBytes)
            : await mergedPdf.embedJpg(rawBytes);

          const maxImgWidth = pw - 80;
          const maxImgHeight = ph - 150;
          const imgDims = embeddedImage.scaleToFit(maxImgWidth, maxImgHeight);

          imgPage.drawImage(embeddedImage, {
            x: (pw - imgDims.width) / 2,
            y: ph - 110 - imgDims.height,
            width: imgDims.width,
            height: imgDims.height,
          });
          totalFilesMerged += 1;
        }
      } catch (err) {
        console.error('Failed to merge evidence file into PDF:', file.name, err);
      }
    }
  }

  const pdfBytes = await mergedPdf.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  return {
    blobUrl,
    pdfBytes,
    pageCount: mergedPdf.getPageCount(),
    fileCount: totalFilesMerged,
  };
}

export interface ContinuousEvidencePage {
  id: string;
  pageNumberInCombined: number; // 2, 3, 4... (Page 1 is Misal Cover 2026)
  file: EvidenceFile;
  point: NqasReferencePoint;
  isPdf: boolean;
  pageNumberInFile: number; // 1..totalPagesInFile
  totalPagesInFile: number;
  renderedImageUrl: string | null; // High-resolution PNG data URL of this PDF page or photo
  singlePagePdfUrl: string | null; // Blob URL for this individual PDF page
  fullFilePdfUrl: string | null; // Blob URL for the complete source PDF
}

interface PdfJsViewport {
  width: number;
  height: number;
}

interface PdfJsPage {
  getViewport: (opts: { scale: number }) => PdfJsViewport;
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfJsViewport;
  }) => { promise: Promise<void> };
}

interface PdfJsDocument {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfJsPage>;
}

interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: { data: Uint8Array }) => { promise: Promise<PdfJsDocument> };
}

let pdfJsLoadPromise: Promise<PdfJsLib | null> | null = null;

function loadPdfJsLib(): Promise<PdfJsLib | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const win = window as unknown as { pdfjsLib?: PdfJsLib };
  if (win.pdfjsLib) {
    return Promise.resolve(win.pdfjsLib);
  }
  if (pdfJsLoadPromise) {
    return pdfJsLoadPromise;
  }
  pdfJsLoadPromise = new Promise<PdfJsLib | null>((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    script.onload = () => {
      if (win.pdfjsLib) {
        win.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(win.pdfjsLib);
      } else {
        resolve(null);
      }
    };
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
  return pdfJsLoadPromise;
}

/**
 * Renders every page of a PDF binary into high-resolution PNG Data URLs so that
 * original PDF pages open continuously inline on both PC and Mobile without downloading.
 */
export async function renderPdfBytesToPageImages(
  rawBytes: Uint8Array
): Promise<string[]> {
  try {
    const pdfjsLib = await loadPdfJsLib();
    if (!pdfjsLib) return [];

    // Clone Uint8Array so PDF.js worker transfer doesn't detach rawBytes.buffer
    const clonedBytes = new Uint8Array(rawBytes.byteLength);
    clonedBytes.set(rawBytes);

    const pdfDoc = await pdfjsLib.getDocument({ data: clonedBytes }).promise;
    const pageImages: string[] = [];

    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      const page = await pdfDoc.getPage(pageNo);
      const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      pageImages.push(canvas.toDataURL('image/png'));
    }

    return pageImages;
  } catch (err) {
    console.warn('PDF.js page image render fallback:', err);
    return [];
  }
}

/**
 * Expands all uploaded evidence files (Photos and multi-page PDFs) into a continuous sequence
 * of inline page sheets so original PDF pages open directly in the Combined File stream.
 */
export async function expandEvidenceFilesIntoContinuousPages(
  items: Array<{ file: EvidenceFile; point: NqasReferencePoint }>
): Promise<ContinuousEvidencePage[]> {
  const continuousPages: ContinuousEvidencePage[] = [];
  let nextCombinedPageNo = 2; // Page 1 is always Misal Cover 2026

  for (const { file, point } of items) {
    const isPdf =
      file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const driveId =
      file.driveFileId || extractDriveFileId(file.remoteUrl || file.dataUrl || file.id);

    if (!isPdf) {
      let imageSrc = file.dataUrl;
      if (!imageSrc || !imageSrc.startsWith('data:')) {
        const resolved = await resolveAndCacheEvidenceDataUrl(file);
        if (resolved) {
          imageSrc = resolved;
        } else if (driveId) {
          imageSrc = buildDriveImageThumbnailUrl(driveId);
        }
      }
      continuousPages.push({
        id: `${file.id}_page_1`,
        pageNumberInCombined: nextCombinedPageNo++,
        file,
        point,
        isPdf: false,
        pageNumberInFile: 1,
        totalPagesInFile: 1,
        renderedImageUrl: imageSrc || null,
        singlePagePdfUrl: null,
        fullFilePdfUrl: null,
      });
      continue;
    }

    try {
      const rawBytes = await resolveEvidenceFileBytes(file);
      const fullPdfBlob = new Blob([new Uint8Array(rawBytes)], {
        type: 'application/pdf',
      });
      const fullFilePdfUrl = URL.createObjectURL(fullPdfBlob);

      const [renderedImages, srcDoc] = await Promise.all([
        renderPdfBytesToPageImages(rawBytes),
        PDFDocument.load(rawBytes, { ignoreEncryption: true }),
      ]);

      const totalPages = Math.max(1, srcDoc.getPageCount(), renderedImages.length);

      for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
        let singlePagePdfUrl: string | null = null;
        if (pageIdx < srcDoc.getPageCount()) {
          try {
            const singleDoc = await PDFDocument.create();
            const [copiedPage] = await singleDoc.copyPages(srcDoc, [pageIdx]);
            singleDoc.addPage(copiedPage);
            const singleBytes = await singleDoc.save();
            singlePagePdfUrl = URL.createObjectURL(
              new Blob([new Uint8Array(singleBytes)], { type: 'application/pdf' })
            );
          } catch {
            singlePagePdfUrl = fullFilePdfUrl;
          }
        } else {
          singlePagePdfUrl = fullFilePdfUrl;
        }

        continuousPages.push({
          id: `${file.id}_page_${pageIdx + 1}`,
          pageNumberInCombined: nextCombinedPageNo++,
          file,
          point,
          isPdf: true,
          pageNumberInFile: pageIdx + 1,
          totalPagesInFile: totalPages,
          renderedImageUrl: renderedImages[pageIdx] || null,
          singlePagePdfUrl,
          fullFilePdfUrl,
        });
      }
    } catch (err) {
      console.warn('Fallback inline PDF page for', file.name, err);
      const fallbackUrl = driveId
        ? buildDrivePreviewUrl(driveId)
        : file.dataUrl && !file.dataUrl.startsWith('/api/drive/file/')
        ? file.dataUrl
        : null;
      continuousPages.push({
        id: `${file.id}_page_1`,
        pageNumberInCombined: nextCombinedPageNo++,
        file,
        point,
        isPdf: true,
        pageNumberInFile: 1,
        totalPagesInFile: 1,
        renderedImageUrl: null,
        singlePagePdfUrl: fallbackUrl,
        fullFilePdfUrl: fallbackUrl,
      });
    }
  }

  return continuousPages;
}

