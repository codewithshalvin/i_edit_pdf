import { useState } from 'react';
import { Stamp } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { addWatermarkToPdf } from '../services/pdfService';
import { parsePageRanges } from '../utils/pageRangeParser';
import { validateUploadedFiles } from '../utils/fileValidation';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

export default function WatermarkPDF() {
  const { file, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [mode, setMode] = useState('text'); // 'text' | 'image'
  const [text, setText] = useState('CONFIDENTIAL');
  const [imageFile, setImageFile] = useState(null);
  const [fontSize, setFontSize] = useState(48);
  const [imageScale, setImageScale] = useState(35);
  const [color, setColor] = useState('#6d28d9');
  const [opacity, setOpacity] = useState(0.35);
  const [rotation, setRotation] = useState(45);
  const [position, setPosition] = useState('center');
  const [pageSelection, setPageSelection] = useState('all'); // 'all' | 'custom'
  const [rangeInput, setRangeInput] = useState('');

  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  async function handleImagePick(e) {
    const picked = e.target.files;
    if (!picked?.length) return;
    const res = await validateUploadedFiles(picked, { allowedTypes: 'images', multiple: false });
    if (res.errors.length > 0) {
      setError(res.errors.join(' '));
      return;
    }
    setImageFile(res.accepted[0] || null);
    setError('');
    e.target.value = '';
  }

  async function handleApply() {
    if (!file || numPages < 1) return;

    if (mode === 'text' && !text.trim()) {
      setError('Please enter watermark text.');
      return;
    }
    if (mode === 'image' && !imageFile) {
      setError('Please select a JPG or PNG image for the watermark.');
      return;
    }

    let selectedPages = null;
    if (pageSelection === 'custom') {
      const parsed = parsePageRanges(rangeInput, numPages);
      if (!parsed.valid) {
        setError(parsed.error);
        return;
      }
      selectedPages = parsed.pages;
    }

    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Applying watermark to PDF pages...');
        return addWatermarkToPdf(
          file,
          {
            mode,
            text,
            imageFile,
            fontSize,
            imageScale,
            color,
            opacity,
            rotation,
            position,
            pageSelection,
            selectedPages,
          },
          setProgress
        );
      },
      'Adding watermark locally...'
    );

    if (bytes) {
      showToast('Watermark applied successfully!', 'success');
    }
  }

  function handleReset() {
    resetFile();
    setImageFile(null);
    reset();
  }

  return (
    <ToolLayout toolId="add-watermark">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to add a watermark"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Loading PDF..." />}

      {file && numPages > 0 && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <PDFPreview source={file} title={`Original Document (${numPages} pages)`} initialScale={0.75} />
          </div>

          <div className="panel-card">
            <h2 className="panel-card__title">Watermark Settings</h2>

            <div className="category-pills" style={{ justifyContent: 'flex-start', marginBlockEnd: '1rem' }}>
              <button
                type="button"
                className={`pill-btn ${mode === 'text' ? 'is-active' : ''}`}
                onClick={() => setMode('text')}
              >
                Text Watermark
              </button>
              <button
                type="button"
                className={`pill-btn ${mode === 'image' ? 'is-active' : ''}`}
                onClick={() => setMode('image')}
              >
                Image Watermark
              </button>
            </div>

            {mode === 'text' ? (
              <>
                <div className="form-group">
                  <label htmlFor="wm-text" className="form-label">
                    Watermark Text
                  </label>
                  <input
                    id="wm-text"
                    type="text"
                    className="form-input"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="e.g., CONFIDENTIAL"
                  />
                </div>

                <div className="form-row form-group">
                  <div>
                    <label htmlFor="wm-size" className="form-label">
                      Font Size: {fontSize}pt
                    </label>
                    <input
                      id="wm-size"
                      type="range"
                      min="12"
                      max="120"
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
                    />
                  </div>
                  <div>
                    <label htmlFor="wm-color" className="form-label">
                      Text Color
                    </label>
                    <div className="color-row">
                      <input
                        id="wm-color"
                        type="color"
                        className="color-input"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                      />
                      <span style={{ fontSize: '0.84rem', fontFamily: 'var(--font-mono)' }}>
                        {color}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="wm-image" className="form-label">
                    Watermark Image (PNG or JPG)
                  </label>
                  <input
                    id="wm-image"
                    type="file"
                    accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                    onChange={handleImagePick}
                    className="form-input"
                  />
                  {imageFile && (
                    <span className="form-hint">Selected: {imageFile.name}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="wm-img-scale" className="form-label">
                    Image Width (% of page): {imageScale}%
                  </label>
                  <input
                    id="wm-img-scale"
                    type="range"
                    min="10"
                    max="90"
                    value={imageScale}
                    onChange={(e) => setImageScale(Number(e.target.value))}
                    style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="wm-opacity" className="form-label">
                Opacity: {Math.round(opacity * 100)}%
              </label>
              <input
                id="wm-opacity"
                type="range"
                min="0.05"
                max="1"
                step="0.05"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="wm-rotation" className="form-label">
                Rotation Angle: {rotation}&deg;
              </label>
              <input
                id="wm-rotation"
                type="range"
                min="-90"
                max="90"
                step="5"
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                style={{ inlineSize: '100%', accentColor: 'var(--accent-purple)' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="wm-pos" className="form-label">
                Position
              </label>
              <select
                id="wm-pos"
                className="form-select"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="center">Center</option>
                <option value="top-left">Top Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                {mode === 'text' && <option value="tile">Diagonal Tile Pattern</option>}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="wm-pages" className="form-label">
                Apply To
              </label>
              <select
                id="wm-pages"
                className="form-select"
                value={pageSelection}
                onChange={(e) => setPageSelection(e.target.value)}
              >
                <option value="all">All Pages ({numPages})</option>
                <option value="custom">Specific Page Ranges</option>
              </select>
            </div>

            {pageSelection === 'custom' && (
              <div className="form-group">
                <label htmlFor="wm-range" className="form-label">
                  Page Ranges (1-{numPages})
                </label>
                <input
                  id="wm-range"
                  type="text"
                  className="form-input"
                  placeholder="e.g., 1, 3-5"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                />
              </div>
            )}

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleApply}
              disabled={isProcessing}
            >
              <Stamp size={18} aria-hidden="true" />
              <span>Add Watermark</span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="Watermarked PDF Ready!"
            fileName={`${getBaseName(file.name)}-watermarked.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(
                result,
                `${getBaseName(file.name)}-watermarked.pdf`,
                'application/pdf'
              )
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Watermarked PDF Preview" />
        </>
      )}
    </ToolLayout>
  );
}
