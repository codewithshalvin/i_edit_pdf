import { useState } from 'react';
import { CheckSquare, Square, Trash2 } from 'lucide-react';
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

export default function DeletePages() {
  const { file, pdfDoc, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [selectedPages, setSelectedPages] = useState(new Set());
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    setSelectedPages(new Set());
    loadFile(nextFiles[0] || null);
  }

  function togglePage(pageNum) {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      return next;
    });
    if (error) setError('');
  }

  async function handleDelete() {
    if (!file || numPages < 1) return;
    if (selectedPages.size === 0) {
      setError('Select at least one page to delete.');
      return;
    }
    if (selectedPages.size >= numPages) {
      setError('You cannot delete every page. At least one page must remain.');
      return;
    }

    const remainingSpecs = [];
    for (let p = 1; p <= numPages; p += 1) {
      if (!selectedPages.has(p)) {
        remainingSpecs.push({ pageIndex: p - 1, rotateDelta: 0 });
      }
    }

    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText(`Removing ${selectedPages.size} page(s)...`);
        return buildPdfFromPageSpecs(file, remainingSpecs, setProgress);
      },
      'Deleting selected pages...'
    );

    if (bytes) {
      showToast(`Deleted ${selectedPages.size} page(s) successfully!`, 'success');
    }
  }

  function handleReset() {
    resetFile();
    setSelectedPages(new Set());
    reset();
  }

  return (
    <ToolLayout toolId="delete-pdf-pages">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to delete pages"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Loading page thumbnails..." />}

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
            <div style={{ fontWeight: 600 }}>
              Selected for deletion: <strong>{selectedPages.size}</strong> of {numPages} pages
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setSelectedPages(new Set())}
                disabled={selectedPages.size === 0}
              >
                Clear Selection
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={handleDelete}
                disabled={isProcessing || selectedPages.size === 0}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete {selectedPages.size} Page(s)</span>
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
                  className={`thumb-card ${isSelected ? 'is-selected is-deleted' : ''}`}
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
                      <CheckSquare size={16} color="var(--status-error)" />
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
            title="Updated PDF Ready!"
            fileName={`${getBaseName(file.name)}-pages-deleted.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(
                result,
                `${getBaseName(file.name)}-pages-deleted.pdf`,
                'application/pdf'
              )
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Updated Document Preview" />
        </>
      )}
    </ToolLayout>
  );
}
