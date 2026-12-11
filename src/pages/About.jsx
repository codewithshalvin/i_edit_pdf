import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function About() {
  useDocumentMeta(
    'About iEditPDF — Private Browser PDF Toolkit',
    'Learn how iEditPDF processes PDF documents locally in your browser without servers, accounts, or permanent storage.'
  );

  return (
    <div className="container prose-page">
      <h1>About iEditPDF</h1>
      <p>
        <strong>iEditPDF</strong> ("Everything PDF. Made Simple.") is a privacy-first,
        browser-based PDF toolkit built to handle everyday document tasks without accounts,
        subscriptions, or remote server uploads.
      </p>

      <div className="alert alert--success">
        <ShieldCheck size={20} style={{ flexShrink: 0 }} aria-hidden="true" />
        <span>
          Your documents stay on your device. iEditPDF processes your files directly in your
          browser and does not upload or permanently store them.
        </span>
      </div>

      <h2>How Local Processing Works</h2>
      <p>
        Traditional online PDF tools ask you to upload sensitive contracts, invoices, or personal
        records to remote servers. iEditPDF eliminates that risk by running open-standard PDF
        engines (pdf-lib, PDF.js, jsPDF, and JSZip) inside your browser tab using the HTML5 File
        API, ArrayBuffers, Blobs, and Canvas.
      </p>

      <h2>Core Principles</h2>
      <ul>
        <li>Zero database and zero backend APIs.</li>
        <li>No login, signup, or user tracking.</li>
        <li>No localStorage or sessionStorage persistence of your files.</li>
        <li>Automatic cleanup of object URLs and canvas buffers after processing.</li>
      </ul>

      <h2 id="contact">Contact</h2>
      <p>
        iEditPDF operates entirely client-side as a static web application. For questions about
        privacy or terms, please review our <Link to="/privacy" style={{ color: 'var(--accent-purple)', textDecoration: 'underline' }}>Privacy Policy</Link>{' '}
        and <Link to="/terms" style={{ color: 'var(--accent-purple)', textDecoration: 'underline' }}>Terms of Use</Link>, or explore{' '}
        <Link to="/tools" style={{ color: 'var(--accent-purple)', textDecoration: 'underline' }}>All Tools</Link>.
      </p>
    </div>
  );
}
