import { loadJsPdf } from './imageService';
import { openPdfDocument, renderPageToImageBlob } from './pdfService';

let docxPromise = null;
let mammothPromise = null;

export async function loadDocx() {
  if (!docxPromise) {
    docxPromise = import('docx');
  }
  return docxPromise;
}

export async function loadMammoth() {
  if (!mammothPromise) {
    mammothPromise = import('mammoth').then((m) => m.default || m);
  }
  return mammothPromise;
}

/**
 * Group PDF.js text items on a page into visually ordered lines with font metrics.
 */
function extractStructuredLines(textContent) {
  const styles = textContent.styles || {};
  const rawItems = [];

  for (const item of textContent.items) {
    if (!('str' in item) || !item.str) continue;
    const text = item.str;
    if (!text.trim() && rawItems.length === 0) continue;
    const tx = item.transform || [12, 0, 0, 12, 0, 0];
    const fontSize = Math.max(6, Math.min(72, Math.hypot(tx[0], tx[1]) || item.height || 11));
    const x = tx[4] || 0;
    const y = tx[5] || 0;
    const styleInfo = styles[item.fontName] || {};
    const fontHint = `${item.fontName || ''} ${styleInfo.fontFamily || ''}`.toLowerCase();
    const bold = /bold|black|heavy|demi|semibold/.test(fontHint);
    const italic = /italic|oblique/.test(fontHint);

    rawItems.push({
      str: text,
      x,
      y,
      width: item.width || 0,
      fontSize,
      bold,
      italic,
      hasEOL: Boolean(item.hasEOL),
    });
  }

  if (rawItems.length === 0) return [];

  // Sort top-to-bottom (higher y first in PDF coordinates), then left-to-right
  rawItems.sort((a, b) => {
    if (Math.abs(a.y - b.y) > 4) return b.y - a.y;
    return a.x - b.x;
  });

  const lines = [];
  let currentLine = null;

  for (const item of rawItems) {
    if (!currentLine || Math.abs(item.y - currentLine.y) > Math.max(4, currentLine.fontSize * 0.45)) {
      if (currentLine) lines.push(currentLine);
      currentLine = {
        y: item.y,
        fontSize: item.fontSize,
        runs: [item],
      };
    } else {
      currentLine.runs.push(item);
      currentLine.fontSize = Math.max(currentLine.fontSize, item.fontSize);
    }
  }
  if (currentLine) lines.push(currentLine);

  // Merge adjacent runs on each line with spacing awareness
  return lines
    .map((line) => {
      line.runs.sort((a, b) => a.x - b.x);
      let fullText = '';
      let prevEnd = null;
      const mergedRuns = [];

      for (const run of line.runs) {
        const needsSpace =
          prevEnd !== null &&
          run.x - prevEnd > Math.max(2, run.fontSize * 0.18) &&
          !fullText.endsWith(' ') &&
          !run.str.startsWith(' ');

        const chunk = `${needsSpace ? ' ' : ''}${run.str}`;
        fullText += chunk;

        const last = mergedRuns[mergedRuns.length - 1];
        if (last && last.bold === run.bold && last.italic === run.italic) {
          last.text += chunk;
        } else {
          mergedRuns.push({
            text: chunk,
            bold: run.bold,
            italic: run.italic,
            fontSize: run.fontSize,
          });
        }
        prevEnd = run.x + run.width;
      }

      return {
        y: line.y,
        fontSize: line.fontSize,
        text: fullText.trim(),
        runs: mergedRuns,
      };
    })
    .filter((l) => l.text.length > 0);
}

function computeMedianFontSize(pagesLines) {
  const sizes = [];
  for (const lines of pagesLines) {
    for (const line of lines) {
      if (line.text.length >= 4) {
        sizes.push(line.fontSize);
      }
    }
  }
  if (sizes.length === 0) return 11;
  sizes.sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)];
}

/**
 * Convert a PDF File into a valid .docx Word document entirely in the browser.
 */
