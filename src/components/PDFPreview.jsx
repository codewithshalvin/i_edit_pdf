import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { openPdfDocument, renderPageToCanvas } from '../services/pdfService';
import ErrorMessage from './ErrorMessage';

/**
 * Reusable live PDF preview component for inspecting input or output PDF bytes/File.
 */
export default function PDFPreview({ source, title = 'Live Preview', initialScale = 0.9 }) {
  const canvasRef = useRef(null);
  const [pdfState, setPdfState] = useState({ pdfDoc: null, numPages: 0 });
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(initialScale);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let loadedDoc = null;

    async function load() {
      setError('');
      setPageNumber(1);
      if (!source) {
        setPdfState({ pdfDoc: null, numPages: 0 });
        return;
      }

      try {
        const fileLike =
          source instanceof Blob || source instanceof File
            ? source
            : new Blob([source], { type: 'application/pdf' });
        const { pdfDoc, numPages } = await openPdfDocument(fileLike);
        loadedDoc = pdfDoc;
        if (active) {
          setPdfState({ pdfDoc, numPages });
        } else {
          await pdfDoc.destroy();
        }
      } catch (err) {
        if (active) setError(err?.message || 'Unable to preview PDF.');
      }
    }

    load();

    return () => {
      active = false;
      if (loadedDoc) {
        loadedDoc.destroy().catch(() => {});
      }
    };
  }, [source]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdfState.pdfDoc || !canvas) return undefined;

    renderPageToCanvas(pdfState.pdfDoc, pageNumber, canvas, scale).catch(() => {});

    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [pdfState.pdfDoc, pageNumber, scale]);

  if (!source) return null;

  return (
    <div className="panel-card" style={{ marginBlockStart: '1.25rem' }}>
      <div className="panel-card__title">
        <span>{title}</span>
        {pdfState.numPages > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--outline btn--icon"
              onClick={() => setScale((s) => Math.max(0.4, Number((s - 0.15).toFixed(2))))}
              aria-label="Zoom out preview"
            >
              <ZoomOut size={15} />
            </button>
            <span style={{ fontSize: '0.82rem', minInlineSize: '44px', textAlign: 'center' }}>
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              className="btn btn--outline btn--icon"
              onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
              aria-label="Zoom in preview"
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              className="btn btn--outline btn--icon"
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              aria-label="Previous preview page"
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontSize: '0.85rem' }}>
              {pageNumber} / {pdfState.numPages}
            </span>
            <button
              type="button"
              className="btn btn--outline btn--icon"
              disabled={pageNumber >= pdfState.numPages}
              onClick={() => setPageNumber((p) => Math.min(pdfState.numPages, p + 1))}
              aria-label="Next preview page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <ErrorMessage message={error} />

      {pdfState.numPages > 0 && (
        <div className="pdf-preview-box">
          <canvas ref={canvasRef} className="pdf-preview-canvas" />
        </div>
      )}
    </div>
  );
}
