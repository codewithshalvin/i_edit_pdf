import ImageToPDFTool from './shared/ImageToPDFTool';

export default function JPGToPDF() {
  return (
    <ImageToPDFTool
      toolId="jpg-to-pdf"
      allowedTypes="images"
      defaultFilename="jpg-to-pdf.pdf"
    />
  );
}
