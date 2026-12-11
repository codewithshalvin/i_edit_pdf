import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function Privacy() {
  useDocumentMeta(
    'Privacy Policy — iEditPDF',
    'iEditPDF processes documents 100% locally in your browser with zero uploads, zero databases, and zero permanent storage.'
  );

  return (
    <div className="container prose-page">
      <h1>Privacy Policy</h1>
      <p>
        Your documents stay on your device. iEditPDF processes your files directly in your browser
        and does not upload or permanently store them.
      </p>

      <h2>1. Zero Server Processing</h2>
      <p>
        iEditPDF has no backend database, no file upload endpoints, and no third-party document
        processing APIs. All merging, splitting, rendering, compressing, and editing happens locally
        in your browser memory.
      </p>

      <h2>2. No Persistent File Storage</h2>
      <p>
        We never save your documents or extracted text in <code>localStorage</code>,{' '}
        <code>sessionStorage</code>, cookies, or cloud buckets. Temporary object URLs created for
        downloads and previews are revoked automatically after use or when you leave the tool.
      </p>

      <h2>3. No Accounts or Tracking</h2>
      <p>
        iEditPDF requires no registration, no email address, and no login. You stay in complete
        control of your files at all times.
      </p>
    </div>
  );
}
