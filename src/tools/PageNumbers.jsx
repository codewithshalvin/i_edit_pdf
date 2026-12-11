import { useState } from 'react';
import { Hash } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { addPageNumbersToPdf } from '../services/pdfService';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

export default function PageNumbers() {
  const { file, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [position, setPosition] = useState('bottom-center');
  const [fontSize, setFontSize] = useState(12);
  const [color, setColor] = useState('#1e293b');
  const [startNumber, setStartNumber] = useState(1);
  const [prefix, setPrefix] = useState('Page ');
  const [suffix, setSuffix] = useState('');
  const [skipCover, setSkipCover] = useState(false);

  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  async function handleApply() {
    if (!file || numPages < 1) return;

    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Inserting page numbers...');
        return addPageNumbersToPdf(
          file,
          {
            position,
            fontSize,
            color,
            startNumber,
            prefix,
            suffix,
            skipCover,
          },
          setProgress
        );
      },
      'Numbering pages locally...'
    );

    if (bytes) {
      showToast('Page numbers added successfully!', 'success');
    }
  }

  function handleReset() {
    resetFile();
    reset();
  }

  return (
    <ToolLayout toolId="add-page-numbers">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to add page numbers"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Loading PDF..." />}

      {file && numPages > 0 && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <PDFPreview source={file} title={`Document Preview (${numPages} pages)`} initialScale={0.75} />
          </div>

          <div className="panel-card">
            <h2 className="panel-card__title">Page Number Settings</h2>

            <div className="form-group">
              <label htmlFor="pn-pos" className="form-label">
                Position
              </label>
              <select
                id="pn-pos"
                className="form-select"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="top-left">Top Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
              </select>
            </div>

            <div className="form-row form-group">
              <div>
                <label htmlFor="pn-size" className="form-label">
                  Font Size (pt)
                </label>
                <input
                  id="pn-size"
                  type="number"
                  min="8"
                  max="48"
                  className="form-input"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                />
              </div>
              <div>
                <label htmlFor="pn-start" className="form-label">
                  Starting Number
                </label>
                <input
                  id="pn-start"
                  type="number"
                  min="1"
                  className="form-input"
                  value={startNumber}
                  onChange={(e) => setStartNumber(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="form-row form-group">
              <div>
                <label htmlFor="pn-prefix" className="form-label">
                  Prefix
                </label>
                <input
                  id="pn-prefix"
                  type="text"
                  className="form-input"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  placeholder="e.g., Page "
                />
              </div>
              <div>
                <label htmlFor="pn-suffix" className="form-label">
                  Suffix
                </label>
                <input
                  id="pn-suffix"
                  type="text"
                  className="form-input"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  placeholder="e.g.,  of 10"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="pn-color" className="form-label">
                Text Color
              </label>
              <div className="color-row">
                <input
                  id="pn-color"
                  type="color"
                  className="color-input"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
                <span style={{ fontSize: '0.84rem', fontFamily: 'var(--font-mono)' }}>{color}</span>
              </div>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={skipCover}
                  onChange={(e) => setSkipCover(e.target.checked)}
                />
                <span>Skip first page (cover page)</span>
              </label>
            </div>

            <div className="alert alert--info" style={{ padding: '0.65rem 0.85rem', fontSize: '0.84rem' }}>
              Sample label: <strong>{`${prefix}${startNumber}${suffix}`}</strong>
            </div>

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleApply}
              disabled={isProcessing}
            >
              <Hash size={18} aria-hidden="true" />
              <span>Add Page Numbers</span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="Numbered PDF Ready!"
            fileName={`${getBaseName(file.name)}-numbered.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(result, `${getBaseName(file.name)}-numbered.pdf`, 'application/pdf')
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Numbered PDF Preview" />
        </>
      )}
    </ToolLayout>
  );
}
