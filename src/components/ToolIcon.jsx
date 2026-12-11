import {
  Crop,
  Eye,
  FileImage,
  FileOutput,
  FilePenLine,
  FileText,
  FileType,
  Hash,
  Image,
  ImagePlus,
  Images,
  Info,
  Layers,
  LayoutGrid,
  Minimize2,
  RotateCw,
  Scissors,
  Stamp,
  Trash2,
} from 'lucide-react';

const ICON_MAP = {
  Layers,
  Scissors,
  LayoutGrid,
  Trash2,
  FileOutput,
  ImagePlus,
  FileImage,
  Images,
  Image,
  FileType,
  FilePenLine,
  RotateCw,
  Stamp,
  Hash,
  Crop,
  Minimize2,
  Info,
  FileText,
  Eye,
};

export function ToolIcon({ name, size = 22, className = '' }) {
  const IconComponent = ICON_MAP[name] || FileText;
  return <IconComponent size={size} className={className} aria-hidden="true" />;
}
