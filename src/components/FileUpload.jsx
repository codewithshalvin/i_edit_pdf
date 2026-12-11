import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { DEFAULT_MAX_FILE_SIZE, validateUploadedFiles } from '../utils/fileValidation';
import { formatFileSize } from '../utils/formatFileSize';
import ErrorMessage from './ErrorMessage';

export default function FileUpload({
  files = [],
  onFilesChange,
  allowedTypes = 'pdf',
  multiple = false,
  maxFiles = 50,
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
  allowReorder = false,
  label,
  helperText,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState([]);

  const acceptMap = {
    pdf: '.pdf,application/pdf',
    jpg: '.jpg,.jpeg,image/jpeg',
    png: '.png,image/png',
    images: '.jpg,.jpeg,.png,image/jpeg,image/png',
    docx: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };

  const defaultLabel =
    label ||
    (allowedTypes === 'pdf'
      ? multiple
        ? 'Drop PDF files here or browse'
        : 'Drop your PDF file here or browse'
      : allowedTypes === 'docx'
        ? 'Drop your Word (.docx) document here or browse'
        : allowedTypes === 'png'
          ? 'Drop PNG images here or browse'
          : 'Drop JPG or PNG images here or browse');

  const defaultHelper =
    helperText ||
    `Max ${formatFileSize(maxFileSize)} per file${multiple ? ` • Up to ${maxFiles} files` : ''}. Processed 100% locally.`;

  async function processIncoming(fileList) {
    if (disabled) return;
    setError('');
    setWarnings([]);

    const result = await validateUploadedFiles(fileList, {
      allowedTypes,
      maxFileSize,
      multiple,
      maxFiles,
    });

    if (result.errors.length > 0) {
      setError(result.errors.join(' '));
    }
    if (result.warnings.length > 0) {
      setWarnings(result.warnings);
    }

    if (result.accepted.length > 0) {
      if (multiple) {
        const merged = [...files, ...result.accepted].slice(0, maxFiles);
        onFilesChange(merged);
      } else {
        onFilesChange([result.accepted[0]]);
      }
    }
  }

  function handleInputChange(e) {
    if (e.target.files && e.target.files.length > 0) {
      processIncoming(e.target.files);
    }
    e.target.value = '';
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer?.files?.length) {
      processIncoming(e.dataTransfer.files);
    }
  }

  function handleRemove(index) {
    const next = files.filter((_, i) => i !== index);
    onFilesChange(next);
    setError('');
  }

  function handleClearAll() {
    onFilesChange([]);
    setError('');
    setWarnings([]);
  }

  function moveItem(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= files.length || fromIndex === toIndex) return;
    const copy = [...files];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    onFilesChange(copy);
  }

  return (
    <div>
      <div
        className={`upload-zone ${isDraggingOver ? 'is-dragging' : ''}`}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setIsDraggingOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDraggingOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsDraggingOver(false);
          }
        }}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptMap[allowedTypes] || '.pdf'}
          multiple={multiple}
          onChange={handleInputChange}
          className="sr-only"
          disabled={disabled}
        />
        <span className="upload-zone__icon">
          <UploadCloud size={26} aria-hidden="true" />
        </span>
        <div className="upload-zone__title">{defaultLabel}</div>
        <p className="upload-zone__meta">{defaultHelper}</p>
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          disabled={disabled}
        >
          Browse{' '}
          {allowedTypes === 'pdf'
            ? multiple
              ? 'PDFs'
              : 'PDF'
            : allowedTypes === 'docx'
              ? 'Word (.docx)'
              : 'Images'}
        </button>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {warnings.map((warn, idx) => (
        <div key={idx} className="alert alert--warning" role="status">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>{warn}</span>
        </div>
      ))}

      {files.length > 0 && (
        <div className="file-list" aria-label="Uploaded files">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {files.length} {files.length === 1 ? 'file' : 'files'} selected
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={handleClearAll}
              disabled={disabled}
            >
              Clear All
            </button>
          </div>

          {files.map((file, idx) => (
            <div
              key={`${file.name}-${file.size}-${idx}`}
              className={`file-item ${draggedIndex === idx ? 'is-dragging-item' : ''}`}
              draggable={allowReorder && !disabled}
              onDragStart={() => allowReorder && setDraggedIndex(idx)}
              onDragOver={(e) => {
                if (allowReorder) e.preventDefault();
              }}
              onDrop={(e) => {
                if (!allowReorder || draggedIndex === null) return;
                e.preventDefault();
                moveItem(draggedIndex, idx);
                setDraggedIndex(null);
              }}
              onDragEnd={() => setDraggedIndex(null)}
            >
              <div className="file-item__info">
                {allowReorder && (
                  <span style={{ color: 'var(--text-muted)', cursor: 'grab' }} aria-hidden="true">
                    <GripVertical size={16} />
                  </span>
                )}
                {allowedTypes === 'pdf' || allowedTypes === 'docx' ? (
                  <FileText
                    size={18}
                    color={allowedTypes === 'docx' ? 'var(--accent-blue)' : 'var(--accent-purple)'}
                    style={{ flexShrink: 0 }}
                    aria-hidden="true"
                  />
                ) : (
                  <ImageIcon size={18} color="var(--accent-blue)" style={{ flexShrink: 0 }} aria-hidden="true" />
                )}
                <span className="file-item__name" title={file.name}>
                  {file.name}
                </span>
                <span className="file-item__size">{formatFileSize(file.size)}</span>
              </div>

              <div className="file-item__actions">
                {allowReorder && (
                  <>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      onClick={() => moveItem(idx, idx - 1)}
                      disabled={disabled || idx === 0}
                      aria-label={`Move ${file.name} up`}
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      onClick={() => moveItem(idx, idx + 1)}
                      disabled={disabled || idx === files.length - 1}
                      aria-label={`Move ${file.name} down`}
                    >
                      <ArrowDown size={15} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn--ghost btn--icon"
                  onClick={() => handleRemove(idx)}
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                >
                  <Trash2 size={15} color="var(--status-error)" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