export async function pdfToWord(file, options = {}, onProgress) {
  const {
    mode = 'text', // 'text' | 'images'
    preservePageBreaks = true,
    includeScannedFallback = true,
  } = options;

  const {
    Document,
    HeadingLevel,
    ImageRun,
    Packer,
    PageBreak,
    Paragraph,
    TextRun,
  } = await loadDocx();

  const { pdfDoc, numPages } = await openPdfDocument(file);
  const children = [];
  let wordCount = 0;
  let scannedPages = 0;

  try {
    if (mode === 'images') {
      for (let p = 1; p <= numPages; p += 1) {
        const { blob, width, height } = await renderPageToImageBlob(pdfDoc, p, {
          scale: 1.5,
          mimeType: 'image/png',
        });
        const imgBytes = new Uint8Array(await blob.arrayBuffer());
        const scale = Math.min(580 / width, 780 / height, 1);

        children.push(
          new Paragraph({
            children: [
              new ImageRun({
                type: 'png',
                data: imgBytes,
                transformation: {
                  width: Math.max(1, Math.round(width * scale)),
                  height: Math.max(1, Math.round(height * scale)),
                },
              }),
            ],
          })
        );

        if (preservePageBreaks && p < numPages) {
          children.push(new Paragraph({ children: [new PageBreak()] }));
        }
        scannedPages += 1;
        if (onProgress) onProgress((p / numPages) * 90);
      }
    } else {
      // Pass 1: Extract structured lines per page
      const pagesLines = [];
      for (let p = 1; p <= numPages; p += 1) {
        const page = await pdfDoc.getPage(p);
        const textContent = await page.getTextContent();
        pagesLines.push(extractStructuredLines(textContent));
        if (onProgress) onProgress((p / numPages) * 45);
      }

      const medianSize = computeMedianFontSize(pagesLines);

      // Pass 2: Convert lines into Word headings/paragraphs (or image fallback for scanned pages)
      for (let idx = 0; idx < pagesLines.length; idx += 1) {
        const pNum = idx + 1;
        const lines = pagesLines[idx];

        if (lines.length === 0) {
          scannedPages += 1;
          if (includeScannedFallback) {
            const { blob, width, height } = await renderPageToImageBlob(pdfDoc, pNum, {
              scale: 1.4,
              mimeType: 'image/png',
            });
            const imgBytes = new Uint8Array(await blob.arrayBuffer());
            const scale = Math.min(580 / width, 760 / height, 1);
            children.push(
              new Paragraph({
                children: [
                  new ImageRun({
                    type: 'png',
                    data: imgBytes,
                    transformation: {
                      width: Math.max(1, Math.round(width * scale)),
                      height: Math.max(1, Math.round(height * scale)),
                    },
                  }),
                ],
              })
            );
          } else {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({
                    text: `[Page ${pNum}: No selectable text detected — scanned image page]`,
                    italics: true,
                    color: '64748B',
                  }),
                ],
              })
            );
          }
        } else {
          // Group consecutive body lines into paragraphs unless vertical gap or heading size changes
          let paraRuns = [];
          let prevLine = null;

          const flushParagraph = () => {
            if (paraRuns.length === 0) return;
            const joinedText = paraRuns.map((r) => r.text).join('').trim();
            if (joinedText) {
              wordCount += joinedText.split(/\s+/).filter(Boolean).length;
              children.push(
                new Paragraph({
                  spacing: { after: 120 },
                  children: paraRuns.map(
                    (r) =>
                      new TextRun({
                        text: r.text,
                        bold: r.bold,
                        italics: r.italic,
                        size: Math.round(Math.max(18, Math.min(44, r.fontSize * 2))),
                      })
                  ),
                })
              );
            }
            paraRuns = [];
          };

          for (const line of lines) {
            const isHeading1 = line.fontSize >= medianSize * 1.42 && line.text.length <= 140;
            const isHeading2 =
              !isHeading1 && line.fontSize >= medianSize * 1.18 && line.text.length <= 160;

            if (isHeading1 || isHeading2) {
              flushParagraph();
              wordCount += line.text.split(/\s+/).filter(Boolean).length;
              children.push(
                new Paragraph({
                  heading: isHeading1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
                  spacing: { before: 160, after: 100 },
                  children: [
                    new TextRun({
                      text: line.text,
                      bold: true,
                    }),
                  ],
                })
              );
              prevLine = null;
              continue;
            }

            const verticalGap = prevLine ? prevLine.y - line.y : 0;
            const isNewParagraph =
              prevLine && verticalGap > Math.max(line.fontSize * 1.65, medianSize * 1.65);

            if (isNewParagraph) {
              flushParagraph();
            } else if (paraRuns.length > 0) {
              paraRuns.push({
                text: ' ',
                bold: false,
                italic: false,
                fontSize: line.fontSize,
              });
            }

            paraRuns.push(...line.runs);
            prevLine = line;
          }
          flushParagraph();
        }

        if (preservePageBreaks && pNum < numPages) {
          children.push(new Paragraph({ children: [new PageBreak()] }));
        }

        if (onProgress) onProgress(45 + (pNum / numPages) * 45);
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: '' }));
  }

  const doc = new Document({
    sections: [
      {
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  if (onProgress) onProgress(100);

  return {
    blob,
    pageCount: numPages,
    wordCount,
    scannedPages,
    mode,
  };
}

/**
 * Sanitize Mammoth HTML output using DOMParser so preview rendering is XSS-safe.
 */
function sanitizeHtmlDocument(rawHtml) {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml || '', 'text/html');

  const blockedTags = parsed.querySelectorAll('script, style, iframe, object, embed, link, meta');
  blockedTags.forEach((el) => el.remove());

  const allElements = parsed.body.querySelectorAll('*');
  allElements.forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || val.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  });

  return parsed;
}

