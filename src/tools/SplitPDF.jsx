import { useState } from 'react';
import { Archive, Download, Scissors } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { createZipArchive, splitPdfByGroups } from '../services/pdfService';
import { parsePageRanges } from '../utils/pageRangeParser';
import { downloadBlob, getBaseName } from '../utils/downloadFile';
import { formatFileSize } from '../utils/formatFileSize';

export default function SplitPDF() {
  const { file, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [splitMode, setSplitMode] = useState('ranges'); // 'ranges' | 'every'
  const [rangeInput, setRangeInput] = useState('');
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    setRangeInput('');
    loadFile(nextFiles[0] || null);
  }

  async function handleSplit() {
    if (!file || numPages < 1) return;

    let groups;
    if (splitMode === 'every') {
      groups = Array.from({ length: numPages }, (_, i) => [i + 1]);
    } else {
      const parsed = parsePageRanges(rangeInput, numPages);
      if (!parsed.valid) {
        setError(parsed.error);
        return;
      }
      groups = parsed.groups;
    }

    const outputs = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText(`Generating ${groups.length} split PDF file(s)...`);
        return splitPdfByGroups(file, groups, setProgress);
      },
      'Splitting PDF locally...'
    );

    if (outputs) {
      showToast(`Created ${outputs.length} PDF file(s).`, 'success');
    }
  }

  async function handleDownloadZip() {
    if (!result || result.length === 0) return;
    const zipBlob = await createZipArchive(
      result.map((item) => ({ filename: item.filename, data: item.bytes }))
    );
    downloadBlob(zipBlob, `${getBaseName(file.name)}-split.zip`, 'application/zip');
    showToast('ZIP archive downloaded!', 'success');
  }

  function handleReset() {
    resetFile();
    setRangeInput('');
    reset();
  }

  return (
    <ToolLayout toolId="split-pdf">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to split"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Inspecting PDF pages..." />}

      {file && numPages > 0 && !result && (
        <div className="panel-card" style={{ marginBlockStart: '1.25rem' }}>
          <div className="panel-card__title">
            <span>Split Settings</span>
            <span className="tool-card__badge">{numPages} Total Pages</span>
          </div>

          <div className="category-pills" style={{ justifyContent: 'flex-start', marginBlockEnd: '1rem' }}>
            <button
              type="button"
              className={`pill-btn ${splitMode === 'ranges' ? 'is-active' : ''}`}
              onClick={() => setSplitMode('ranges')}
            >
              Custom Page Ranges
            </button>
            <button
              type="button"
              className={`pill-btn ${splitMode === 'every' ? 'is-active' : ''}`}
              onClick={() => setSplitMode('every')}
            >
              Split Every Page ({numPages} PDFs)
            </button>
          </div>

          {splitMode === 'ranges' ? (
            <div className="form-group">
              <label htmlFor="split-range-input" className="form-label">
                Page Ranges (comma-separated — each range becomes a separate PDF)
              </label>
              <input
                id="split-range-input"
                type="text"
                className="form-input"
                placeholder={`e.g., 1-3, 5, 7-${Math.min(9, numPages)}`}
                value={rangeInput}
                onChange={(e) => {
                  setRangeInput(e.target.value);
                  if (error) setError('');
                }}
              />
              <span className="form-hint">
                Valid page numbers: 1 to {numPages}. Example: &quot;1-3, 5, 7-9&quot; produces 3
                separate PDFs.
              </span>
            </div>
          ) : (
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              Each of the {numPages} pages will be exported as its own PDF document.
            </p>
          )}

          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={handleSplit}
            disabled={isProcessing}
          >
            <Scissors size={18} aria-hidden="true" />
            <span>Split PDF</span>
          </button>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <DownloadResult
          title={`Created ${result.length} Split PDF${result.length === 1 ? '' : 's'}!`}
          subtitle="Download individual PDFs below or bundle all files into a ZIP archive."
          onReset={handleReset}
          extraActions={
            <button type="button" className="btn btn--primary" onClick={handleDownloadZip}>
              <Archive size={18} aria-hidden="true" />
              <span>Download All as ZIP</span>
            </button>
          }
        >
          <div className="file-list">
            {result.map((item) => (
              <div key={item.filename} className="file-item">
                <div className="file-item__info">
                  <span className="file-item__name">{item.filename}</span>
                  <span className="file-item__size">
                    {item.label} &bull; {formatFileSize(item.bytes.length)}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => downloadBlob(item.bytes, item.filename, 'application/pdf')}
                >
                  <Download size={15} aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </DownloadResult>
      )}
    </ToolLayout>
  );
}
