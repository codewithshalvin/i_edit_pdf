import { ChevronDown } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const FAQS = [
  {
    q: 'Are my files ever sent to an external server?',
    a: 'No. Every PDF and image operation executes directly inside your browser using JavaScript, Canvas, and WebAssembly workers. No document bytes leave your device.',
  },
  {
    q: 'Does iEditPDF store my documents in browser storage?',
    a: 'No. Files are held only in temporary memory while you are actively using a tool. They are never saved to localStorage, sessionStorage, IndexedDB, or any remote database.',
  },
  {
    q: 'How does PDF compression work in the browser?',
    a: 'Low compression performs lossless structural optimization using object streams while keeping selectable text intact. Medium and High compression render pages and re-encode embedded imagery at smaller resolutions/qualities. iEditPDF always checks the actual resulting byte size and reports truthfully if a file is already optimal.',
  },
  {
    q: 'Why can’t PDF Text Extractor read text from a scanned PDF?',
    a: 'Scanned PDFs contain flat images of pages rather than embedded text objects. Text extraction works on selectable PDF text; scanned documents require Optical Character Recognition (OCR).',
  },
  {
    q: 'Is there a file size or page limit?',
    a: 'By default, individual files are capped at 100 MB to prevent browser tab out-of-memory crashes. Large files over 35 MB show an advisory notice because client-side rendering uses your device RAM.',
  },
  {
    q: 'Can I use iEditPDF on my phone or tablet?',
    a: 'Yes. The entire interface is mobile-responsive and works on modern mobile browsers.',
  },
];

export default function FAQ() {
  useDocumentMeta(
    'Frequently Asked Questions — iEditPDF',
    'Answers about privacy, browser-based PDF processing, compression, OCR limitations, and file limits in iEditPDF.'
  );

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">Help Center</span>
          <h1 className="section-title">Frequently Asked Questions</h1>
          <p className="section-subtitle">
            Everything you need to know about how iEditPDF works locally in your browser.
          </p>
        </div>

        <div className="faq-list">
          {FAQS.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>
                <span>{item.q}</span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
