import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Info, RotateCcw, Search } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useFileTransfer } from '../context/FileTransferContext';
import { useToast } from '../context/ToastContext';
import { extractTextFromPdf } from '../services/pdfService';
import { downloadBlob, getBaseName } from '../utils/downloadFile';

export default function TextExtractor() {
  const [file, setFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { pendingFiles, consumeTransferFiles } = useFileTransfer();
  const { showToast } = useToast();
  const { isProcessing, statusText, progress, error, setError, result, reset, run } =
    usePDFProcessor();

  async function extract(targetFile) {
    setFile(targetFile);
    setSearchTerm('');
    if (!targetFile) {
      reset();
      return;
    }

    await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText('Extracting text from PDF pages...');
        return extractTextFromPdf(targetFile, setProgress);
      },
      'Reading selectable text...'
    );
  }

  useEffect(() => {
    if (pendingFiles.length > 0 && !file) {
      const transferred = consumeTransferFiles();
      if (transferred.length > 0) extract(transferred[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFiles, file]);

  const filteredPages = useMemo(() => {
    if (!result) return [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return result.pages;
    return result.pages.filter((p) => p.text.toLowerCase().includes(q));
  }, [result, searchTerm]);

  const matchCount = useMemo(() => {
    if (!result || !searchTerm.trim()) return 0;
    const q = searchTerm.trim().toLowerCase();
    let count = 0;
    for (const page of result.pages) {
      const lower = page.text.toLowerCase();
      let idx = lower.indexOf(q);
      while (idx !== -1) {
        count += 1;
        idx = lower.indexOf(q, idx + q.length);
      }
    }
    return count;
  }, [result, searchTerm]);

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.fullText);
      showToast('Extracted text copied to clipboard!', 'success');
    } catch {
      showToast('Unable to copy automatically. Select the text manually.', 'error');
    }
  }

  function handleDownloadTxt() {
    if (!result || !file) return;
    downloadBlob(
      new Blob([result.fullText], { type: 'text/plain;charset=utf-8' }),
      `${getBaseName(file.name)}-extracted.txt`,
      'text/plain;charset=utf-8'
    );
    showToast('Downloaded extracted text (.txt)', 'success');
  }

  function handleReset() {
    setFile(null);
    setSearchTerm('');
    reset();
  }

  return (
    <ToolLayout toolId="pdf-text-extractor">
      <FileUpload
        files={file ? [file] : []}
        onFilesChange={(files) => extract(files[0] || null)}
        allowedTypes="pdf"
        multiple={false}
        label="Drop a PDF file here to extract selectable text"
        disabled={isProcessing}
      />

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <div style={{ marginBlockStart: '1.5rem' }}>
          {!result.hasSelectableText && (
            <div className="alert alert--warning" role="note">
              <Info size={18} style={{ flexShrink: 0, marginBlockStart: '2px' }} />
              <span>
                No selectable text was found in this PDF. It appears to be a scanned image-based PDF.
                Scanned documents require OCR (Optical Character Recognition) to convert images into
                editable text.
              </span>
            </div>
          )}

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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: '1 1 260px' }}>
              <div className="search-box">
                <Search size={16} className="search-box__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-box__input"
                  placeholder="Search inside extracted text..."
                  aria-label="Search inside extracted text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              {searchTerm.trim() && (
                <span style={{ fontSize: '0.84rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {matchCount} match{matchCount === 1 ? '' : 'es'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={handleCopy}
                disabled={!result.hasSelectableText}
              >
                <Copy size={15} /> Copy Text
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleDownloadTxt}
                disabled={!result.hasSelectableText}
              >
                <Download size={15} /> Download .TXT
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleReset}>
                <RotateCcw size={15} /> Reset
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredPages.length === 0 ? (
              <div className="empty-state">No pages matched &quot;{searchTerm}&quot;.</div>
            ) : (
              filteredPages.map((page) => (
                <div key={page.pageNumber} className="panel-card">
                  <div className="panel-card__title">
                    <span>Page {page.pageNumber}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {page.text.length} chars
                    </span>
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.86rem',
                      lineHeight: 1.55,
                      color: 'var(--text-primary)',
                      maxBlockSize: '360px',
                      overflowY: 'auto',
                    }}
                  >
                    {page.text || '(No selectable text on this page)'}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
