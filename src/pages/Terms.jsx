import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function Terms() {
  useDocumentMeta(
    'Terms of Use — iEditPDF',
    'Terms of use for the iEditPDF browser-based PDF utility toolkit.'
  );

  return (
    <div className="container prose-page">
      <h1>Terms of Use</h1>
      <p>
        iEditPDF is provided free of charge as a client-side browser utility for everyday PDF
        management.
      </p>

      <h2>1. Local Execution &amp; Responsibility</h2>
      <p>
        Because all operations run locally in your browser, you remain solely responsible for the
        documents you open, edit, and save. Always keep backups of critical original files before
        modifying or compressing them.
      </p>

      <h2>2. Acceptable Use</h2>
      <p>
        You agree to process only documents that you own or have permission to edit or convert.
      </p>

      <h2>3. No Warranty</h2>
      <p>
        iEditPDF is provided "as is" without warranties of any kind. Complex PDF features such as
        DRM encryption, digital signatures, or proprietary forms may not be editable in-browser.
      </p>
    </div>
  );
}
