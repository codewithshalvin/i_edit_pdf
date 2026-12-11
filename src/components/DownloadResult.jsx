import { CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { formatFileSize } from '../utils/formatFileSize';

export default function DownloadResult({
  title = 'Your document is ready!',
  subtitle,
  fileName,
  fileSize,
  onDownload,
  onReset,
  downloadLabel = 'Download File',
  extraActions,
  children,
}) {
  return (
    <div className="result-card" role="region" aria-label="Processed file result">
      <div className="result-card__header">
        <div>
          <h3 className="result-card__title">
            <CheckCircle2 size={22} aria-hidden="true" />
            <span>{title}</span>
          </h3>
          {(subtitle || fileName) && (
            <p style={{ marginBlockStart: '0.35rem', marginBlockEnd: 0, color: '#065f46', fontSize: '0.92rem' }}>
              {subtitle || (
                <>
                  <strong>{fileName}</strong>
                  {typeof fileSize === 'number' ? ` (${formatFileSize(fileSize)})` : ''}
                </>
              )}
            </p>
          )}
        </div>
        <div className="result-card__actions">
          {onDownload && (
            <button type="button" className="btn btn--primary" onClick={onDownload}>
              <Download size={18} aria-hidden="true" />
              <span>{downloadLabel}</span>
            </button>
          )}
          {extraActions}
          {onReset && (
            <button type="button" className="btn btn--outline" onClick={onReset}>
              <RotateCcw size={16} aria-hidden="true" />
              <span>Start Over</span>
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
