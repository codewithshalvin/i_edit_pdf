import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { TOOLS_CATALOG } from '../data/toolsCatalog';
import { ToolIcon } from './ToolIcon';

export default function SearchBar({
  placeholder = 'Search PDF tools...',
  large = false,
  onQueryChange,
  autoNavigate = true,
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return TOOLS_CATALOG.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        tool.categoryLabel.toLowerCase().includes(q)
    ).slice(0, 7);
  }, [query]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, []);

  function handleChange(e) {
    const val = e.target.value;
    setQuery(val);
    setOpen(Boolean(val.trim()));
    if (onQueryChange) onQueryChange(val);
  }

  function handleClear() {
    setQuery('');
    setOpen(false);
    if (onQueryChange) onQueryChange('');
  }

  function handleSelect(tool) {
    setQuery('');
    setOpen(false);
    if (onQueryChange) onQueryChange('');
    if (autoNavigate) {
      navigate(tool.path);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter' && matches.length > 0 && autoNavigate) {
      e.preventDefault();
      handleSelect(matches[0]);
    }
  }

  return (
    <div className="search-box" ref={wrapRef}>
      <Search size={large ? 20 : 16} className="search-box__icon" aria-hidden="true" />
      <input
        type="search"
        className={`search-box__input ${large ? 'search-box__input--lg' : ''}`}
        placeholder={placeholder}
        aria-label={placeholder}
        value={query}
        onChange={handleChange}
        onFocus={() => query.trim() && setOpen(true)}
        onKeyDown={handleKeyDown}
      />
      {query && (
        <button
          type="button"
          className="search-box__clear"
          onClick={handleClear}
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}
      {autoNavigate && open && (
        <div className="search-dropdown" role="listbox" aria-label="Matching PDF tools">
          {matches.length === 0 ? (
            <div style={{ padding: '0.75rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              No tools matched "{query}".
            </div>
          ) : (
            matches.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className="search-dropdown__item"
                role="option"
                onClick={() => handleSelect(tool)}
              >
                <span className="tool-card__icon" style={{ inlineSize: 34, blockSize: 34 }}>
                  <ToolIcon name={tool.icon} size={17} />
                </span>
                <span style={{ minInlineSize: 0 }}>
                  <span className="search-dropdown__name">{tool.name}</span>
                  <span className="search-dropdown__desc">{tool.categoryLabel}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
