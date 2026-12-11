import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { renderPageToCanvas } from '../services/pdfService';
import { downloadBlob } from '../utils/downloadFile';

export default function PDFViewer() {
  const { file, pdfDoc, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.25);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef(null);
  const viewerWrapRef = useRef(null);

  useEffect(() => {
    setPageNumber(1);
  }, [pdfDoc]);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) return undefined;

    renderPageToCanvas(pdfDoc, pageNumber, canvas, scale).catch(() => {});

    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  async function handleFitToWidth() {
    if (!pdfDoc || !viewerWrapRef.current) return;
    const page = await pdfDoc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const containerWidth = Math.max(260, viewerWrapRef.current.clientWidth - 40);
    const nextScale = Math.min(3, Math.max(0.4, containerWidth / viewport.width));
    setScale(Number(nextScale.toFixed(2)));
  }

  async function toggleFullscreen() {
    const el = viewerWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  }

  return (
    <ToolLayout toolId="pdf-viewer">
      {!file && (
        <FileUpload
          files={[]}
          onFilesChange={(files) => loadFile(files[0] || null)}
          allowedTypes="pdf"
          multiple={false}
          label="Drop a PDF file here to view it locally"
        />
      )}

      <ErrorMessage message={loadError} />
      {isLoading && <ProcessingStatus isProcessing statusText="Opening PDF document..." />}

      {pdfDoc && numPages > 0 && (
        <div ref={viewerWrapRef} style={{ background: 'var(--bg-surface)', padding: isFullscreen ? '1rem' : 0 }}>
          <div
            className="panel-card"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
              marginBlockEnd: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, paddingInline: '0.4rem' }}>
                Page {pageNumber} of {numPages}
              </span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={pageNumber >= numPages}
                onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                aria-label="Next page"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--outline btn--icon"
                onClick={() => setScale((s) => Math.max(0.4, Number((s - 0.2).toFixed(2))))}
                aria-label="Zoom out"
              >
                <ZoomOut size={16} />
              </button>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, minInlineSize: '48px', textAlign: 'center' }}>
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                className="btn btn--outline btn--icon"
                onClick={() => setScale((s) => Math.min(3, Number((s + 0.2).toFixed(2))))}
                aria-label="Zoom in"
              >
                <ZoomIn size={16} />
              </button>
              <button type="button" className="btn btn--outline btn--sm" onClick={handleFitToWidth}>
                <MoveHorizontal size={15} /> Fit Width
              </button>
              <button type="button" className="btn btn--outline btn--sm" onClick={toggleFullscreen}>
                {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => downloadBlob(file, file.name, 'application/pdf')}
              >
                <Download size={15} /> Download
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={resetFile}>
                <RotateCcw size={15} /> Open Another
              </button>
            </div>
          </div>

          <div
            className="pdf-preview-box"
            style={{ maxBlockSize: isFullscreen ? 'calc(100dvh - 110px)' : '720px' }}
          >
            <canvas ref={canvasRef} className="pdf-preview-canvas" />
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
