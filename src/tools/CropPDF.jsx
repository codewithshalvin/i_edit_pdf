import { useState } from 'react';
import { Crop } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { useLoadedPdf } from '../hooks/useLoadedPdf';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useToast } from '../context/ToastContext';
import { cropPdfPages } from '../services/pdfService';
import { parsePageRanges } from '../utils/pageRangeParser';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

const CROP_PRESETS = [
  { id: 'none', label: 'No Trim (0 pt)', top: 0, right: 0, bottom: 0, left: 0 },
  { id: 'narrow', label: 'Light Trim (18 pt)', top: 18, right: 18, bottom: 18, left: 18 },
  { id: 'medium', label: 'Standard Margin Trim (36 pt)', top: 36, right: 36, bottom: 36, left: 36 },
  { id: 'wide', label: 'Deep Trim (60 pt)', top: 60, right: 60, bottom: 60, left: 60 },
  { id: 'header-footer', label: 'Trim Header & Footer (54 pt)', top: 54, right: 0, bottom: 54, left: 0 },
];

export default function CropPDF() {
  const { file, numPages, isLoading, loadError, loadFile, resetFile } = useLoadedPdf();
  const [margins, setMargins] = useState({ top: 36, right: 36, bottom: 36, left: 36 });
  const [preset, setPreset] = useState('medium');
  const [pageSelection, setPageSelection] = useState('all');
  const [rangeInput, setRangeInput] = useState('');

  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  function handleFilesChange(nextFiles) {
    reset();
    loadFile(nextFiles[0] || null);
  }

  function applyPreset(presetId) {
    setPreset(presetId);
    const found = CROP_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setMargins({ top: found.top, right: found.right, bottom: found.bottom, left: found.left });
    }
  }

  async function handleCrop() {
    if (!file || numPages < 1) return;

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
        setStatusText('Cropping PDF page boxes...');
        return cropPdfPages(
          file,
          {
            ...margins,
            pageSelection,
            selectedPages,
          },
          setProgress
        );
      },
      'Cropping PDF locally...'
    );

    if (bytes) {
      showToast('PDF cropped successfully!', 'success');
    }
  }

  function handleReset() {
    resetFile();
    reset();
  }

  return (
    <ToolLayout toolId="crop-pdf">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to crop margins"
        disabled={isProcessing}
      />

      <ErrorMessage message={loadError || error} onDismiss={() => setError('')} />

      {isLoading && <ProcessingStatus isProcessing statusText="Loading PDF..." />}

      {file && numPages > 0 && !result && (
        <div className="tool-split" style={{ marginBlockStart: '1.5rem' }}>
          <div>
            <PDFPreview source={file} title={`Page Preview (${numPages} pages)`} initialScale={0.75} />
          </div>

          <div className="panel-card">
            <h2 className="panel-card__title">Crop Settings (Points)</h2>

            <div className="form-group">
              <label htmlFor="crop-preset" className="form-label">
                Quick Presets
              </label>
              <select
                id="crop-preset"
                className="form-select"
                value={preset}
                onChange={(e) => applyPreset(e.target.value)}
              >
                {CROP_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <span className="form-hint">72 pt = 1 inch (25.4 mm).</span>
            </div>

            <div className="form-row form-group">
              {['top', 'right', 'bottom', 'left'].map((side) => (
                <div key={side}>
                  <label htmlFor={`crop-${side}`} className="form-label" style={{ textTransform: 'capitalize' }}>
                    {side} (pt)
                  </label>
                  <input
                    id={`crop-${side}`}
                    type="number"
                    min="0"
                    max="400"
                    className="form-input"
                    value={margins[side]}
                    onChange={(e) => {
                      setPreset('custom');
                      setMargins((prev) => ({
                        ...prev,
                        [side]: Math.max(0, Number(e.target.value) || 0),
                      }));
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="form-group">
              <label htmlFor="crop-pages" className="form-label">
                Apply Crop To
              </label>
              <select
                id="crop-pages"
                className="form-select"
                value={pageSelection}
                onChange={(e) => setPageSelection(e.target.value)}
              >
                <option value="all">All Pages ({numPages})</option>
                <option value="custom">Selected Page Ranges</option>
              </select>
            </div>

            {pageSelection === 'custom' && (
              <div className="form-group">
                <label htmlFor="crop-range" className="form-label">
                  Page Ranges (1-{numPages})
                </label>
                <input
                  id="crop-range"
                  type="text"
                  className="form-input"
                  placeholder="e.g., 1-3, 5"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                />
              </div>
            )}

            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              onClick={handleCrop}
              disabled={isProcessing}
            >
              <Crop size={18} aria-hidden="true" />
              <span>Crop PDF</span>
            </button>
          </div>
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="Cropped PDF Ready!"
            fileName={`${getBaseName(file.name)}-cropped.pdf`}
            fileSize={result.length}
            onDownload={() =>
              downloadBlob(result, `${getBaseName(file.name)}-cropped.pdf`, 'application/pdf')
            }
            onReset={handleReset}
          />
          <PDFPreview source={result} title="Cropped Document Preview" />
        </>
      )}
    </ToolLayout>
  );
}
