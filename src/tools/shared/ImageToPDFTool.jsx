import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, FileImage, Trash2 } from 'lucide-react';
import ToolLayout from '../../components/ToolLayout';
import FileUpload from '../../components/FileUpload';
import ErrorMessage from '../../components/ErrorMessage';
import ProcessingStatus from '../../components/ProcessingStatus';
import DownloadResult from '../../components/DownloadResult';
import PDFPreview from '../../components/PDFPreview';
import { usePDFProcessor } from '../../hooks/usePDFProcessor';
import { useToast } from '../../context/ToastContext';
import { imagesToPdf } from '../../services/imageService';
import { downloadBlob } from '../../utils/downloadFile';
import { formatFileSize } from '../../utils/formatFileSize';

export default function ImageToPDFTool({
  toolId,
  allowedTypes = 'images',
  defaultFilename = 'images-converted.pdf',
}) {
  const [items, setItems] = useState([]); // { id, file, previewUrl }
  const [pageSize, setPageSize] = useState('a4');
  const [customWidth, setCustomWidth] = useState(595);
  const [customHeight, setCustomHeight] = useState(842);
  const [orientation, setOrientation] = useState('portrait');
  const [margin, setMargin] = useState(20);
  const [fitMode, setFitMode] = useState('contain');
  const [dragIdx, setDragIdx] = useState(null);

  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  // Revoke all preview URLs on unmount
  useEffect(() => {
    return () => {
      items.forEach((it) => URL.revokeObjectURL(it.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFilesChange(nextFiles) {
    reset();
    // Clean up old URLs
    items.forEach((it) => URL.revokeObjectURL(it.previewUrl));

    const mapped = nextFiles.map((file, idx) => ({
      id: `${file.name}-${file.size}-${idx}-${Date.now()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setItems(mapped);
  }

  function moveItem(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= items.length || fromIdx === toIdx) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }

  function removeItem(id) {
    setItems((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function handleConvert() {
    if (items.length === 0) {
      setError('Please upload at least one image.');
      return;
    }

    const buffer = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText(`Converting ${items.length} image(s) to PDF...`);
        return imagesToPdf(
          items.map((it) => it.file),
          {
            pageSize,
            customWidth,
            customHeight,
            orientation,
            margin,
            fitMode,
          },
          setProgress
        );
      },
      'Creating PDF locally...'
    );

    if (buffer) {
      showToast('PDF generated successfully!', 'success');
    }
  }

  function handleReset() {
    items.forEach((it) => URL.revokeObjectURL(it.previewUrl));
    setItems([]);
    reset();
  }

  return (
    <ToolLayout toolId={toolId}>
      <FileUpload
        files={items.map((it) => it.file)}
        onFilesChange={handleFilesChange}
        allowedTypes={allowedTypes}
        multiple
        label={
          allowedTypes === 'png'
            ? 'Drop PNG images here to convert to PDF'
            : 'Drop JPG or PNG images here to convert to PDF'
        }
        disabled={isProcessing}
      />

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {items.length > 0 && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBlockEnd: '0.75rem' }}>
              Image Order &amp; Previews ({items.length})
            </h2>
            <div className="thumb-grid">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="thumb-card"
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIdx !== null) moveItem(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                >
                  <div className="thumb-card__preview">
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="thumb-card__img"
                    />
                  </div>
                  <div className="thumb-card__footer">
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={item.file.name}
                    >
                      #{idx + 1} {item.file.name}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      marginBlockStart: '0.15rem',
                    }}
                  >
                    {formatFileSize(item.file.size)}
                  </div>
                  <div className="thumb-card__controls">
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, idx - 1)}
                      aria-label={`Move ${item.file.name} earlier`}
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label={`Move ${item.file.name} later`}
                    >
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 size={14} color="var(--status-error)" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <h2 className="panel-card__title">PDF Page Settings</h2>

            <div className="form-group">
              <label htmlFor="img-page-size" className="form-label">
                Page Size
              </label>
              <select
                id="img-page-size"
                className="form-select"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value)}
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="a3">A3 (297 × 420 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit-image">Match Each Image Size</option>
                <option value="custom">Custom Dimensions (pt)</option>
              </select>
            </div>

            {pageSize === 'custom' && (
              <div className="form-row form-group">
                <div>
                  <label htmlFor="custom-w" className="form-label">
                    Width (pt)
                  </label>
                  <input
                    id="custom-w"
                    type="number"
                    min="100"
                    max="4000"
                    className="form-input"
                    value={customWidth}
                    onChange={(e) => setCustomWidth(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="custom-h" className="form-label">
                    Height (pt)
                  </label>
                  <input
                    id="custom-h"
                    type="number"
                    min="100"
                    max="4000"
                    className="form-input"
                    value={customHeight}
                    onChange={(e) => setCustomHeight(e.target.value)}
                  />
                </div>
              </div>
            )}

            {pageSize !== 'fit-image' && (
              <div className="form-group">
                <label htmlFor="img-orientation" className="form-label">
                  Orientation
                </label>
                <select
                  id="img-orientation"
                  className="form-select"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="img-margin" className="form-label">
                Page Margin (pt): {margin}
              </label>
              <input
                id="img-margin"
                type="range"
                min="0"
                max="72"
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="img-fit" className="form-label">
                Image Fit Mode
              </label>
              <select
                id="img-fit"
                className="form-select"
                value={fitMode}
                onChange={(e) => setFitMode(e.target.value)}
              >
                <option value="contain">Contain (preserve aspect ratio)</option>
                <option value="fit-to-page">Fit to Page Area</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleConvert}
              disabled={isProcessing}
            >
              <FileImage size={18} aria-hidden="true" />
              <span>Create PDF ({items.length} images)</span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="PDF Created Successfully!"
            fileName={defaultFilename}
            fileSize={result.byteLength}
            onDownload={() => downloadBlob(new Uint8Array(result), defaultFilename, 'application/pdf')}
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Generated PDF Preview" />
        </>
      )}
    </ToolLayout>
  );
}
