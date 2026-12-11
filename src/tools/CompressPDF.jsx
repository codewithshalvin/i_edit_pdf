import { useEffect, useState } from 'react';
import { AlertTriangle, Info, Minimize2 } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useFileTransfer } from '../context/FileTransferContext';
import { useToast } from '../context/ToastContext';
import { compressPdf } from '../services/pdfService';
import { downloadBlob, getBaseName } from '../utils/downloadFile';
import { formatFileSize } from '../utils/formatFileSize';

const LEVELS = [
  {
    id: 'low',
    title: 'Low Compression (Lossless)',
    desc: 'Rebuilds PDF with object stream compression while keeping sharp vector graphics and selectable text.',
  },
  {
    id: 'medium',
    title: 'Medium Compression (Balanced)',
    desc: 'Re-renders pages as optimized JPEG streams (~100 DPI). Significant reduction on image-heavy PDFs.',
  },
  {
    id: 'high',
    title: 'High Compression (Maximum)',
    desc: 'Aggressive page rasterization (~72 DPI, 50% JPEG quality) for smallest possible file size.',
  },
];

export default function CompressPDF() {
  const [file, setFile] = useState(null);
  const [level, setLevel] = useState('medium');
  const { pendingFiles, consumeTransferFiles } = useFileTransfer();
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  useEffect(() => {
    if (pendingFiles.length > 0 && !file) {
      const transferred = consumeTransferFiles();
      if (transferred.length > 0) setFile(transferred[0]);
    }
  }, [pendingFiles, file, consumeTransferFiles]);

  function handleFilesChange(nextFiles) {
    reset();
    setFile(nextFiles[0] || null);
  }

  async function handleCompress() {
    if (!file) return;

    const report = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText(`Compressing "${file.name}" (${level})...`);
        return compressPdf(file, level, setProgress);
      },
      'Optimizing PDF locally...'
    );

    if (report) {
      if (report.wasReduced) {
        showToast(`Reduced size by ${report.reductionPercent}%!`, 'success');
      } else {
        showToast('File could not be reduced further with this preset.', 'info');
      }
    }
  }

  function handleReset() {
    setFile(null);
    reset();
  }

  return (
    <ToolLayout toolId="compress-pdf">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to compress"
        disabled={isProcessing}
      />

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {file && !result && (
        <div className="panel-card" style={{ marginBlockStart: '1.25rem' }}>
          <div className="panel-card__title">
            <span>Compression Options</span>
            <span className="tool-card__badge">Original: {formatFileSize(file.size)}</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.85rem',
              marginBlockEnd: '1rem',
            }}
          >
            {LEVELS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`feature-card ${level === opt.id ? 'is-selected' : ''}`}
                style={{
                  textAlign: 'start',
                  cursor: 'pointer',
                  borderColor: level === opt.id ? 'var(--accent-purple)' : undefined,
                  background: level === opt.id ? 'var(--bg-lavender-soft)' : undefined,
                  boxShadow: level === opt.id ? '0 0 0 2px var(--accent-purple-ring)' : undefined,
                }}
                onClick={() => setLevel(opt.id)}
              >
                <div style={{ fontWeight: 700, marginBlockEnd: '0.3rem' }}>{opt.title}</div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                  {opt.desc}
                </p>
              </button>
            ))}
          </div>

          {level !== 'low' && (
            <div className="alert alert--warning" role="note">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginBlockStart: '2px' }} />
              <span>
                <strong>Heads up:</strong> Medium and High browser compression rasterize pages into
                compressed images, which reduces image sharpness and removes selectable text. Use{' '}
                <strong>Low Compression</strong> if you need to preserve selectable text.
              </span>
            </div>
          )}

          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={handleCompress}
            disabled={isProcessing}
          >
            <Minimize2 size={18} aria-hidden="true" />
            <span>Compress PDF</span>
          </button>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          {result.wasReduced ? (
            <DownloadResult
              title={`PDF Compressed (${result.reductionPercent}% Smaller)`}
              subtitle={`Reduced from ${formatFileSize(result.originalSize)} to ${formatFileSize(
                result.finalSize
              )} (saved ${formatFileSize(result.savedBytes)}).`}
              onDownload={() =>
                downloadBlob(
                  result.bytes,
                  `${getBaseName(file.name)}-compressed.pdf`,
                  'application/pdf'
                )
              }
              onReset={handleReset}
              downloadLabel="Download Compressed PDF"
            >
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-card__label">Original Size</div>
                  <div className="stat-card__value">{formatFileSize(result.originalSize)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Final Size</div>
                  <div className="stat-card__value">{formatFileSize(result.finalSize)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Reduction</div>
                  <div className="stat-card__value" style={{ color: 'var(--status-success)' }}>
                    -{result.reductionPercent}%
                  </div>
                </div>
              </div>
            </DownloadResult>
          ) : (
            <div className="panel-card" style={{ marginBlockStart: '1.25rem' }}>
              <div className="alert alert--info" style={{ marginBlockStart: 0 }}>
                <Info size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>This PDF cannot be compressed further with the &quot;{level}&quot; preset.</strong>
                  <p style={{ marginBlock: '0.35rem 0' }}>
                    Original size: <strong>{formatFileSize(result.originalSize)}</strong> &bull;
                    Processed output size: <strong>{formatFileSize(result.finalSize)}</strong>. Your
                    document is already well-optimized (often true for text-only PDFs).
                    {level === 'low' && ' Try Medium or High compression if it contains embedded images.'}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() =>
                    downloadBlob(
                      result.originalBytes,
                      file.name,
                      'application/pdf'
                    )
                  }
                >
                  Keep Original ({formatFileSize(result.originalSize)})
                </button>
                <button type="button" className="btn btn--ghost" onClick={handleReset}>
                  Try Another File
                </button>
              </div>
            </div>
          )}

          {result.wasReduced && (
            <PDFPreview source={result.bytes} title="Compressed PDF Preview" />
          )}
        </>
      )}
    </ToolLayout>
  );
}
