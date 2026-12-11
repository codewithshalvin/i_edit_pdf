import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { getRelatedTools, getToolById } from '../data/toolsCatalog';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import ToolCard from './ToolCard';
import { ToolIcon } from './ToolIcon';

export default function ToolLayout({ toolId, children }) {
  const tool = getToolById(toolId);
  const relatedTools = getRelatedTools(toolId);

  useDocumentMeta(
    tool?.seoTitle || 'iEditPDF Tool',
    tool?.seoDesc || 'Process PDF files directly in your browser.'
  );

  if (!tool) {
    return null;
  }

  return (
    <div className="tool-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/tools">All Tools</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            {tool.name}
          </span>
        </nav>

        <div className="tool-header">
          <div>
            <div className="tool-header__title-row">
              <span className="tool-header__icon">
                <ToolIcon name={tool.icon} size={24} />
              </span>
              <h1 className="tool-header__title">{tool.name}</h1>
            </div>
            <p className="tool-header__desc">{tool.shortDesc}</p>
          </div>

          <div className="privacy-pill" title="Zero server uploads">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Processed locally in browser</span>
          </div>
        </div>

        <div className="tool-workspace">{children}</div>

        <div className="alert alert--info" style={{ marginBlockEnd: '2.5rem' }}>
          <ShieldCheck size={18} style={{ flexShrink: 0, marginBlockStart: '2px' }} aria-hidden="true" />
          <span>
            Your documents stay on your device. iEditPDF processes your files directly in your
            browser and does not upload or permanently store them.
          </span>
        </div>

        {relatedTools.length > 0 && (
          <section aria-labelledby="related-tools-heading">
            <h2
              id="related-tools-heading"
              style={{ fontSize: '1.35rem', fontWeight: 700, marginBlockEnd: '1rem' }}
            >
              Related PDF Tools
            </h2>
            <div className="tools-grid">
              {relatedTools.map((rel) => (
                <ToolCard key={rel.id} tool={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
