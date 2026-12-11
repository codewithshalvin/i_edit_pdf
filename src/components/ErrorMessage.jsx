import { AlertCircle, X } from 'lucide-react';

export default function ErrorMessage({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="alert alert--error" role="alert">
      <AlertCircle size={18} style={{ flexShrink: 0, marginBlockStart: '2px' }} aria-hidden="true" />
      <div style={{ flex: 1 }}>{message}</div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn--ghost btn--icon"
          style={{ inlineSize: '1.6rem', blockSize: '1.6rem', color: 'inherit' }}
          onClick={onDismiss}
          aria-label="Dismiss error"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
