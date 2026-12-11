import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useFileTransfer } from '../context/FileTransferContext';
import { inspectPdfInfo } from '../services/pdfService';
import { formatFileSize } from '../utils/formatFileSize';

export default function PDFInfo() {
  const [file, setFile] = useState(null);
  const { pendingFiles, consumeTransferFiles } = useFileTransfer();
  const { isProcessing, statusText, error, setError, result, reset, run } = usePDFProcessor();

  async function inspect(targetFile) {
    setFile(targetFile);
    if (!targetFile) {
      reset();
      return;
    }
    await run(() => inspectPdfInfo(targetFile), 'Inspecting PDF metadata and pages...');
  }

  useEffect(() => {
    if (pendingFiles.length > 0 && !file) {
      const transferred = consumeTransferFiles();
      if (transferred.length > 0) {
        inspect(transferred[0]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFiles, file]);

  function handleReset() {
    setFile(null);
    reset();
  }

  const firstPage = result?.pages?.[0];

  return (
    <ToolLayout toolId="pdf-information">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={(files) => inspect(files[0] || null)}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to inspect properties and metadata"
        disabled={isProcessing}
      />

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} />

      {result && (
        <div style={{ marginBlockStart: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Document Summary</h2>
            <button type="button" className="btn btn--outline btn--sm" onClick={handleReset}>
              <RotateCcw size={15} /> Inspect Another PDF
            </button>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card__label">File Name</div>
              <div className="stat-card__value">{result.fileName}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">File Size</div>
              <div className="stat-card__value">{formatFileSize(result.fileSize)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Page Count</div>
              <div className="stat-card__value">{result.pageCount}</div>
            </div>
            {firstPage && (
              <>
                <div className="stat-card">
                  <div className="stat-card__label">Page 1 Dimensions</div>
                  <div className="stat-card__value">
                    {firstPage.widthMm} × {firstPage.heightMm} mm
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {firstPage.widthPt} × {firstPage.heightPt} pt ({firstPage.widthIn} ×{' '}
                    {firstPage.heightIn} in)
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Orientation</div>
                  <div className="stat-card__value">{firstPage.orientation}</div>
                </div>
              </>
            )}
          </div>

          <div className="panel-card" style={{ marginBlockStart: '1rem' }}>
            <h3 className="panel-card__title">Embedded PDF Metadata</h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {Object.entries({
                Title: result.metadata.title,
                Author: result.metadata.author,
                Subject: result.metadata.subject,
                Keywords: result.metadata.keywords,
                Creator: result.metadata.creator,
                Producer: result.metadata.producer,
                'Created Date': result.metadata.creationDate,
                'Modified Date': result.metadata.modificationDate,
              }).map(([label, value]) => (
                <div key={label} className="stat-card">
                  <div className="stat-card__label">{label}</div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 600, wordBreak: 'break-word' }}>
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card" style={{ marginBlockStart: '1rem', overflowX: 'auto' }}>
            <h3 className="panel-card__title">Per-Page Breakdown ({result.pages.length} pages)</h3>
            <table
              style={{
                inlineSize: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.9rem',
                textAlign: 'start',
              }}
            >
              <thead>
                <tr style={{ borderBlockEnd: '1px solid var(--border-strong)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.55rem' }}>Page</th>
                  <th style={{ padding: '0.55rem' }}>Dimensions (pt)</th>
                  <th style={{ padding: '0.55rem' }}>Dimensions (mm)</th>
                  <th style={{ padding: '0.55rem' }}>Orientation</th>
                  <th style={{ padding: '0.55rem' }}>Rotation</th>
                </tr>
              </thead>
              <tbody>
                {result.pages.map((p) => (
                  <tr
                    key={p.pageNumber}
                    style={{ borderBlockEnd: '1px solid var(--border-subtle)' }}
                  >
                    <td style={{ padding: '0.55rem', fontWeight: 600 }}>#{p.pageNumber}</td>
                    <td style={{ padding: '0.55rem' }}>
                      {p.widthPt} × {p.heightPt}
                    </td>
                    <td style={{ padding: '0.55rem' }}>
                      {p.widthMm} × {p.heightMm}
                    </td>
                    <td style={{ padding: '0.55rem' }}>{p.orientation}</td>
                    <td style={{ padding: '0.55rem' }}>{p.rotation}&deg;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
