import { getBaseName } from '../utils/downloadFile';

let pdfjsLibPromise = null;
let pdfLibPromise = null;
let jsZipPromise = null;

export async function loadPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, workerModule]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
      return pdfjs;
    });
  }
  return pdfjsLibPromise;
}

export async function loadPdfLib() {
  if (!pdfLibPromise) {
    pdfLibPromise = import('pdf-lib');
  }
  return pdfLibPromise;
}

export async function loadJSZip() {
  if (!jsZipPromise) {
    jsZipPromise = import('jszip').then((m) => m.default || m);
  }
  return jsZipPromise;
}

/**
 * Translate low-level pdf-lib / pdfjs errors into clear, actionable messages.
 */
export function formatPdfError(err, filename = 'document') {
  const msg = String(err?.message || err || '');
  const name = String(err?.name || '');

  if (
    name === 'PasswordException' ||
    /password|encrypted/i.test(msg)
  ) {
    return `"${filename}" is password-protected or encrypted. Unlock the PDF before processing it.`;
  }
  if (/invalid pdf|missing pdf|unexpected|corrupt|header/i.test(msg)) {
    return `"${filename}" appears to be corrupted or is not a valid PDF structure.`;
  }
  if (/memory|allocation/i.test(msg)) {
    return `Browser memory limit reached while processing "${filename}". Try a smaller file or fewer pages.`;
  }
  return msg || `Failed to process "${filename}".`;
}

/**
 * Convert #rrggbb hex string to pdf-lib rgb(r, g, b) values in [0, 1].
 */
function hexToRgbTuple(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

/**
 * Load a PDF File into PDF.js for rendering/inspection.
 */
export async function openPdfDocument(file) {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);
  try {
    const loadingTask = pdfjs.getDocument({ data });
    const pdfDoc = await loadingTask.promise;
    return { pdfDoc, numPages: pdfDoc.numPages };
  } catch (err) {
    throw new Error(formatPdfError(err, file.name));
  }
}

/**
 * Render a PDF.js page onto a target <canvas>.
 */
export async function renderPageToCanvas(pdfDoc, pageNumber, canvas, scale = 1.25, extraRotation = 0) {
  const page = await pdfDoc.getPage(pageNumber);
  const baseRotation = page.rotate || 0;
  const totalRotation = (baseRotation + extraRotation + 360) % 360;
  const viewport = page.getViewport({ scale, rotation: totalRotation });

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
  canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewport.width, viewport.height);

  const renderTask = page.render({ canvasContext: ctx, viewport });
  await renderTask.promise;
  return { width: viewport.width, height: viewport.height };
}

/**
 * Render a PDF.js page to a compressed Blob (JPG or PNG) and clean up offscreen canvas.
 */
export async function renderPageToImageBlob(
  pdfDoc,
  pageNumber,
  { scale = 1.5, mimeType = 'image/jpeg', quality = 0.9 } = {}
) {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  try {
    const ctx = canvas.getContext('2d');
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode image from canvas.'))),
        mimeType,
        quality
      );
    });

    return {
      blob,
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Load a PDF File into pdf-lib safely.
 */
async function loadSourcePdfLib(file) {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  try {
    return await PDFDocument.load(bytes);
  } catch (err) {
    throw new Error(formatPdfError(err, file.name));
  }
}

/**
 * Merge multiple PDF files in order.
 */
export async function mergePdfs(files, onProgress) {
  const { PDFDocument } = await loadPdfLib();
  const merged = await PDFDocument.create();

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const src = await loadSourcePdfLib(file);
    const copiedPages = await merged.copyPages(src, src.getPageIndices());
    for (const page of copiedPages) {
      merged.addPage(page);
    }
    if (onProgress) {
      onProgress(((i + 1) / files.length) * 100);
    }
  }

  return merged.save();
}

/**
 * Split a PDF into separate documents matching page number groups (1-based).
 */
