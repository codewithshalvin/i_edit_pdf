import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/Toast';
import ProcessingStatus from './components/ProcessingStatus';
import { ToastProvider } from './context/ToastContext';
import { FileTransferProvider } from './context/FileTransferContext';
import Home from './pages/Home';

const AllTools = lazy(() => import('./pages/AllTools'));
const About = lazy(() => import('./pages/About'));
const FAQ = lazy(() => import('./pages/FAQ'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Lazy-loaded tool pages keep homepage bundle tiny
const MergePDF = lazy(() => import('./tools/MergePDF'));
const SplitPDF = lazy(() => import('./tools/SplitPDF'));
const OrganizePDF = lazy(() => import('./tools/OrganizePDF'));
const DeletePages = lazy(() => import('./tools/DeletePages'));
const ExtractPages = lazy(() => import('./tools/ExtractPages'));
const JPGToPDF = lazy(() => import('./tools/JPGToPDF'));
const PNGToPDF = lazy(() => import('./tools/PNGToPDF'));
const PDFToJPG = lazy(() => import('./tools/PDFToJPG'));
const PDFToPNG = lazy(() => import('./tools/PDFToPNG'));
const PDFToWord = lazy(() => import('./tools/PDFToWord'));
const WordToPDF = lazy(() => import('./tools/WordToPDF'));
const RotatePDF = lazy(() => import('./tools/RotatePDF'));
const WatermarkPDF = lazy(() => import('./tools/WatermarkPDF'));
const PageNumbers = lazy(() => import('./tools/PageNumbers'));
const CropPDF = lazy(() => import('./tools/CropPDF'));
const CompressPDF = lazy(() => import('./tools/CompressPDF'));
const PDFInfo = lazy(() => import('./tools/PDFInfo'));
const TextExtractor = lazy(() => import('./tools/TextExtractor'));
const PDFViewer = lazy(() => import('./tools/PDFViewer'));

function ScrollHandler() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function PageFallback() {
  return (
    <div className="container" style={{ paddingBlock: '3rem' }}>
      <ProcessingStatus isProcessing statusText="Loading PDF tool..." />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <FileTransferProvider>
          <ScrollHandler />
          <div className="app-shell">
            <Navbar />
            <main className="app-main">
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/tools" element={<AllTools />} />
                  <Route path="/merge-pdf" element={<MergePDF />} />
                  <Route path="/split-pdf" element={<SplitPDF />} />
                  <Route path="/organize-pdf" element={<OrganizePDF />} />
                  <Route path="/delete-pdf-pages" element={<DeletePages />} />
                  <Route path="/extract-pdf-pages" element={<ExtractPages />} />
                  <Route path="/jpg-to-pdf" element={<JPGToPDF />} />
                  <Route path="/png-to-pdf" element={<PNGToPDF />} />
                  <Route path="/pdf-to-jpg" element={<PDFToJPG />} />
                  <Route path="/pdf-to-png" element={<PDFToPNG />} />
                  <Route path="/pdf-to-word" element={<PDFToWord />} />
                  <Route path="/word-to-pdf" element={<WordToPDF />} />
                  <Route path="/rotate-pdf" element={<RotatePDF />} />
                  <Route path="/add-watermark" element={<WatermarkPDF />} />
                  <Route path="/add-page-numbers" element={<PageNumbers />} />
                  <Route path="/crop-pdf" element={<CropPDF />} />
                  <Route path="/compress-pdf" element={<CompressPDF />} />
                  <Route path="/pdf-information" element={<PDFInfo />} />
                  <Route path="/pdf-text-extractor" element={<TextExtractor />} />
                  <Route path="/pdf-viewer" element={<PDFViewer />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/faq" element={<FAQ />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <ToastContainer />
          </div>
        </FileTransferProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
