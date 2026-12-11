import { createContext, useCallback, useContext, useState } from 'react';

const FileTransferContext = createContext(null);

/**
 * Holds temporary in-memory File references when a user drops a file on the
 * Home page dropzone and picks a tool to open with that file.
 * Files are never persisted to storage and are cleared immediately upon consumption.
 */
export function FileTransferProvider({ children }) {
  const [pendingFiles, setPendingFiles] = useState([]);

  const setTransferFiles = useCallback((files) => {
    setPendingFiles(Array.isArray(files) ? files : []);
  }, []);

  const consumeTransferFiles = useCallback(() => {
    const current = pendingFiles;
    setPendingFiles([]);
    return current;
  }, [pendingFiles]);

  return (
    <FileTransferContext.Provider
      value={{ pendingFiles, setTransferFiles, consumeTransferFiles }}
    >
      {children}
    </FileTransferContext.Provider>
  );
}

export function useFileTransfer() {
  const ctx = useContext(FileTransferContext);
  if (!ctx) {
    throw new Error('useFileTransfer must be used within FileTransferProvider');
  }
  return ctx;
}