export async function splitPdfByGroups(file, groups, onProgress) {
  const { PDFDocument } = await loadPdfLib();
  const src = await loadSourcePdfLib(file);
  const baseName = getBaseName(file.name);
  const results = [];

  for (let i = 0; i < groups.length; i += 1) {
    const group = groups[i];
    const outDoc = await PDFDocument.create();
    const zeroIndices = group.map((p) => p - 1);
    const copied = await outDoc.copyPages(src, zeroIndices);
    for (const page of copied) {
      outDoc.addPage(page);
    }
    const bytes = await outDoc.save();
    const label =
      group.length === 1
        ? `page-${group[0]}`
        : `pages-${group[0]}-${group[group.length - 1]}`;
    results.push({
      filename: `${baseName}_${label}.pdf`,
      bytes,
      pageCount: group.length,
      label: group.length === 1 ? `Page ${group[0]}` : `Pages ${group[0]}-${group[group.length - 1]}`,
    });

    if (onProgress) {
      onProgress(((i + 1) / groups.length) * 100);
    }
  }

  return results;
}

/**
 * Build a ZIP archive from [{ filename, data (Blob|Uint8Array) }].
 */
export async function createZipArchive(items) {
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  for (const item of items) {
    zip.file(item.filename, item.data);
  }
  return zip.generateAsync({ type: 'blob' });
}

/**
 * Create a new PDF from an ordered list of page operations:
 * pageSpecs = [{ pageIndex (0-based), rotateDelta (0|90|180|270) }]
 */
export async function buildPdfFromPageSpecs(file, pageSpecs, onProgress) {
  if (!pageSpecs || pageSpecs.length === 0) {
    throw new Error('At least one page must remain in the PDF.');
  }

  const { PDFDocument, degrees } = await loadPdfLib();
  const src = await loadSourcePdfLib(file);
  const outDoc = await PDFDocument.create();
  const indices = pageSpecs.map((spec) => spec.pageIndex);
  const copiedPages = await outDoc.copyPages(src, indices);

  for (let i = 0; i < copiedPages.length; i += 1) {
    const page = copiedPages[i];
    const delta = pageSpecs[i].rotateDelta || 0;
    if (delta !== 0) {
      const currentAngle = page.getRotation().angle || 0;
      page.setRotation(degrees((currentAngle + delta + 360) % 360));
    }
    outDoc.addPage(page);
    if (onProgress) {
      onProgress(((i + 1) / copiedPages.length) * 100);
    }
  }

  return outDoc.save();
}

/**
 * Add text or image watermark to PDF pages.
 */
