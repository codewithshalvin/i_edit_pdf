import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function NotFound() {
  useDocumentMeta('Page Not Found — iEditPDF', 'The requested PDF tool or page was not found.');

  return (
    <section className="section">
      <div className="container" style={{ textAlign: 'center', maxInlineSize: '540px' }}>
        <span className="upload-zone__icon" style={{ marginInline: 'auto' }}>
          <FileQuestion size={28} aria-hidden="true" />
        </span>
        <h1 className="section-title">404 — Page Not Found</h1>
        <p className="section-subtitle" style={{ marginBlockEnd: '1.75rem' }}>
          We couldn&apos;t find the PDF tool or page you were looking for.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn--primary">
            Back to Home
          </Link>
          <Link to="/tools" className="btn btn--outline">
            Browse All Tools
          </Link>
        </div>
      </div>
    </section>
  );
}
