import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import ToolLayout from '../components/ToolLayout';
import FileUpload from '../components/FileUpload';
import ErrorMessage from '../components/ErrorMessage';
import ProcessingStatus from '../components/ProcessingStatus';
import DownloadResult from '../components/DownloadResult';
import PDFPreview from '../components/PDFPreview';
import { usePDFProcessor } from '../hooks/usePDFProcessor';
import { useFileTransfer } from '../context/FileTransferContext';
import { useToast } from '../context/ToastContext';
import { mergePdfs } from '../services/pdfService';
import { downloadBlob } from '../utils/downloadFile';

export default function MergePDF() {
  const [files, setFiles] = useState([]);
  const { pendingFiles, consumeTransferFiles } = useFileTransfer();
  const { showToast } = useToast();
  const {
    isProcessing,
    statusText,
    progress,
    error,
    setError,
    result,
    reset,
    run,
  } = usePDFProcessor();

  useEffect(() => {
    if (pendingFiles.length > 0 && files.length === 0) {
      const transferred = consumeTransferFiles();
      if (transferred.length > 0) {
        setFiles(transferred);
      }
    }
  }, [pendingFiles, files.length, consumeTransferFiles]);

  function handleFilesChange(nextFiles) {
    setFiles(nextFiles);
    reset();
  }

  async function handleMerge() {
    if (files.length < 2) {
      setError('Please upload at least 2 PDF files to merge.');
      return;
    }

    const bytes = await run(
      async ({ setProgress, setStatusText }) => {
        setStatusText(`Merging ${files.length} PDF documents...`);
        return mergePdfs(files, setProgress);
      },
      'Merging PDFs locally...'
    );

    if (bytes) {
      showToast('PDFs merged successfully!', 'success');
    }
  }

  function handleDownload() {
    if (!result) return;
    downloadBlob(result, 'merged-document.pdf', 'application/pdf');
    showToast('Downloaded merged-document.pdf', 'success');
  }

  function handleReset() {
    setFiles([]);
    reset();
  }

  return (
    <ToolLayout toolId="merge-pdf">
      <FileUpload
        files={files}
        onFilesChange={handleFilesChange}
        allowedTypes="pdf"
        multiple
        allowReorder
        label="Drop PDF files here to merge"
        helperText="Upload 2 or more PDFs. Drag items or use arrow buttons to set merge order."
        disabled={isProcessing}
      />

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {files.length > 0 && !result && (
        <div style={{ marginBlockStart: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={handleMerge}
            disabled={isProcessing || files.length < 2}
          >
            <Layers size={18} aria-hidden="true" />
            <span>Merge {files.length} PDFs</span>
          </button>
          {files.length === 1 && (
            <span style={{ alignSelf: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Add at least one more PDF file to merge.
            </span>
          )}
        </div>
      )}

      <ProcessingStatus isProcessing={isProcessing} statusText={statusText} progress={progress} />

      {result && (
        <>
          <DownloadResult
            title="PDFs Merged Successfully!"
            fileName="merged-document.pdf"
            fileSize={result.length}
            onDownload={handleDownload}
            onReset={handleReset}
            downloadLabel="Download merged-document.pdf"
          />
          <PDFPreview source={result} title="Merged Document Preview" />
        </>
      )}
    </ToolLayout>
  );
}