export async function addWatermarkToPdf(file, options, onProgress) {
  const { PDFDocument, StandardFonts, degrees, rgb } = await loadPdfLib();
  const doc = await loadSourcePdfLib(file);
  const pages = doc.getPages();
  const totalPages = pages.length;

  const targetSet =
    options.pageSelection === 'custom' && Array.isArray(options.selectedPages)
      ? new Set(options.selectedPages)
      : null;

  let font = null;
  let embeddedImage = null;

  if (options.mode === 'image' && options.imageFile) {
    const imgBytes = await options.imageFile.arrayBuffer();
    const isPng =
      options.imageFile.type === 'image/png' ||
      options.imageFile.name.toLowerCase().endsWith('.png');
    embeddedImage = isPng ? await doc.embedPng(imgBytes) : await doc.embedJpg(imgBytes);
  } else {
    font = await doc.embedFont(StandardFonts.HelveticaBold);
  }

  const [r, g, b] = hexToRgbTuple(options.color);
  const textColor = rgb(r, g, b);
  const opacity = Math.max(0.05, Math.min(1, Number(options.opacity) || 0.35));
  const rotationDeg = Number(options.rotation) || 0;
  const fontSize = Math.max(8, Math.min(160, Number(options.fontSize) || 44));
  const imageScale = Math.max(0.1, Math.min(1, (Number(options.imageScale) || 35) / 100));

  for (let i = 0; i < totalPages; i += 1) {
    const pageNum = i + 1;
    if (targetSet && !targetSet.has(pageNum)) {
      if (onProgress) onProgress(((i + 1) / totalPages) * 100);
      continue;
    }

    const page = pages[i];
    const { width, height } = page.getSize();

    if (embeddedImage) {
      const targetWidth = width * imageScale;
      const ratio = embeddedImage.height / embeddedImage.width;
      const targetHeight = targetWidth * ratio;
      const coords = computePlacement(
        options.position,
        width,
        height,
        targetWidth,
        targetHeight
      );
      page.drawImage(embeddedImage, {
        x: coords.x,
        y: coords.y,
        width: targetWidth,
        height: targetHeight,
        opacity,
        rotate: degrees(rotationDeg),
      });
    } else if (options.text?.trim()) {
      const text = options.text.trim();
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      const textHeight = font.heightAtSize(fontSize);

      if (options.position === 'tile') {
        const stepX = Math.max(textWidth + 80, width / 2.2);
        const stepY = Math.max(textHeight + 90, height / 3);
        for (let y = stepY / 2; y < height; y += stepY) {
          for (let x = 40; x < width; x += stepX) {
            page.drawText(text, {
              x,
              y,
              size: fontSize * 0.75,
              font,
              color: textColor,
              opacity,
              rotate: degrees(rotationDeg),
            });
          }
        }
      } else {
        const coords = computePlacement(
          options.position,
          width,
          height,
          textWidth,
          textHeight
        );
        page.drawText(text, {
          x: coords.x,
          y: coords.y,
          size: fontSize,
          font,
          color: textColor,
          opacity,
          rotate: degrees(rotationDeg),
        });
      }
    }

    if (onProgress) onProgress(((i + 1) / totalPages) * 100);
  }

  return doc.save();
}

function computePlacement(position, pageW, pageH, itemW, itemH, margin = 36) {
  switch (position) {
    case 'top-left':
      return { x: margin, y: pageH - margin - itemH };
    case 'top-center':
      return { x: (pageW - itemW) / 2, y: pageH - margin - itemH };
    case 'top-right':
      return { x: pageW - margin - itemW, y: pageH - margin - itemH };
    case 'bottom-left':
      return { x: margin, y: margin };
    case 'bottom-center':
      return { x: (pageW - itemW) / 2, y: margin };
    case 'bottom-right':
      return { x: pageW - margin - itemW, y: margin };
    case 'center':
    default:
      return { x: (pageW - itemW) / 2, y: (pageH - itemH) / 2 };
  }
}

/**
 * Add customizable page numbers to a PDF.
 */
export async function addPageNumbersToPdf(file, options, onProgress) {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const doc = await loadSourcePdfLib(file);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  const [r, g, b] = hexToRgbTuple(options.color);
  const color = rgb(r, g, b);
  const fontSize = Math.max(8, Math.min(48, Number(options.fontSize) || 12));
  const startNum = Number.isFinite(Number(options.startNumber)) ? Number(options.startNumber) : 1;
  const prefix = options.prefix || '';
  const suffix = options.suffix || '';
  const skipCover = Boolean(options.skipCover);

  let numberCursor = startNum;

  for (let i = 0; i < pages.length; i += 1) {
    if (skipCover && i === 0) {
      if (onProgress) onProgress(((i + 1) / pages.length) * 100);
      continue;
    }

    const page = pages[i];
    const { width, height } = page.getSize();
    const label = `${prefix}${numberCursor}${suffix}`;
    const textWidth = font.widthOfTextAtSize(label, fontSize);
    const textHeight = font.heightAtSize(fontSize);
    const coords = computePlacement(options.position, width, height, textWidth, textHeight, 24);

    page.drawText(label, {
      x: Math.max(10, coords.x),
      y: Math.max(10, coords.y),
      size: fontSize,
      font,
      color,
    });

    numberCursor += 1;
    if (onProgress) onProgress(((i + 1) / pages.length) * 100);
  }

  return doc.save();
}

