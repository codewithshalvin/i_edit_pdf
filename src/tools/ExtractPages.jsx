import { useState } from 'react';
import { CheckSquare, FileOutput, Square } from 'lucide-react';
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
import { parsePageRanges } from '../utils/pageRangeParser';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

export default function ExtractPages() {
  const { file, pdfDoc, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [selectedPages, setSelectedPages] = useState(new Set());
  const [rangeInput, setRangeInput] = useState('');
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    setSelectedPages(new Set());
    setRangeInput('');
    loadFile(nextFiles[0] || null);
  }

  function syncRangeFromSet(nextSet) {
    const sorted = Array.from(nextSet).sort((a, b) => a - b);
    setRangeInput(sorted.join(', '));
  }

  function togglePage(pageNum) {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      syncRangeFromSet(next);
      return next;
    });
    if (error) setError('');
  }

  function handleRangeChange(val) {
    setRangeInput(val);
    if (error) setError('');
    if (!val.trim()) {
      setSelectedPages(new Set());
      return;
    }
    const parsed = parsePageRanges(val, numPages);
    if (parsed.valid) {
      setSelectedPages(new Set(parsed.pages));
    }
  }

  async function handleExtract() {
    if (!file || numPages < 1) return;

    let pagesToExtract = [];
    if (rangeInput.trim()) {
      const parsed = parsePageRanges(rangeInput, numPages);
      if (!parsed.valid) {
        setError(parsed.error);
        return;
      }
      pagesToExtract = parsed.pages;
    } else if (selectedPages.size > 0) {
      pagesToExtract = Array.from(selectedPages).sort((a, b) => a - b);
    } else {
      setError('Select pages visually or enter page ranges to extract.');
      return;
    }

    const specs = pagesToExtract.map((p) => ({ pageIndex: p - 1, rotateDelta: 0 }));
    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText(`Extracting ${specs.length} page(s)...`);
        return buildPdfFromPageSpecs(file, specs, setProgress);
      },
      'Extracting pages locally...'
    );

    if (bytes) {
      showToast(`Extracted ${specs.length} page(s)!`, 'success');
    }
  }

  function handleReset() {
    resetFile();
    setSelectedPages(new Set());
    setRangeInput('');
    reset();
  }

  return (
    <ToolLayout toolId="extract-pdf-pages">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to extract pages"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Loading PDF pages..." />}

      {pdfDoc && numPages > 0 && !result && (
        <div style={{ marginBlockStart: '1.5rem' }}>
          <div className="panel-card" style={{ marginBlockEnd: '1rem' }}>
            <div className="panel-card__title">
              <span>Select Pages to Extract</span>
              <span className="tool-card__badge">{selectedPages.size} selected</span>
            </div>

            <div className="form-group">
              <label htmlFor="extract-range" className="form-label">
                Page Ranges or Numbers (or click page thumbnails below)
              </label>
              <input
                id="extract-range"
                type="text"
                className="form-input"
                placeholder={`e.g., 1-2, 4, ${numPages}`}
                value={rangeInput}
                onChange={(e) => handleRangeChange(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleExtract}
                disabled={isProcessing}
              >
                <FileOutput size={17} aria-hidden="true" />
                <span>Extract Selected Pages</span>
              </button>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => {
                  const all = new Set(Array.from({ length: numPages }, (_, i) => i + 1));
                  setSelectedPages(all);
                  setRangeInput(`1-${numPages}`);
                }}
              >
                Select All
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setSelectedPages(new Set());
                  setRangeInput('');
                }}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="thumb-grid">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
              const isSelected = selectedPages.has(pageNum);
              return (
                <button
                  key={pageNum}
                  type="button"
                  className={`thumb-card ${isSelected ? 'is-selected' : ''}`}
                  style={{ cursor: 'pointer', textAlign: 'start' }}
                  onClick={() => togglePage(pageNum)}
                  aria-pressed={isSelected}
                >
                  <div className="thumb-card__preview">
                    <PDFThumbnail pdfDoc={pdfDoc} pageNumber={pageNum} />
                  </div>
                  <div className="thumb-card__footer">
                    <span>Page {pageNum}</span>
                    {isSelected ? (
                      <CheckSquare size={16} color="var(--accent-purple)" />
                    ) : (
                      <Square size={16} color="var(--text-muted)" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="Extracted PDF Ready!"
            fileName={`${getBaseName(file.name)}-extracted.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(result, `${getBaseName(file.name)}-extracted.pdf`, 'application/pdf')
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Extracted Pages Preview" />
        </>
      )}
    </ToolLayout>
  );
}
