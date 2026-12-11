let jsPdfPromise = null;

export async function loadJsPdf() {
  if (!jsPdfPromise) {
    jsPdfPromise = import('jspdf').then((m) => m.jsPDF || m.default);
  }
  return jsPdfPromise;
}

const PAGE_FORMATS_PT = {
  a4: [595.28, 841.89],
  a3: [841.89, 1190.55],
  letter: [612, 792],
};

/**
 * Load an image File into an HTMLImageElement and get natural dimensions + data URL.
 */
function readImageInfo(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');

        // Use PNG for transparent PNGs, JPEG for photos/JPGs
        const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
        if (!isPng) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        const format = isPng ? 'PNG' : 'JPEG';
        const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92);
        canvas.width = 0;
        canvas.height = 0;
        URL.revokeObjectURL(objectUrl);

        resolve({
          dataUrl,
          format,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

/**
 * Convert an ordered array of JPG/PNG image files into a single PDF using jsPDF.
 */
export async function imagesToPdf(files, options, onProgress) {
  if (!files || files.length === 0) {
    throw new Error('Please upload at least one image.');
  }

  const jsPDF = await loadJsPdf();
  const {
    pageSize = 'a4',
    customWidth = 595,
    customHeight = 842,
    orientation = 'portrait',
    margin = 20,
    fitMode = 'contain', // 'contain' | 'cover' | 'fit-to-page'
  } = options;

  const numericMargin = Math.max(0, Number(margin) || 0);
  let doc = null;

  for (let i = 0; i < files.length; i += 1) {
    const info = await readImageInfo(files[i]);

    let pageW;
    let pageH;

    if (pageSize === 'fit-image') {
      // Size PDF page to match image aspect ratio directly
      pageW = info.width * 0.75 + numericMargin * 2;
      pageH = info.height * 0.75 + numericMargin * 2;
    } else {
      const baseDims =
        pageSize === 'custom'
          ? [Math.max(100, Number(customWidth) || 595), Math.max(100, Number(customHeight) || 842)]
          : PAGE_FORMATS_PT[pageSize] || PAGE_FORMATS_PT.a4;

      const isLandscape = orientation === 'landscape';
      pageW = isLandscape ? Math.max(baseDims[0], baseDims[1]) : Math.min(baseDims[0], baseDims[1]);
      pageH = isLandscape ? Math.min(baseDims[0], baseDims[1]) : Math.max(baseDims[0], baseDims[1]);
    }

    const pageOrientation = pageW > pageH ? 'landscape' : 'portrait';

    if (i === 0) {
      doc = new jsPDF({
        orientation: pageOrientation,
        unit: 'pt',
        format: [pageW, pageH],
        compress: true,
      });
    } else {
      doc.addPage([pageW, pageH], pageOrientation);
    }

    const availW = Math.max(20, pageW - numericMargin * 2);
    const availH = Math.max(20, pageH - numericMargin * 2);

    let drawW;
    let drawH;
    let x;
    let y;

    if (fitMode === 'stretch' || fitMode === 'fit-to-page') {
      drawW = availW;
      drawH = availH;
      x = numericMargin;
      y = numericMargin;
    } else {
      // 'contain' preserves aspect ratio inside margins
      const scale = Math.min(availW / info.width, availH / info.height);
      drawW = info.width * scale;
      drawH = info.height * scale;
      x = numericMargin + (availW - drawW) / 2;
      y = numericMargin + (availH - drawH) / 2;
    }

    doc.addImage(info.dataUrl, info.format, x, y, drawW, drawH, undefined, 'FAST');

    if (onProgress) {
      onProgress(((i + 1) / files.length) * 100);
    }
  }

  return doc.output('arraybuffer');
}
