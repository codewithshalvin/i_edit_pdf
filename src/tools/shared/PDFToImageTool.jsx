import { useEffect, useState } from 'react';
import { Archive, CheckSquare, Download, Images, Square } from 'lucide-react';
import ToolLayout from '../../components/ToolLayout';
import FileUpload from '../../components/FileUpload';
import ErrorMessage from '../../components/ErrorMessage';
import ProcessingStatus from '../../components/ProcessingStatus';
import DownloadResult from '../../components/DownloadResult';
import PDFThumbnail from '../../components/PDFThumbnail';
import { useLoadedPdf } from '../../hooks/useLoadedPdf';
import { usePDFProcessor } from '../../hooks/usePDFProcessor';
import { useToast } from '../../context/ToastContext';
import { createZipArchive, renderPageToImageBlob } from '../../services/pdfService';
import { downloadBlob, getBaseName } from '../../utils/downloadFile';
import { formatFileSize } from '../../utils/formatFileSize';

export default function PDFToImageTool({ toolId, outputFormat = 'jpg' }) {
  const isJpg = outputFormat === 'jpg';
  const mimeType = isJpg ? 'image/jpeg' : 'image/png';
  const ext = isJpg ? 'jpg' : 'png';

  const { file, pdfDoc, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [selectedPages, setSelectedPages] = useState(new Set());
  const [quality, setQuality] = useState(0.9);
  const [scale, setScale] = useState(1.75);
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  useEffect(() => {
    if (numPages > 0) {
      setSelectedPages(new Set(Array.from({ length: numPages }, (_, i) => i + 1)));
    } else {
      setSelectedPages(new Set());
    }
  }, [numPages]);

  // Revoke generated preview URLs when result clears or unmounts
  useEffect(() => {
    return () => {
      if (Array.isArray(result)) {
        result.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      }
    };
  }, [result]);

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  function togglePage(pageNum) {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      return next;
    });
  }

  async function handleConvert() {
    if (!pdfDoc || numPages < 1) return;
    const targets = Array.from(selectedPages).sort((a, b) => a - b);
    if (targets.length === 0) {
      setError('Select at least one page to convert.');
      return;
    }

    const baseName = getBaseName(file.name);
    const items = await run(
      async ({ setProgress, setStatusText }) => {
        const rendered = [];
        for (let i = 0; i < targets.length; i += 1) {
          const p = targets[i];
          setStatusText(`Rendering page ${p} (${i + 1}/${targets.length})...`);
          const { blob, width, height } = await renderPageToImageBlob(pdfDoc, p, {
            scale,
            mimeType,
            quality: isJpg ? quality : 1,
          });
          rendered.push({
            pageNumber: p,
            filename: `${baseName}_page-${p}.${ext}`,
            blob,
            previewUrl: URL.createObjectURL(blob),
            width,
            height,
          });
          setProgress(((i + 1) / targets.length) * 100);
        }
        return rendered;
      },
      `Converting pages to ${ext.toUpperCase()}...`
    );

    if (items) {
      showToast(`Converted ${items.length} page(s) to ${ext.toUpperCase()}!`, 'success');
    }
  }

  async function handleDownloadZip() {
    if (!result || result.length === 0) return;
    const zipBlob = await createZipArchive(
      result.map((item) => ({ filename: item.filename, data: item.blob }))
    );
    downloadBlob(zipBlob, `${getBaseName(file.name)}-${ext}-images.zip`, 'application/zip');
    showToast('ZIP archive downloaded!', 'success');
  }

  function handleReset() {
    resetFile();
    reset();
  }

  return (
    <ToolLayout toolId={toolId}>
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label={`Drop a PDF file here to convert to ${ext.toUpperCase()}`}
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Loading PDF pages..." />}

      {pdfDoc && numPages > 0 && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBlockEnd: '0.75rem',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <span style={{ fontWeight: 700 }}>
                Select Pages ({selectedPages.size} / {numPages})
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() =>
                    setSelectedPages(new Set(Array.from({ length: numPages }, (_, i) => i + 1)))
                  }
                >
                  Select All
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setSelectedPages(new Set())}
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

          <div className="panel-card">
            <h2 className="panel-card__title">{ext.toUpperCase()} Output Settings</h2>

            <div className="form-group">
              <label htmlFor="pdf-img-scale" className="form-label">
                Resolution Scale
              </label>
              <select
                id="pdf-img-scale"
                className="form-select"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
              >
                <option value={1}>Standard (1x / 72 DPI)</option>
                <option value={1.75}>High (1.75x / ~126 DPI)</option>
                <option value={2.5}>Ultra Crisp (2.5x / ~180 DPI)</option>
              </select>
            </div>

            {isJpg && (
              <div className="form-group">
                <label htmlFor="jpg-quality" className="form-label">
                  JPG Quality: {Math.round(quality * 100)}%
                </label>
                <input
                  id="jpg-quality"
                  type="range"
                  min="0.4"
                  max="1"
                  step="0.05"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
                />
              </div>
            )}

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleConvert}
              disabled={isProcessing || selectedPages.size === 0}
            >
              <Images size={18} aria-hidden="true" />
              <span>
                Convert {selectedPages.size} Page(s) to {ext.toUpperCase()}
              </span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <DownloadResult
          title={`Converted ${result.length} Page(s) to ${ext.toUpperCase()}!`}
          subtitle="Preview and download individual images or save everything as a ZIP file."
          onReset={handleReset}
          extraActions={
            result.length > 1 && (
              <button type="button" className="btn btn--primary" onClick={handleDownloadZip}>
                <Archive size={18} aria-hidden="true" />
                <span>Download All as ZIP</span>
              </button>
            )
          }
        >
          <div className="thumb-grid" style={{ marginBlockStart: '1rem' }}>
            {result.map((img) => (
              <div key={img.filename} className="thumb-card">
                <div className="thumb-card__preview">
                  <img
                    src={img.previewUrl}
                    alt={`Page ${img.pageNumber}`}
                    className="thumb-card__img"
                  />
                </div>
                <div className="thumb-card__footer" style={{ marginBlockEnd: '0.4rem' }}>
                  <span>Page {img.pageNumber}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {formatFileSize(img.blob.size)}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  style={{ inlineSize: '100%' }}
                  onClick={() => downloadBlob(img.blob, img.filename, mimeType)}
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Download {ext.toUpperCase()}</span>
                </button>
              </div>
            ))}
          </div>
        </DownloadResult>
      )}
    </ToolLayout>
  );
}
