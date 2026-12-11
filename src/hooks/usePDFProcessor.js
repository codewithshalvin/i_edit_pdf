import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Manage async PDF/Image processing state, errors, progress, and cleanup on unmount.
 */
export function usePDFProcessor() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reset = useCallback(() => {
    setIsProcessing(false);
    setStatusText('');
    setProgress(null);
    setError('');
    setResult(null);
  }, []);

  const run = useCallback(async (taskFn, initialStatus = 'Processing locally...') => {
    setIsProcessing(true);
    setStatusText(initialStatus);
    setProgress(null);
    setError('');
    setResult(null);

    try {
      const output = await taskFn({
        setProgress: (val) => {
          if (mountedRef.current) setProgress(val);
        },
        setStatusText: (txt) => {
          if (mountedRef.current) setStatusText(txt);
        },
      });
      if (mountedRef.current) {
        setResult(output);
      }
      return output;
    } catch (err) {
      const msg = err?.message || 'An unexpected error occurred while processing the file.';
      if (mountedRef.current) {
        setError(msg);
      }
      return null;
    } finally {
      if (mountedRef.current) {
        setIsProcessing(false);
      }
    }
  }, []);

  return {
    isProcessing,
    statusText,
    progress,
    error,
    setError,
    result,
    setResult,
    reset,
    run,
  };
}
