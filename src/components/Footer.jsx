import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Link
              to="/"
              className="navbar__brand"
              style={{ marginBlockEnd: '0.75rem' }}
              aria-label="iEditPDF Home"
            >
              <img
                src="/ieditpdf-logo.jpg"
                alt="iEditPDF"
                className="footer__logo-img"
              />
            </Link>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', maxInlineSize: '300px' }}>
              Everything PDF. Made Simple. Fast, private, browser-based PDF tools with zero
              accounts and zero server uploads.
            </p>
            <div className="privacy-pill" style={{ marginBlockStart: '0.75rem' }}>
              <ShieldCheck size={15} aria-hidden="true" />
              <span>100% Client-Side Processing</span>
            </div>
          </div>

          <div>
            <h3 className="footer__heading">Popular Tools</h3>
            <ul className="footer__links">
              <li><Link to="/merge-pdf" className="footer__link">Merge PDF</Link></li>
              <li><Link to="/split-pdf" className="footer__link">Split PDF</Link></li>
              <li><Link to="/compress-pdf" className="footer__link">Compress PDF</Link></li>
              <li><Link to="/pdf-to-jpg" className="footer__link">PDF to JPG</Link></li>
              <li><Link to="/jpg-to-pdf" className="footer__link">JPG to PDF</Link></li>
              <li><Link to="/rotate-pdf" className="footer__link">Rotate PDF</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer__heading">Explore</h3>
            <ul className="footer__links">
              <li><Link to="/tools" className="footer__link">All Tools</Link></li>
              <li><Link to="/organize-pdf" className="footer__link">Organize PDF</Link></li>
              <li><Link to="/add-watermark" className="footer__link">Add Watermark</Link></li>
              <li><Link to="/add-page-numbers" className="footer__link">Add Page Numbers</Link></li>
              <li><Link to="/pdf-to-word" className="footer__link">PDF to Word</Link></li>
              <li><Link to="/word-to-pdf" className="footer__link">Word to PDF</Link></li>
              <li><Link to="/pdf-text-extractor" className="footer__link">PDF Text Extractor</Link></li>
              <li><Link to="/pdf-viewer" className="footer__link">PDF Viewer</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer__heading">Company &amp; Legal</h3>
            <ul className="footer__links">
              <li><Link to="/about" className="footer__link">About</Link></li>
              <li><Link to="/faq" className="footer__link">FAQ</Link></li>
              <li><Link to="/privacy" className="footer__link">Privacy Policy</Link></li>
              <li><Link to="/terms" className="footer__link">Terms</Link></li>
              <li><Link to="/about#contact" className="footer__link">Contact</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>
            &copy; {year} <strong>iEditPDF</strong> &bull; Credit: <strong>ieditPDF-shafe</strong>
          </span>
          <span>Zero servers &bull; Zero tracking &bull; Zero accounts</span>
        </div>
      </div>
    </footer>
  );
}
