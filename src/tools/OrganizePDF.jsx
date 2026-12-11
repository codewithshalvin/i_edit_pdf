import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  LayoutGrid,
  RotateCw,
  Square,
  Trash2,
} from 'lucide-react';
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

export default function OrganizePDF() {
  const { file, pdfDoc, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [pages, setPages] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [dragIndex, setDragIndex] = useState(null);
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  useEffect(() => {
    if (numPages > 0) {
      setPages(
        Array.from({ length: numPages }, (_, i) => ({
          id: `page-${i + 1}`,
          pageIndex: i,
          originalPageNum: i + 1,
          rotateDelta: 0,
        }))
      );
      setSelectedIds(new Set());
    } else {
      setPages([]);
      setSelectedIds(new Set());
    }
  }, [numPages]);

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  function movePage(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= pages.length || fromIdx === toIdx) return;
    setPages((prev) => {
      const next = [...prev];
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return next;
    });
  }

  function rotatePage(id) {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotateDelta: (p.rotateDelta + 90) % 360 } : p))
    );
  }

  function deletePage(id) {
    if (pages.length <= 1) {
      setError('A PDF must have at least 1 page.');
      return;
    }
    setPages((prev) => prev.filter((p) => p.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function rotateSelected() {
    setPages((prev) =>
      prev.map((p) =>
        selectedIds.has(p.id) ? { ...p, rotateDelta: (p.rotateDelta + 90) % 360 } : p
      )
    );
  }

  function deleteSelected() {
    if (selectedIds.size >= pages.length) {
      setError('Cannot delete all pages. At least 1 page must remain.');
      return;
    }
    setPages((prev) => prev.filter((p) => !selectedIds.has(p.id)));
    setSelectedIds(new Set());
  }

  async function handleSave() {
    if (!file || pages.length === 0) return;

    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Saving organized PDF...');
        return buildPdfFromPageSpecs(file, pages, setProgress);
      },
      'Rebuilding PDF locally...'
    );

    if (bytes) {
      showToast('Organized PDF ready!', 'success');
    }
  }

  function handleReset() {
    resetFile();
    reset();
  }

  return (
    <ToolLayout toolId="organize-pdf">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to organize pages"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Rendering page thumbnails..." />}

      {pdfDoc && pages.length > 0 && !result && (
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
            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
              {pages.length} pages &bull; {selectedIds.size} selected
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.size === pages.length
                      ? new Set()
                      : new Set(pages.map((p) => p.id))
                  )
                }
              >
                {selectedIds.size === pages.length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={selectedIds.size === 0}
                onClick={rotateSelected}
              >
                <RotateCw size={14} /> Rotate Selected
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                disabled={selectedIds.size === 0}
                onClick={deleteSelected}
              >
                <Trash2 size={14} /> Delete Selected
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleSave}
                disabled={isProcessing}
              >
                <LayoutGrid size={15} /> Save Organized PDF
              </button>
            </div>
          </div>

          <div className="thumb-grid">
            {pages.map((item, idx) => {
              const isSelected = selectedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`thumb-card ${isSelected ? 'is-selected' : ''}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null) movePage(dragIndex, idx);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                >
                  <div
                    className="thumb-card__preview"
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggleSelect(item.id)}
                  >
                    <PDFThumbnail
                      pdfDoc={pdfDoc}
                      pageNumber={item.originalPageNum}
                      rotation={item.rotateDelta}
                    />
                  </div>

                  <div className="thumb-card__footer">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      style={{ padding: '0.15rem 0.35rem' }}
                      onClick={() => toggleSelect(item.id)}
                      aria-label={`Select page ${item.originalPageNum}`}
                    >
                      {isSelected ? (
                        <CheckSquare size={15} color="var(--accent-purple)" />
                      ) : (
                        <Square size={15} />
                      )}
                      <span>
                        #{idx + 1} (orig {item.originalPageNum})
                      </span>
                    </button>
                  </div>

                  <div className="thumb-card__controls">
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      disabled={idx === 0}
                      onClick={() => movePage(idx, idx - 1)}
                      aria-label={`Move page ${item.originalPageNum} earlier`}
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      disabled={idx === pages.length - 1}
                      onClick={() => movePage(idx, idx + 1)}
                      aria-label={`Move page ${item.originalPageNum} later`}
                    >
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      onClick={() => rotatePage(item.id)}
                      aria-label={`Rotate page ${item.originalPageNum} 90 degrees`}
                    >
                      <RotateCw size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      onClick={() => deletePage(item.id)}
                      aria-label={`Delete page ${item.originalPageNum}`}
                    >
                      <Trash2 size={14} color="var(--status-error)" />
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
            title="Organized PDF Ready!"
            fileName={`${getBaseName(file.name)}-organized.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(result, `${getBaseName(file.name)}-organized.pdf`, 'application/pdf')
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Organized PDF Preview" />
        </>
      )}
    </ToolLayout>
  );
}
