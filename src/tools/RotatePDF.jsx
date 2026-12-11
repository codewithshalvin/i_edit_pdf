import { useEffect, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFThumbnail from '../components/PDFThumbnail';
import PDFPreview from '../components/PDFPreview';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { buildPdfFromPageSpecs } from '../services/pdfService';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

export default function RotatePDF() {
  const { file, pdfDoc, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [rotations, setRotations] = useState({}); // { [pageNum]: 0|90|180|270 }
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  useEffect(() => {
    if (numPages > 0) {
      const init = {};
      for (let i = 1; i <= numPages; i += 1) init[i] = 0;
      setRotations(init);
    } else {
      setRotations({});
    }
  }, [numPages]);

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  function rotateAll(delta) {
    setRotations((prev) => {
      const next = {};
      for (let i = 1; i <= numPages; i += 1) {
        next[i] = ((prev[i] || 0) + delta + 360) % 360;
      }
      return next;
    });
  }

  function rotateSingle(pageNum, delta) {
    setRotations((prev) => ({
      ...prev,
      [pageNum]: ((prev[pageNum] || 0) + delta + 360) % 360,
    }));
  }

  async function handleApplyRotation() {
    if (!file || numPages < 1) return;

    const specs = Array.from({ length: numPages }, (_, i) => ({
      pageIndex: i,
      rotateDelta: rotations[i + 1] || 0,
    }));

    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Applying PDF page rotations...');
        return buildPdfFromPageSpecs(file, specs, setProgress);
      },
      'Rotating PDF locally...'
    );

    if (bytes) {
      showToast('PDF rotated successfully!', 'success');
    }
  }

  function handleReset() {
    resetFile();
    reset();
  }

  return (
    <ToolLayout toolId="rotate-pdf">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to rotate pages"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Rendering page previews..." />}

      {pdfDoc && numPages > 0 && !result && (
        <div style={{ marginBlockStart: '1.5rem' }}>
          <div
            className="panel-card"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              marginBlockEnd: '1rem',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, marginInlineEnd: '0.35rem' }}>Rotate All:</span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => rotateAll(90)}
              >
                <RotateCw size={14} /> 90&deg;
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => rotateAll(180)}
              >
                180&deg;
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => rotateAll(270)}
              >
                <RotateCcw size={14} /> 270&deg; (Left)
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  const resetMap = {};
                  for (let i = 1; i <= numPages; i += 1) resetMap[i] = 0;
                  setRotations(resetMap);
                }}
              >
                Reset Angles
              </button>
            </div>

            <button
              type="button"
              className="btn btn--primary"
              onClick={handleApplyRotation}
              disabled={isProcessing}
            >
              <RotateCw size={17} aria-hidden="true" />
              <span>Save Rotated PDF</span>
            </button>
          </div>

          <div className="thumb-grid">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
              const deg = rotations[pageNum] || 0;
              return (
                <div key={pageNum} className={`thumb-card ${deg !== 0 ? 'is-selected' : ''}`}>
                  <div className="thumb-card__preview">
                    <PDFThumbnail pdfDoc={pdfDoc} pageNumber={pageNum} rotation={deg} />
                  </div>
                  <div className="thumb-card__footer">
                    <span>Page {pageNum}</span>
                    <span style={{ color: deg !== 0 ? 'var(--accent-purple)' : 'var(--text-muted)' }}>
                      {deg}&deg;
                    </span>
                  </div>
                  <div className="thumb-card__controls">
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      style={{ flex: 1 }}
                      onClick={() => rotateSingle(pageNum, 270)}
                      aria-label={`Rotate page ${pageNum} left`}
                    >
                      <RotateCcw size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      style={{ flex: 1 }}
                      onClick={() => rotateSingle(pageNum, 90)}
                      aria-label={`Rotate page ${pageNum} right`}
                    >
                      <RotateCw size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="Rotated PDF Ready!"
            fileName={`${getBaseName(file.name)}-rotated.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(result, `${getBaseName(file.name)}-rotated.pdf`, 'application/pdf')
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Rotated Document Preview" />
        </>
      )}
    </ToolLayout>
  );
}
