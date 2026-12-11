import { useMemo, useState } from 'react';
import SearchBar from '../components/SearchBar';
import ToolCard from '../components/ToolCard';
import { TOOL_CATEGORIES, TOOLS_CATALOG } from '../data/toolsCatalog';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function AllTools() {
  useDocumentMeta(
    'All PDF Tools — iEditPDF',
    'Browse all 17 client-side PDF tools including Merge, Split, Compress, Convert, Rotate, Watermark, Crop, and Viewer.'
  );

  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');

  const tools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS_CATALOG.filter((tool) => {
      const catMatch = category === 'all' || tool.category === category;
      const textMatch =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        tool.categoryLabel.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [category, query]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">{TOOLS_CATALOG.length} Free Browser Tools</span>
          <h1 className="section-title">All PDF Tools</h1>
          <p className="section-subtitle">
            Every PDF operation runs directly in your browser with zero file uploads.
          </p>
        </div>

        <div style={{ maxInlineSize: '520px', marginInline: 'auto', marginBlockEnd: '1.5rem' }}>
          <SearchBar
            placeholder="Filter tools by name or task..."
            autoNavigate={false}
            onQueryChange={setQuery}
          />
        </div>

        <div className="category-pills" role="tablist" aria-label="Tool categories">
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={`pill-btn ${category === cat.id ? 'is-active' : ''}`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {tools.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBlockEnd: '0.75rem', fontWeight: 600 }}>
              No tools matched "{query}".
            </p>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => {
                setCategory('all');
                setQuery('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="tools-grid">
            {tools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