/**
 * Crop PDF pages by margins (in points) or preset sizes.
 */
export async function cropPdfPages(file, options, onProgress) {
  const doc = await loadSourcePdfLib(file);
  const pages = doc.getPages();
  const targetSet =
    options.pageSelection === 'custom' && Array.isArray(options.selectedPages)
      ? new Set(options.selectedPages)
      : null;

  const top = Math.max(0, Number(options.top) || 0);
  const right = Math.max(0, Number(options.right) || 0);
  const bottom = Math.max(0, Number(options.bottom) || 0);
  const left = Math.max(0, Number(options.left) || 0);

  for (let i = 0; i < pages.length; i += 1) {
    const pageNum = i + 1;
    if (targetSet && !targetSet.has(pageNum)) {
      if (onProgress) onProgress(((i + 1) / pages.length) * 100);
      continue;
    }

    const page = pages[i];
    const currentBox = page.getCropBox() || page.getMediaBox();
    const newX = currentBox.x + left;
    const newY = currentBox.y + bottom;
    const newW = currentBox.width - left - right;
    const newH = currentBox.height - top - bottom;

    if (newW < 20 || newH < 20) {
      throw new Error(
        `Crop margins on page ${pageNum} are too large (resulting size ${Math.round(
          newW
        )}x${Math.round(newH)} pt is below 20 pt minimum).`
      );
    }

    page.setCropBox(newX, newY, newW, newH);
    page.setMediaBox(newX, newY, newW, newH);

    if (onProgress) onProgress(((i + 1) / pages.length) * 100);
  }

  return doc.save();
}

/**
 * Realistic client-side PDF compression.
 * - Low: lossless structural rebuild + object streams via pdf-lib (keeps selectable text).
 * - Medium / High: rasterizes pages and embeds JPEG images at reduced resolution/quality.
 * Never fakes reduction; reports true byte comparison.
 */
