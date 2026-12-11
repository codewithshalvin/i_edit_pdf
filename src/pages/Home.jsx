import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Lock,
  ShieldCheck,
  Smartphone,
  UploadCloud,
  UserX,
  Zap,
} from 'lucide-react';
import SearchBar from '../components/SearchBar';
import ToolCard from '../components/ToolCard';
import { ToolIcon } from '../components/ToolIcon';
import { POPULAR_TOOL_IDS, TOOL_CATEGORIES, TOOLS_CATALOG } from '../data/toolsCatalog';
import { useFileTransfer } from '../context/FileTransferContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { validateUploadedFiles } from '../utils/fileValidation';
import { formatFileSize } from '../utils/formatFileSize';
import ErrorMessage from '../components/ErrorMessage';

const HERO_QUICK_TOOLS = TOOLS_CATALOG.filter((t) =>
  ['merge-pdf', 'split-pdf', 'compress-pdf', 'pdf-to-jpg', 'pdf-to-word', 'rotate-pdf', 'organize-pdf', 'pdf-viewer', 'pdf-text-extractor'].includes(t.id)
);

const WHY_ITEMS = [
  {
    icon: Zap,
    title: 'Free to Use',
    text: 'Every PDF tool is completely free with no hidden paywalls, watermarks, or daily limits.',
  },
  {
    icon: UserX,
    title: 'No Registration',
    text: 'Start working immediately without creating an account, verifying an email, or signing in.',
  },
  {
    icon: Lock,
    title: 'Zero Server Uploads',
    text: 'Your PDF documents never leave your device. Nothing is sent over the network to process files.',
  },
  {
    icon: Cpu,
    title: 'Browser-Based Processing',
    text: 'Powered by modern WebAssembly and HTML5 Canvas directly inside your browser memory.',
  },
  {
    icon: CheckCircle2,
    title: 'Fast & Simple',
    text: 'Clean interface with instant previews, drag-and-drop ordering, and direct one-click downloads.',
  },
  {
    icon: Smartphone,
    title: 'Mobile Responsive',
    text: 'Works smoothly across desktop, tablet, and smartphone screens whenever you need a quick edit.',
  },
];

const HOME_FAQS = [
  {
    q: 'Are my PDF files uploaded to a server?',
    a: 'No. iEditPDF runs 100% inside your web browser. Your files are read locally via the browser File API and never transmitted to any backend server or third-party API.',
  },
  {
    q: 'Do I need to create an account or pay to download?',
    a: 'Never. There are no accounts, no login screens, and no subscriptions. Every tool processes and downloads directly.',
  },
  {
    q: 'Does iEditPDF work offline?',
    a: 'Once the application and its processing modules have loaded in your browser, all core PDF operations execute locally without needing an active internet connection.',
  },
  {
    q: 'Can I process password-protected PDFs?',
    a: 'Encrypted PDFs require unlocking before editing or merging. If a protected PDF is uploaded, iEditPDF will notify you clearly rather than failing silently.',
  },
];