/**
 * Parse a .docx File for live preview and statistics before or during PDF conversion.
 */
export async function parseDocxDocument(file) {
  const mammoth = await loadMammoth();
  const arrayBuffer = await file.arrayBuffer();

  let result;
  try {
    result = await mammoth.convertToHtml({ arrayBuffer });
  } catch (err) {
    const msg = String(err?.message || '');
    if (/corrupt|zip|end of central|word\/document/i.test(msg)) {
      throw new Error(
        `"${file.name}" could not be read as a valid .docx archive. Ensure it is an unencrypted Word (.docx) file.`
      );
    }
    throw new Error(msg || `Failed to read "${file.name}".`);
  }

  const sanitizedDoc = sanitizeHtmlDocument(result.value);
  const text = (sanitizedDoc.body.textContent || '').trim();
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const paragraphCount = sanitizedDoc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li').length;
  const imageCount = sanitizedDoc.body.querySelectorAll('img').length;
  const tableCount = sanitizedDoc.body.querySelectorAll('table').length;

  return {
    safeHtml: sanitizedDoc.body.innerHTML,
    parsedDoc: sanitizedDoc,
    wordCount,
    paragraphCount,
    imageCount,
    tableCount,
    warnings: (result.messages || []).map((m) => m.message).filter(Boolean),
  };
}

function normalizePdfText(str) {
  return (str || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
}

function loadHtmlImageSize(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 300, height: img.naturalHeight || 200 });
    img.onerror = () => resolve({ width: 300, height: 200 });
    img.src = src;
  });
}

function collectStyledTokens(node, activeStyle = { bold: false, italic: false }) {
  const tokens = [];
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const txt = normalizePdfText(child.textContent);
      if (txt) {
        tokens.push({ text: txt, ...activeStyle });
      }
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const tag = child.tagName.toLowerCase();
    if (tag === 'br') {
      tokens.push({ text: '\n', ...activeStyle });
      continue;
    }
    const nextStyle = {
      bold: activeStyle.bold || tag === 'strong' || tag === 'b' || tag === 'th',
      italic: activeStyle.italic || tag === 'em' || tag === 'i',
    };
    tokens.push(...collectStyledTokens(child, nextStyle));
  }
  return tokens;
}

const PAGE_DIMS_PT = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/**
 * Convert a Word (.docx) File into a selectable-text PDF using Mammoth + jsPDF layout engine.
 */