export async function compressPdf(file, level = 'medium', onProgress) {
  const originalSize = file.size;
  const originalBytes = new Uint8Array(await file.arrayBuffer());

  if (level === 'low') {
    const { PDFDocument } = await loadPdfLib();
    let srcDoc;
    try {
      srcDoc = await PDFDocument.load(originalBytes);
    } catch (err) {
      throw new Error(formatPdfError(err, file.name));
    }
    if (onProgress) onProgress(50);

    // Strip redundant metadata bloat and enable object stream compression
    const rebuilt = await PDFDocument.create();
    const copied = await rebuilt.copyPages(srcDoc, srcDoc.getPageIndices());
    for (const p of copied) rebuilt.addPage(p);
    const outBytes = await rebuilt.save({ useObjectStreams: true });
    if (onProgress) onProgress(100);

    return buildCompressionReport(originalBytes, outBytes, originalSize, 'lossless');
  }

  const preset =
    level === 'high'
      ? { scale: 1.0, quality: 0.5 }
      : { scale: 1.35, quality: 0.72 };

  const { pdfDoc, numPages } = await openPdfDocument(file);
  const { PDFDocument } = await loadPdfLib();
  const outDoc = await PDFDocument.create();

  try {
    for (let p = 1; p <= numPages; p += 1) {
      const page = await pdfDoc.getPage(p);
      const baseViewport = page.getViewport({ scale: 1 });
      const { blob } = await renderPageToImageBlob(pdfDoc, p, {
        scale: preset.scale,
        mimeType: 'image/jpeg',
        quality: preset.quality,
      });

      const jpgBytes = await blob.arrayBuffer();
      const embedded = await outDoc.embedJpg(jpgBytes);
      const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      if (onProgress) {
        onProgress((p / numPages) * 95);
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  const outBytes = await outDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);

  return buildCompressionReport(originalBytes, outBytes, originalSize, 'rasterized');
}

function buildCompressionReport(originalBytes, outBytes, originalSize, modeUsed) {
  const finalSize = outBytes.length;
  const savedBytes = originalSize - finalSize;
  const wasReduced = finalSize < originalSize;
  const reductionPercent = wasReduced
    ? Number(((savedBytes / originalSize) * 100).toFixed(1))
    : 0;

  return {
    bytes: outBytes,
    originalBytes,
    originalSize,
    finalSize,
    savedBytes: Math.max(0, savedBytes),
    reductionPercent,
    wasReduced,
    modeUsed,
  };
}

/**
 * Inspect PDF metadata, page dimensions, and orientation.
 */
export async function inspectPdfInfo(file) {
  const doc = await loadSourcePdfLib(file);
  const pages = doc.getPages();
  const pageDetails = pages.map((page, index) => {
    const { width, height } = page.getSize();
    const rotation = page.getRotation().angle || 0;
    const effectiveW = rotation === 90 || rotation === 270 ? height : width;
    const effectiveH = rotation === 90 || rotation === 270 ? width : height;
    const orientation =
      Math.abs(effectiveW - effectiveH) < 2
        ? 'Square'
        : effectiveW > effectiveH
          ? 'Landscape'
          : 'Portrait';

    return {
      pageNumber: index + 1,
      widthPt: Math.round(effectiveW),
      heightPt: Math.round(effectiveH),
      widthMm: Math.round((effectiveW * 25.4) / 72),
      heightMm: Math.round((effectiveH * 25.4) / 72),
      widthIn: (effectiveW / 72).toFixed(2),
      heightIn: (effectiveH / 72).toFixed(2),
      rotation,
      orientation,
    };
  });

  const formatDate = (d) => {
    if (!d) return 'Not specified';
    try {
      return d.toLocaleString();
    } catch {
      return String(d);
    }
  };

  return {
    fileName: file.name,
    fileSize: file.size,
    pageCount: pages.length,
    metadata: {
      title: doc.getTitle() || 'Not specified',
      author: doc.getAuthor() || 'Not specified',
      subject: doc.getSubject() || 'Not specified',
      keywords: doc.getKeywords() || 'Not specified',
      creator: doc.getCreator() || 'Not specified',
      producer: doc.getProducer() || 'Not specified',
      creationDate: formatDate(doc.getCreationDate()),
      modificationDate: formatDate(doc.getModificationDate()),
    },
    pages: pageDetails,
  };
}

/**
 * Extract selectable text from every page of a PDF using PDF.js.
 */
export async function extractTextFromPdf(file, onProgress) {
  const { pdfDoc, numPages } = await openPdfDocument(file);
  const pages = [];
  let totalChars = 0;

  try {
    for (let p = 1; p <= numPages; p += 1) {
      const page = await pdfDoc.getPage(p);
      const textContent = await page.getTextContent();

      let lastY = null;
      const lines = [];
      let currentLine = [];

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const y = item.transform?.[5];
        if (lastY !== null && typeof y === 'number' && Math.abs(y - lastY) > 4) {
          lines.push(currentLine.join(' ').trim());
          currentLine = [];
        }
        if (item.str) {
          currentLine.push(item.str);
        }
        if (item.hasEOL) {
          lines.push(currentLine.join(' ').trim());
          currentLine = [];
        }
        lastY = typeof y === 'number' ? y : lastY;
      }

      if (currentLine.length > 0) {
        lines.push(currentLine.join(' ').trim());
      }

      const pageText = lines.filter(Boolean).join('\n');
      totalChars += pageText.length;
      pages.push({ pageNumber: p, text: pageText });

      if (onProgress) {
        onProgress((p / numPages) * 100);
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  const fullText = pages
    .map((p) => `--- Page ${p.pageNumber} ---\n${p.text || '(No selectable text on this page)'}`)
    .join('\n\n');

  return {
    pages,
    fullText,
    totalChars,
    hasSelectableText: totalChars > 0,
  };
}
