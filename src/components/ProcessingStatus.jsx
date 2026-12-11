import { Loader2 } from 'lucide-react';

export default function ProcessingStatus({
  isProcessing,
  statusText = 'Processing document locally...',
  progress = null,
}) {
  if (!isProcessing) return null;

  const hasDeterminate =
    typeof progress === 'number' && !Number.isNaN(progress) && progress >= 0 && progress <= 100;

  return (
    <div className="processing-box" role="status" aria-live="polite">
      <div className="processing-box__header">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <Loader2 size={18} className="spin" aria-hidden="true" />
          <span>{statusText}</span>
        </span>
        {hasDeterminate && <span>{Math.round(progress)}%</span>}
      </div>
      <div className="progress-track">
        <div
          className={`progress-fill ${hasDeterminate ? '' : 'progress-fill--indeterminate'}`}
          style={hasDeterminate ? { inlineSize: `${Math.round(progress)}%` } : undefined}
        />
      </div>
    </div>
  );
}