export async function wordToPdf(file, options = {}, onProgress) {
  const {
    pageSize = 'a4',
    orientation = 'portrait',
    margin = 42,
    baseFontSize = 11,
  } = options;

  if (onProgress) onProgress(15);
  const parsedInfo = await parseDocxDocument(file);
  if (onProgress) onProgress(40);

  const jsPDF = await loadJsPdf();
  const dims = PAGE_DIMS_PT[pageSize] || PAGE_DIMS_PT.a4;
  const isLandscape = orientation === 'landscape';
  const pageW = isLandscape ? Math.max(dims[0], dims[1]) : Math.min(dims[0], dims[1]);
  const pageH = isLandscape ? Math.min(dims[0], dims[1]) : Math.max(dims[0], dims[1]);
  const pad = Math.max(18, Math.min(90, Number(margin) || 42));
  const contentW = pageW - pad * 2;

  const doc = new jsPDF({
    orientation,
    unit: 'pt',
    format: [pageW, pageH],
    compress: true,
  });

  let cursorY = pad;

  const ensureSpace = (neededHeight) => {
    if (cursorY + neededHeight > pageH - pad) {
      doc.addPage([pageW, pageH], orientation);
      cursorY = pad;
    }
  };

  const renderTextTokens = (tokens, { fontSize, indent = 0, forceBold = false, color = [30, 41, 59], prefix = '' }) => {
    const lineHeight = fontSize * 1.42;
    const maxW = Math.max(60, contentW - indent);
    const startX = pad + indent;

    // Flatten tokens into wrapped lines while preserving bold/italic per segment if simple,
    // or clean word-level styled layout.
    const combinedText = `${prefix}${tokens.map((t) => t.text).join('')}`.trim();
    if (!combinedText) return;

    const allBold = forceBold || tokens.every((t) => !t.text.trim() || t.bold);
    const allItalic = !allBold && tokens.every((t) => !t.text.trim() || t.italic);
    const fontStyle = allBold && allItalic ? 'bolditalic' : allBold ? 'bold' : allItalic ? 'italic' : 'normal';

    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);

    const rawLines = combinedText.split('\n');
    for (const rawLine of rawLines) {
      const wrapped = doc.splitTextToSize(rawLine.trim(), maxW);
      for (const line of wrapped) {
        ensureSpace(lineHeight);
        doc.text(line, startX, cursorY + fontSize * 0.85);
        cursorY += lineHeight;
      }
    }
  };

  const renderElement = async (el, depth = 0) => {
    const tag = el.tagName?.toLowerCase();
    if (!tag) return;

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const headingSizes = { 1: 21, 2: 17, 3: 14, 4: 12.5, 5: 11.5, 6: 11 };
      const size = headingSizes[level] || 13;
      cursorY += level === 1 ? 8 : 6;
      ensureSpace(size * 2.2);
      const tokens = collectStyledTokens(el, { bold: true, italic: false });
      renderTextTokens(tokens, { fontSize: size, forceBold: true, color: [15, 23, 42] });
      cursorY += 5;
      return;
    }

    if (tag === 'p' || tag === 'blockquote') {
      // Handle standalone images inside paragraphs
      const imgs = el.querySelectorAll('img');
      if (imgs.length > 0) {
        for (const imgEl of Array.from(imgs)) {
          await renderImageElement(imgEl);
        }
      }
      const tokens = collectStyledTokens(el);
      const hasText = tokens.some((t) => t.text.trim().length > 0);
      if (hasText) {
        renderTextTokens(tokens, {
          fontSize: baseFontSize,
          indent: tag === 'blockquote' ? 16 : 0,
          color: tag === 'blockquote' ? [71, 85, 105] : [30, 41, 59],
        });
        cursorY += 6;
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children).filter((c) => c.tagName?.toLowerCase() === 'li');
      for (let i = 0; i < items.length; i += 1) {
        const li = items[i];
        const marker = tag === 'ol' ? `${i + 1}. ` : '\u2022 ';
        // Extract direct inline content excluding nested ul/ol
        const clone = li.cloneNode(true);
        clone.querySelectorAll('ul, ol').forEach((nested) => nested.remove());
        const tokens = collectStyledTokens(clone);
        renderTextTokens(tokens, {
          fontSize: baseFontSize,
          indent: 14 + depth * 14,
          prefix: marker,
        });
        cursorY += 2;
        for (const nestedList of Array.from(li.children)) {
          const nTag = nestedList.tagName?.toLowerCase();
          if (nTag === 'ul' || nTag === 'ol') {
            await renderElement(nestedList, depth + 1);
          }
        }
      }
      cursorY += 5;
      return;
    }

    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'));
      if (rows.length === 0) return;

      const maxCols = Math.max(
        1,
        ...rows.map((r) => r.querySelectorAll('th, td').length)
      );
      const colW = contentW / maxCols;
      const cellPad = 5;
      const cellFontSize = Math.max(9, baseFontSize - 1);
      const lineH = cellFontSize * 1.35;

      for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
        const cells = Array.from(rows[rIdx].querySelectorAll('th, td'));
        const isHeaderRow = rIdx === 0 && cells.some((c) => c.tagName.toLowerCase() === 'th');

        doc.setFont('helvetica', isHeaderRow ? 'bold' : 'normal');
        doc.setFontSize(cellFontSize);

        const wrappedCells = cells.map((cell) =>
          doc.splitTextToSize(normalizePdfText(cell.textContent).trim(), Math.max(20, colW - cellPad * 2))
        );
        const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
        const rowH = maxLines * lineH + cellPad * 2;

        ensureSpace(rowH);

        for (let cIdx = 0; cIdx < maxCols; cIdx += 1) {
          const x = pad + cIdx * colW;
          if (isHeaderRow) {
            doc.setFillColor(245, 243, 255);
            doc.rect(x, cursorY, colW, rowH, 'FD');
          } else {
            doc.setDrawColor(203, 213, 225);
            doc.rect(x, cursorY, colW, rowH, 'S');
          }
          const lines = wrappedCells[cIdx] || [''];
          doc.setTextColor(15, 23, 42);
          lines.forEach((line, lIdx) => {
            doc.text(line, x + cellPad, cursorY + cellPad + cellFontSize * 0.85 + lIdx * lineH);
          });
        }
        cursorY += rowH;
      }
      cursorY += 8;
      return;
    }

    if (tag === 'img') {
      await renderImageElement(el);
      return;
    }

    if (tag === 'hr') {
      ensureSpace(12);
      doc.setDrawColor(203, 213, 225);
      doc.line(pad, cursorY + 4, pageW - pad, cursorY + 4);
      cursorY += 12;
      return;
    }

    // Recurse into generic wrapper containers (div, section, article, etc.)
    for (const child of Array.from(el.children)) {
      await renderElement(child, depth);
    }
  };

  async function renderImageElement(imgEl) {
    const src = imgEl.getAttribute('src') || '';
    if (!src.startsWith('data:image/')) return;
    const isPng = src.startsWith('data:image/png');
    const isJpg = src.startsWith('data:image/jpeg') || src.startsWith('data:image/jpg');
    if (!isPng && !isJpg) return;

    const { width, height } = await loadHtmlImageSize(src);
    const maxImgH = pageH - pad * 2;
    const scale = Math.min(contentW / width, maxImgH / height, 1);
    const drawW = Math.max(20, width * scale);
    const drawH = Math.max(20, height * scale);

    ensureSpace(drawH + 8);
    doc.addImage(src, isPng ? 'PNG' : 'JPEG', pad, cursorY, drawW, drawH, undefined, 'FAST');
    cursorY += drawH + 8;
  }

  const rootNodes = Array.from(parsedInfo.parsedDoc.body.childNodes);
  for (let i = 0; i < rootNodes.length; i += 1) {
    const node = rootNodes[i];
    if (node.nodeType === Node.ELEMENT_NODE) {
      await renderElement(node);
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      renderTextTokens([{ text: normalizePdfText(node.textContent), bold: false, italic: false }], {
        fontSize: baseFontSize,
      });
      cursorY += 6;
    }
    if (onProgress) {
      onProgress(40 + ((i + 1) / Math.max(1, rootNodes.length)) * 55);
    }
  }

  if (onProgress) onProgress(100);
  const buffer = doc.output('arraybuffer');

  return {
    buffer,
    pageCount: doc.getNumberOfPages(),
    wordCount: parsedInfo.wordCount,
    warnings: parsedInfo.warnings,
  };
}
