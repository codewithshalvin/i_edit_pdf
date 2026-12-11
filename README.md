# iEditPDF — All-in-One Browser PDF Toolkit

**Tagline:** *Everything PDF. Made Simple.*

iEditPDF is a 100% client-side, privacy-first PDF utility web application built with React and Vite. Every PDF operation runs directly inside the user's browser—with zero backend, zero database, zero authentication, and zero file uploads.

---

## Privacy Architecture

- **Zero server uploads:** Files are read locally via the browser `File` API and `ArrayBuffer`. No PDF or image data ever leaves your device.
- **No persistent storage:** Documents are never stored in `localStorage`, `sessionStorage`, cookies, or remote databases.
- **Memory management:** Object URLs are revoked after downloads and preview teardowns, offscreen `<canvas>` buffers are cleared, and PDF.js document instances are destroyed on reset or unmount.

> *"Your documents stay on your device. iEditPDF processes your files directly in your browser and does not upload or permanently store them."*

---

## Technology Stack

- **Frontend:** React 18, Vite 6, JavaScript (JSX), React Router DOM 7, CSS3 (custom design system), Lucide React
- **PDF Processing:** `pdf-lib`, `pdfjs-dist` (local bundled worker), `jspdf`, `jszip`, `docx`, `mammoth`
- **Browser APIs:** Canvas API, File API, Blob API, `URL.createObjectURL`

---

## All 19 Implemented Tools

### Organize PDF
1. **Merge PDF** (`/merge-pdf`) — Combine multiple PDFs in custom drag-and-drop order.
2. **Split PDF** (`/split-pdf`) — Split by custom page ranges (`1-3, 5, 7-9`) or one page per file, with individual or ZIP download.
3. **Organize PDF** (`/organize-pdf`) — Reorder, rotate, and delete pages using live PDF.js thumbnails.
4. **Delete PDF Pages** (`/delete-pdf-pages`) — Visually select and remove unwanted pages.
5. **Extract PDF Pages** (`/extract-pdf-pages`) — Extract pages by range or thumbnail selection into a new PDF.

### Convert PDF
6. **JPG to PDF** (`/jpg-to-pdf`) — Convert JPG and PNG images into a PDF with page size, orientation, margin, and fit controls.
7. **PNG to PDF** (`/png-to-pdf`) — Convert PNG images into a properly sized PDF.
8. **PDF to JPG** (`/pdf-to-jpg`) — Render PDF pages to JPG with quality/scale controls and ZIP export.
9. **PDF to PNG** (`/pdf-to-png`) — Render PDF pages to lossless PNG images with ZIP export.
10. **PDF to Word** (`/pdf-to-word`) — Convert PDF files into editable Word (`.docx`) documents or exact layout page-image `.docx` files locally.
11. **Word to PDF** (`/word-to-pdf`) — Convert `.docx` Word documents into selectable-text PDFs with live preview, margins, and page settings.

### Edit PDF
12. **Rotate PDF** (`/rotate-pdf`) — Rotate all pages or individual pages by 90°, 180°, or 270°.
13. **Add Watermark** (`/add-watermark`) — Add text or image watermarks with font size, color, opacity, rotation, and placement options.
14. **Add Page Numbers** (`/add-page-numbers`) — Insert customizable page numbers with prefix/suffix, color, starting number, and cover-page skip.
15. **Crop PDF** (`/crop-pdf`) — Trim page margins using presets or custom point values across all or selected pages.

### Optimize PDF
16. **Compress PDF** (`/compress-pdf`) — Low (lossless structural rebuild), Medium, and High (rasterized) presets with honest byte-size reporting.

### View & Extract
17. **PDF Information** (`/pdf-information`) — Inspect file size, page count, dimensions, orientation, and embedded metadata.
18. **PDF Text Extractor** (`/pdf-text-extractor`) — Extract, search, copy, and download selectable text as `.txt`.
19. **PDF Viewer** (`/pdf-viewer`) — Read PDFs with page navigation, zoom, fit-to-width, and fullscreen support.

---

## Installation & Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview
```

---

## Deployment on Vercel

1. Push the repository to GitHub/GitLab/Bitbucket or deploy via `vercel`.
2. Framework preset: **Vite** (`npm run build`, output directory: `dist`).
3. `vercel.json` is preconfigured with SPA route rewrites so refreshing any tool route (e.g., `/merge-pdf`) resolves cleanly to `/index.html`.
4. The PDF.js worker (`pdf.worker.min.mjs`) is bundled locally into `dist/assets/` via Vite asset imports, so no external worker CDN is required.

---

## Known Limitations

- **Password-protected / DRM-encrypted PDFs:** Encrypted documents cannot be modified or merged in-browser until unlocked; iEditPDF detects and reports encrypted files clearly.
- **Scanned PDFs in Text Extractor:** Text extraction reads embedded PDF text layers. Scanned image-only PDFs require OCR (planned for a future phase).
- **Medium / High Compression:** Browser-based rasterization reduces size for image-heavy PDFs by converting pages into compressed JPEG streams, which removes selectable text. Low compression preserves selectable text via lossless structural optimization.
- **Browser Memory:** Very large PDFs (default cap: 100 MB) consume device RAM during rendering.
