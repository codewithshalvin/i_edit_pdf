import { useCallback, useEffect, useRef, useState } from 'react';
import { openPdfDocument } from '../services/pdfService';
import { useFileTransfer } from '../context/FileTransferContext';

/**
 * Shared hook for tools that load a single PDF into PDF.js for thumbnail/page inspection,
 * handling automatic cleanup of PDF.js document resources on reset or unmount.
 */
export function useLoadedPdf({ acceptTransfer = true } = {}) {
  const [file, setFileState] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const activeDocRef = useRef(null);
  const { pendingFiles, consumeTransferFiles } = useFileTransfer();

  const cleanupDoc = useCallback(async () => {
    if (activeDocRef.current) {
      const docToDestroy = activeDocRef.current;
      activeDocRef.current = null;
      try {
        await docToDestroy.destroy();
      } catch {
        // Ignore cleanup errors
      }
    }
  }, []);

  const loadFile = useCallback(
    async (nextFile) => {
      await cleanupDoc();
      setPdfDoc(null);
      setNumPages(0);
      setLoadError('');

      if (!nextFile) {
        setFileState(null);
        return;
      }

      setFileState(nextFile);
      setIsLoading(true);
      try {
        const { pdfDoc: loaded, numPages: count } = await openPdfDocument(nextFile);
        activeDocRef.current = loaded;
        setPdfDoc(loaded);
        setNumPages(count);
      } catch (err) {
        setLoadError(err?.message || 'Unable to load PDF.');
      } finally {
        setIsLoading(false);
      }
    },
    [cleanupDoc]
  );

  useEffect(() => {
    if (acceptTransfer && pendingFiles.length > 0 && !file) {
      const transferred = consumeTransferFiles();
      if (transferred.length > 0) {
        loadFile(transferred[0]);
      }
    }
  }, [acceptTransfer, pendingFiles, file, consumeTransferFiles, loadFile]);

  useEffect(() => {
    return () => {
      cleanupDoc();
    };
  }, [cleanupDoc]);

  const resetFile = useCallback(() => {
    loadFile(null);
  }, [loadFile]);

  return {
    file,
    pdfDoc,
    numPages,
    isLoading,
    loadError,
    loadFile,
    resetFile,
  };
}
