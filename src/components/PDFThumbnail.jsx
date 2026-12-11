import { useEffect, useRef, useState } from 'react';
import { renderPageToCanvas } from '../services/pdfService';

/**
 * Renders a lightweight PDF page thumbnail using PDF.js and cleans up canvas memory on unmount.
 */
export default function PDFThumbnail({
  pdfDoc,
  pageNumber,
  rotation = 0,
  scale = 0.35,
  className = '',
}) {
  const canvasRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) return undefined;

    setLoaded(false);
    renderPageToCanvas(pdfDoc, pageNumber, canvas, scale, rotation)
      .then(() => {
        if (!cancelled) setLoaded(true);
      })
      .catch(() => {
        // Ignore cancelled renders on rapid re-renders or unmount
      });

    return () => {
      cancelled = true;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [pdfDoc, pageNumber, rotation, scale]);

  return (
    <canvas
      ref={canvasRef}
      className={`thumb-card__img ${className}`}
      style={{ opacity: loaded ? 1 : 0.35 }}
      aria-label={`Page ${pageNumber} thumbnail`}
    />
  );
}