export default function Home() {
  useDocumentMeta(
    'iEditPDF — All Your PDF Tools. One Simple Place.',
    'Merge, split, compress, convert, rotate, watermark and edit PDF files directly in your browser. Fast, simple, and 100% private.'
  );

  const [activeCategory, setActiveCategory] = useState('all');
  const [isDragging, setIsDragging] = useState(false);
  const [heroError, setHeroError] = useState('');
  const [droppedFiles, setDroppedFiles] = useState([]);
  const inputRef = useRef(null);
  const modalRef = useRef(null);
  const navigate = useNavigate();
  const { setTransferFiles } = useFileTransfer();

  const popularTools = useMemo(
    () => POPULAR_TOOL_IDS.map((id) => TOOLS_CATALOG.find((t) => t.id === id)).filter(Boolean),
    []
  );

  const filteredTools = useMemo(() => {
    if (activeCategory === 'all') return TOOLS_CATALOG;
    return TOOLS_CATALOG.filter((t) => t.category === activeCategory);
  }, [activeCategory]);

  async function handleHeroFiles(fileList) {
    setHeroError('');
    const res = await validateUploadedFiles(fileList, {
      allowedTypes: 'pdf',
      multiple: true,
      maxFiles: 20,
    });

    if (res.errors.length > 0) {
      setHeroError(res.errors.join(' '));
      return;
    }

    if (res.accepted.length > 0) {
      setDroppedFiles(res.accepted);
      modalRef.current?.showModal();
    }
  }

  function launchToolWithFiles(toolPath) {
    setTransferFiles(droppedFiles);
    modalRef.current?.close();
    navigate(toolPath);
  }

  return (
    <>
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero__content">
          <div className="hero__badge">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Everything PDF. Made Simple.</span>
          </div>

          <h1 className="hero__title">
            All Your PDF Tools. <span className="hero__title-accent">One Simple Place.</span>
          </h1>

          <p className="hero__subtitle">
            Merge, split, compress, convert and edit your PDF documents in seconds. Fast, simple
            and secure.
          </p>

          <div className="hero__search-wrap">
            <SearchBar
              large
              placeholder="Search for a PDF tool (e.g., Merge, Compress, PDF to JPG)..."
            />
          </div>

          <div
            className={`hero__dropzone ${isDragging ? 'is-dragging' : ''}`}
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setIsDragging(false);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer?.files?.length) {
                handleHeroFiles(e.dataTransfer.files);
              }
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) {
                  handleHeroFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />

            <span className="upload-zone__icon">
              <UploadCloud size={26} aria-hidden="true" />
            </span>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBlockEnd: '0.3rem' }}>
              Drop a PDF here to get started
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBlockEnd: '0.75rem' }}>
              Choose a PDF from your device and pick any tool to process it locally.
            </p>

            <div className="hero__dropzone-actions">
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={() => inputRef.current?.click()}
              >
                Browse PDF
              </button>
              <Link to="/tools" className="btn btn--outline btn--lg">
                Explore All {TOOLS_CATALOG.length} Tools
              </Link>
            </div>

            <ErrorMessage message={heroError} onDismiss={() => setHeroError('')} />

            <div className="hero__privacy-note">
              <Lock size={14} aria-hidden="true" />
              <span>Zero uploads &bull; Runs 100% in your browser</span>
            </div>
          </div>
        </div>
      </section>

      {/* A. Popular Tools */}
      <section className="section" aria-labelledby="popular-tools-heading">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Most Used</span>
            <h2 id="popular-tools-heading" className="section-title">
              Popular PDF Tools
            </h2>
            <p className="section-subtitle">
              Jump straight into the everyday PDF actions people rely on most.
            </p>
          </div>

          <div className="tools-grid">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>

      {/* B. All Tools by Category */}
      <section className="section section--lavender" aria-labelledby="all-tools-heading">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Complete Toolkit</span>
            <h2 id="all-tools-heading" className="section-title">
              All PDF Tools
            </h2>
            <p className="section-subtitle">
              Every essential utility for organizing, converting, editing, and inspecting PDFs.
            </p>
          </div>

          <div className="category-pills" role="tablist" aria-label="Filter tools by category">
            {TOOL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.id}
                className={`pill-btn ${activeCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="tools-grid">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>

      {/* C. Why Choose iEditPDF? */}
      <section className="section" aria-labelledby="why-heading">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Built for Speed &amp; Trust</span>
            <h2 id="why-heading" className="section-title">
              Why Choose iEditPDF?
            </h2>
            <p className="section-subtitle">
              Designed for professionals, students, and teams who value speed and document privacy.
            </p>
          </div>

          <div className="features-grid">
            {WHY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="feature-card">
                  <span className="feature-card__icon">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className="feature-card__title">{item.title}</h3>
                  <p className="feature-card__text">{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. How It Works */}
      <section
        id="how-it-works"
        className="section section--lavender"
        aria-labelledby="how-heading"
      >
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Simple Workflow</span>
            <h2 id="how-heading" className="section-title">
              How It Works
            </h2>
            <p className="section-subtitle">
              Three straightforward steps — no accounts, no queues, no server wait times.
            </p>
          </div>

          <div className="features-grid">
            <article className="step-card">
              <span className="step-card__num">1</span>
              <h3 className="feature-card__title">Select a Tool</h3>
              <p className="feature-card__text">
                Choose the PDF utility you need, from merging and splitting to watermarking or
                extracting text.
              </p>
            </article>
            <article className="step-card">
              <span className="step-card__num">2</span>
              <h3 className="feature-card__title">Upload Your Document</h3>
              <p className="feature-card__text">
                Drag and drop or browse files from your device. Everything stays safely inside your
                browser tab.
              </p>
            </article>
            <article className="step-card">
              <span className="step-card__num">3</span>
              <h3 className="feature-card__title">Process and Download</h3>
              <p className="feature-card__text">
                Adjust your options, preview the output, and save the finished file straight to your
                device.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* E. Privacy Section */}
      <section className="section" aria-labelledby="privacy-heading">
        <div className="container">
          <div className="privacy-banner">
            <div className="privacy-banner__icon">
              <ShieldCheck size={34} aria-hidden="true" />
            </div>
            <div>
              <h2 id="privacy-heading" style={{ fontSize: '1.45rem', fontWeight: 800, marginBlockEnd: '0.45rem' }}>
                Private by Architecture — Not Just a Promise
              </h2>
              <p style={{ color: 'var(--text-secondary)', marginBlockEnd: '0.85rem' }}>
                Your documents stay on your device. iEditPDF processes your files directly in your
                browser and does not upload or permanently store them. There is no database, no
                cloud bucket, and no file telemetry.
              </p>
              <Link to="/privacy" className="btn btn--outline btn--sm">
                Read Privacy Policy <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* F. FAQ Section */}
      <section className="section section--lavender" aria-labelledby="home-faq-heading">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Quick Answers</span>
            <h2 id="home-faq-heading" className="section-title">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="faq-list">
            {HOME_FAQS.map((item) => (
              <details key={item.q} className="faq-item">
                <summary>
                  <span>{item.q}</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginBlockStart: '2rem' }}>
            <Link to="/faq" className="btn btn--outline">
              View All FAQs
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Tool Picker Dialog for Homepage Dropzone */}
      <dialog
        ref={modalRef}
        aria-labelledby="pick-tool-title"
        style={{
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.5rem',
          maxInlineSize: '620px',
          inlineSize: 'calc(100% - 2rem)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            e.currentTarget.close();
          }
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: '0.75rem' }}>
          <h1 id="pick-tool-title" style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
            Choose a Tool for Your PDF
          </h1>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => modalRef.current?.close()}
            autoFocus
          >
            Close
          </button>
        </div>

        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBlockEnd: '1rem' }}>
          Ready ({droppedFiles.length} {droppedFiles.length === 1 ? 'file' : 'files'}:{' '}
          {droppedFiles.map((f) => `${f.name} (${formatFileSize(f.size)})`).join(', ')})
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
            gap: '0.65rem',
          }}
        >
          {HERO_QUICK_TOOLS.filter((t) => droppedFiles.length === 1 || t.id === 'merge-pdf').map(
            (tool) => (
              <button
                key={tool.id}
                type="button"
                className="btn btn--outline"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
                onClick={() => launchToolWithFiles(tool.path)}
              >
                <ToolIcon name={tool.icon} size={18} />
                <span>{tool.name}</span>
              </button>
            )
          )}
        </div>
      </dialog>
    </>
  );
}
