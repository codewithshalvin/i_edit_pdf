import { useState } from 'react';
import { FileType, Info } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { pdfToWord } from '../services/wordService';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export default function PDFToWord() {
  const { file, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [mode, setMode] = useState('text'); // 'text' | 'images'
  const [preservePageBreaks, setPreservePageBreaks] = useState(true);
  const [includeScannedFallback, setIncludeScannedFallback] = useState(true);

  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  async function handleConvert() {
    if (!file || numPages < 1) return;

    const output = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Converting PDF to Word (.docx) locally...');
        return pdfToWord(
          file,
          { mode, preservePageBreaks, includeScannedFallback },
          setProgress
        );
      },
      'Converting PDF to Word...'
    );

    if (output) {
      showToast('Word (.docx) document created!', 'success');
    }
  }

  function handleDownload() {
    if (!result || !file) return;
    downloadBlob(result.blob, `${getBaseName(file.name)}.docx`, DOCX_MIME);
    showToast('Downloaded Word document (.docx)', 'success');
  }

  function handleReset() {
    resetFile();
    reset();
  }

  return (
    <ToolLayout toolId="pdf-to-word">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to convert to Word (.docx)"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Inspecting PDF document..." />}

      {file && numPages > 0 && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <PDFPreview
              source={file}
              title={`PDF Preview (${numPages} ${numPages === 1 ? 'page' : 'pages'})`}
              initialScale={0.75}
            />
          </div>

          <div className="panel-card">
            <h2 className="panel-card__title">Word Conversion Settings</h2>

            <div className="form-group">
              <span className="form-label">Conversion Mode</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <button
                  type="button"
                  className="feature-card"
                  style={{
                    textAlign: 'start',
                    padding: '0.85rem',
                    cursor: 'pointer',
                    borderColor: mode === 'text' ? 'var(--accent-purple)' : undefined,
                    background: mode === 'text' ? 'var(--bg-lavender-soft)' : undefined,
                    boxShadow: mode === 'text' ? '0 0 0 2px var(--accent-purple-ring)' : undefined,
                  }}
                  onClick={() => setMode('text')}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>
                    Editable Text &amp; Headings
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Extracts paragraphs, headings, and bold/italic hints into editable Word text.
                  </div>
                </button>

                <button
                  type="button"
                  className="feature-card"
                  style={{
                    textAlign: 'start',
                    padding: '0.85rem',
                    cursor: 'pointer',
                    borderColor: mode === 'images' ? 'var(--accent-purple)' : undefined,
                    background: mode === 'images' ? 'var(--bg-lavender-soft)' : undefined,
                    boxShadow:
                      mode === 'images' ? '0 0 0 2px var(--accent-purple-ring)' : undefined,
                  }}
                  onClick={() => setMode('images')}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>
                    Exact Visual Layout (Page Images)
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Embeds each PDF page as a high-resolution image in Word to preserve exact
                    layout.
                  </div>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={preservePageBreaks}
                  onChange={(e) => setPreservePageBreaks(e.target.checked)}
                />
                <span>Insert Word page breaks between PDF pages</span>
              </label>
            </div>

            {mode === 'text' && (
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={includeScannedFallback}
                    onChange={(e) => setIncludeScannedFallback(e.target.checked)}
                  />
                  <span>Embed scanned pages as images when no text is detected</span>
                </label>
              </div>
            )}

            <div className="alert alert--info" style={{ padding: '0.65rem 0.85rem', fontSize: '0.83rem' }}>
              <Info size={16} style={{ flexShrink: 0, marginBlockStart: '2px' }} />
              <span>
                Complex multi-column tables or custom vector layouts may convert best with{' '}
                <strong>Exact Visual Layout</strong> mode.
              </span>
            </div>

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleConvert}
              disabled={isProcessing}
            >
              <FileType size={18} aria-hidden="true" />
              <span>Convert to Word (.docx)</span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <DownloadResult
          title="Word Document Ready!"
          fileName={`${getBaseName(file.name)}.docx`}
          fileSize={result.blob.size}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download .DOCX"
        >
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card__label">Pages Converted</div>
              <div className="stat-card__value">{result.pageCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Extracted Words</div>
              <div className="stat-card__value">{result.wordCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Image / Scanned Pages</div>
              <div className="stat-card__value">{result.scannedPages}</div>
            </div>
          </div>
        </DownloadResult>
      )}
    </ToolLayout>
  );
}
