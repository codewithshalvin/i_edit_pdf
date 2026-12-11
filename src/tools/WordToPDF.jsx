import { useState } from 'react';
import { AlertTriangle, FilePenLine } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { parseDocxDocument, wordToPdf } from '../services/wordService';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

export default function WordToPDF() {
  const [file, setFile] = useState(null);
  const [previewInfo, setPreviewInfo] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectError, setInspectError] = useState('');

  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('portrait');
  const [margin, setMargin] = useState(42);
  const [baseFontSize, setBaseFontSize] = useState(11);

  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  async function handleFilesChange(nextFiles) {
    reset();
    setInspectError('');
    setPreviewInfo(null);
    const nextFile = nextFiles[0] || null;
    setFile(nextFile);

    if (!nextFile) return;

    setIsInspecting(true);
    try {
      const info = await parseDocxDocument(nextFile);
      setPreviewInfo(info);
    } catch (err) {
      setInspectError(err?.message || 'Unable to read Word document.');
    } finally {
      setIsInspecting(false);
    }
  }

  async function handleConvert() {
    if (!file || !previewInfo) return;

    const output = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Generating PDF from Word document...');
        return wordToPdf(
          file,
          { pageSize, orientation, margin, baseFontSize },
          setProgress
        );
      },
      'Converting Word to PDF locally...'
    );

    if (output) {
      showToast('Converted Word document to PDF!', 'success');
    }
  }

  function handleReset() {
    setFile(null);
    setPreviewInfo(null);
    setInspectError('');
    reset();
  }

  return (
    <ToolLayout toolId="word-to-pdf">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="docx"
        multiple={false}
        label="Drop a Word (.docx) document here to convert to PDF"
        helperText="Supports standard .docx files (Word 2007+). Max 100 MB. Processed 100% locally."
        disabled={isProcessing || isInspecting}
      />

      <ErrorMessage message={inspectError || error} onDismiss={() => setError('')} />

      {isInspecting && <ProcessingStatus isProcessing statusText="Reading Word (.docx) document..." />}

      {file && previewInfo && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <div className="panel-card">
              <div className="panel-card__title">
                <span>Word Document Preview</span>
                <span className="tool-card__badge">{previewInfo.wordCount} words</span>
              </div>

              <div className="stats-grid" style={{ marginBlockStart: 0 }}>
                <div className="stat-card">
                  <div className="stat-card__label">Blocks</div>
                  <div className="stat-card__value">{previewInfo.paragraphCount}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Tables</div>
                  <div className="stat-card__value">{previewInfo.tableCount}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Images</div>
                  <div className="stat-card__value">{previewInfo.imageCount}</div>
                </div>
              </div>

              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.5rem',
                  maxBlockSize: '500px',
                  overflowY: 'auto',
                  lineHeight: 1.6,
                  fontSize: '0.94rem',
                  color: 'var(--text-primary)',
                }}
                // Preview HTML is sanitized via DOMParser in wordService.js
                dangerouslySetInnerHTML={{
                  __html:
                    previewInfo.safeHtml ||
                    '<p style="color:#64748b">This document has no visible content.</p>',
                }}
              />

              {previewInfo.warnings.length > 0 && (
                <div className="alert alert--warning" style={{ marginBlockEnd: 0 }}>
                  <AlertTriangle size={18} style={{ flexShrink: 0, marginBlockStart: '2px' }} />
                  <div style={{ fontSize: '0.84rem' }}>
                    <strong>Conversion notes:</strong> {previewInfo.warnings.slice(0, 3).join(' ')}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="panel-card">
            <h2 className="panel-card__title">PDF Output Settings</h2>

            <div className="form-group">
              <label htmlFor="w2p-size" className="form-label">
                Page Size
              </label>
              <select
                id="w2p-size"
                className="form-select"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value)}
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="w2p-orient" className="form-label">
                Orientation
              </label>
              <select
                id="w2p-orient"
                className="form-select"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="w2p-margin" className="form-label">
                Page Margin: {margin} pt
              </label>
              <input
                id="w2p-margin"
                type="range"
                min="18"
                max="72"
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="w2p-font" className="form-label">
                Body Font Size: {baseFontSize} pt
              </label>
              <input
                id="w2p-font"
                type="range"
                min="9"
                max="14"
                value={baseFontSize}
                onChange={(e) => setBaseFontSize(Number(e.target.value))}
                style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
              />
            </div>

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleConvert}
              disabled={isProcessing}
            >
              <FilePenLine size={18} aria-hidden="true" />
              <span>Convert to PDF</span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="PDF Created Successfully!"
            fileName={`${getBaseName(file.name)}.pdf`}
            fileSize={result.buffer.byteLength}
            subtitle={`${result.pageCount} page(s) generated from ${result.wordCount} words.`}
            onDownload={() =>
              downloadBlob(
                new Uint8Array(result.buffer),
                `${getBaseName(file.name)}.pdf`,
                'application/pdf'
              )
            }
            onReset={handleReset}
          />
          <PDFPreview source={result.buffer} title="Generated PDF Preview" />
        </>
      )}
    </ToolLayout>
  );
}
