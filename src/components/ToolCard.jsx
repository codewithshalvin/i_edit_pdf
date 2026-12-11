import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ToolIcon } from './ToolIcon';

export default function ToolCard({ tool }) {
  return (
    <Link to={tool.path} className="tool-card">
      <div className="tool-card__top">
        <span
          className={`tool-card__icon ${
            tool.accent === 'blue' ? 'tool-card__icon--blue' : ''
          }`}
        >
          <ToolIcon name={tool.icon} size={23} />
        </span>
        <span className="tool-card__badge">{tool.categoryLabel}</span>
      </div>
      <h3 className="tool-card__title">{tool.name}</h3>
      <p className="tool-card__desc">{tool.shortDesc}</p>
      <span className="tool-card__cta">
        Open Tool <ArrowRight size={16} aria-hidden="true" />
      </span>
    </Link>
  );
}
