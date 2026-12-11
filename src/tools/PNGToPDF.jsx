import ImageToPDFTool from './shared/ImageToPDFTool';

export default function PNGToPDF() {
  return (
    <ImageToPDFTool
      toolId="png-to-pdf"
      allowedTypes="png"
      defaultFilename="png-to-pdf.pdf"
    />
  );
}
