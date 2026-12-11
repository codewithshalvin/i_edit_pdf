import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.type}`}>
          {toast.type === 'success' && <CheckCircle2 size={18} aria-hidden="true" />}
          {toast.type === 'error' && <AlertCircle size={18} aria-hidden="true" />}
          {toast.type === 'info' && <Info size={18} aria-hidden="true" />}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            style={{ color: 'inherit', inlineSize: '1.5rem', blockSize: '1.5rem' }}
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
