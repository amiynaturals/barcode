import jsPDF from 'jspdf';
import { generateBarcodeImage } from './barcode';

export async function generateManifestPDF(manifest) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  // Add subtle background color (light gray)
  doc.setFillColor(250, 250, 250);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Decorative top border
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition - 5, pageWidth - margin, yPosition - 5);

  // Title - larger and more prominent
  doc.setFontSize(28);
  doc.setTextColor(50, 50, 50);
  doc.setFont('Helvetica', 'bold');
  doc.text('Thank You', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 12;

  // Buyer name - elegant styling
  doc.setFontSize(20);
  doc.setTextColor(30, 30, 30);
  doc.setFont('Helvetica', 'normal');
  doc.text(`${manifest.buyerName}`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  // Thank you message
  doc.setFontSize(14);
  doc.setTextColor(100, 100, 100);
  doc.text('for your purchase', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 8;

  // Order details section with box
  const detailsBoxY = yPosition;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, detailsBoxY, pageWidth - (margin * 2), 20, 2, 2, 'FD');
  
  yPosition += 6;
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  doc.text(`Order #${manifest.orderNumber}`, margin + 5, yPosition);
  
  // Order value
  const orderValue = parseFloat(manifest.orderValue || '0');
  const formattedValue = `₹${orderValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  doc.text(`Order Value: ${formattedValue}`, pageWidth - margin - 5, yPosition, { align: 'right' });
  
  yPosition += 6;
  doc.text(`AWB: ${manifest.awbNumber}`, margin + 5, yPosition);
  yPosition += 12;

  // Signature line
  doc.setFontSize(11);
  doc.setTextColor(120, 120, 120);
  doc.setFont('Helvetica', 'italic');
  doc.text('with love from amiy naturals', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;

  // Divider line
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // Barcodes section header
  doc.setFontSize(12);
  doc.setTextColor(50, 50, 50);
  doc.setFont('Helvetica', 'bold');
  doc.text('Product Barcodes', margin, yPosition);
  yPosition += 8;

  const barcodeHeight = 25; // mm - slightly larger
  const barcodeSpacing = 8; // mm - more spacing

  for (const barcode of manifest.barcodes) {
    if (yPosition + barcodeHeight > pageHeight - margin - 10) {
      break;
    }

    // Barcode container with subtle border
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.2);
    doc.roundedRect(margin, yPosition - 2, pageWidth - (margin * 2), barcodeHeight + 4, 1, 1, 'FD');

    try {
      const barcodeDataUrl = await generateBarcodeImage(barcode);
      doc.addImage(barcodeDataUrl, 'PNG', margin + 5, yPosition, 80, barcodeHeight);
      
      // Barcode text below
      doc.setFontSize(9);
      doc.setTextColor(60, 60, 60);
      doc.setFont('Helvetica', 'normal');
      doc.text(barcode, margin + 5, yPosition + barcodeHeight + 5);
      
      yPosition += barcodeHeight + barcodeSpacing;
    } catch (error) {
      console.error(`Error generating barcode ${barcode}:`, error);
      // Fallback: just text
      doc.setFontSize(10);
      doc.text(barcode, margin + 5, yPosition);
      yPosition += 12;
    }
  }

  // Footer
  const footerY = pageHeight - 10;
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.setFont('Helvetica', 'normal');
  doc.text('forandbyindusind@gmail.com', pageWidth / 2, footerY, { align: 'center' });

  return doc;
}

export async function generateBatchManifestPDF(manifests) {
  const masterDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  for (let i = 0; i < manifests.length; i++) {
    if (i > 0) {
      masterDoc.addPage();
    }

    const manifestDoc = await generateManifestPDF(manifests[i]);
    const manifestPages = manifestDoc.internal.pages.length - 1;

    // Copy pages from manifest doc to master doc
    for (let page = 1; page <= manifestPages; page++) {
      if (page > 1) {
        masterDoc.addPage();
      }
      const pageData = manifestDoc.output('arraybuffer');
      // Note: jsPDF doesn't have direct page copying, so we'll regenerate
      // For now, we'll create each manifest separately and combine
    }
  }

  // Better approach: generate each manifest and combine
  const allPages = [];
  for (const manifest of manifests) {
    const doc = await generateManifestPDF(manifest);
    allPages.push(doc);
  }

  // Create master document
  const finalDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // For simplicity, we'll generate a combined PDF by adding each manifest as a page
  // Since jsPDF doesn't easily copy pages, we'll use a different approach
  // Generate all manifests and combine them
  const combinedDoc = allPages[0];
  for (let i = 1; i < allPages.length; i++) {
    // This is a workaround - jsPDF doesn't easily merge PDFs
    // We'll need to use a different approach or library
    // For now, let's generate them separately and download as one
  }

  // Actually, let's use a simpler approach: generate each page individually
  const outputDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  for (let i = 0; i < manifests.length; i++) {
    if (i > 0) {
      outputDoc.addPage();
    }
    const manifestDoc = await generateManifestPDF(manifests[i]);
    
    // Get the canvas data and add to output
    const canvas = document.createElement('canvas');
    const imgData = manifestDoc.output('dataurlstring');
    const img = new Image();
    img.src = imgData;
    
    await new Promise((resolve) => {
      img.onload = () => {
        const width = outputDoc.internal.pageSize.getWidth();
        const height = outputDoc.internal.pageSize.getHeight();
        outputDoc.addImage(imgData, 'PNG', 0, 0, width, height);
        resolve(null);
      };
    });
  }

  return outputDoc;
}

// Simplified version that works better with jsPDF
export async function downloadBatchManifests(manifests) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  for (let i = 0; i < manifests.length; i++) {
    if (i > 0) {
      doc.addPage();
    }

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPosition = margin;

    // Add subtle background color
    doc.setFillColor(250, 250, 250);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    // Decorative top border
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition - 5, pageWidth - margin, yPosition - 5);

    // Title
    doc.setFontSize(28);
    doc.setTextColor(50, 50, 50);
    doc.setFont('Helvetica', 'bold');
    doc.text('Thank You', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 12;

    // Buyer name
    doc.setFontSize(20);
    doc.setTextColor(30, 30, 30);
    doc.setFont('Helvetica', 'normal');
    doc.text(`${manifests[i].buyerName}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;

    // Thank you message
    doc.setFontSize(14);
    doc.setTextColor(100, 100, 100);
    doc.text('for your purchase', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 8;

    // Order details section with box
    const detailsBoxY = yPosition;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, detailsBoxY, pageWidth - (margin * 2), 20, 2, 2, 'FD');
    
    yPosition += 6;
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text(`Order #${manifests[i].orderNumber}`, margin + 5, yPosition);
    
    // Order value
    const orderValue = parseFloat(manifests[i].orderValue || '0');
    const formattedValue = `₹${orderValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    doc.text(`Order Value: ${formattedValue}`, pageWidth - margin - 5, yPosition, { align: 'right' });
    
    yPosition += 6;
    doc.text(`AWB: ${manifests[i].awbNumber}`, margin + 5, yPosition);
    yPosition += 12;

    // Signature line
    doc.setFontSize(11);
    doc.setTextColor(120, 120, 120);
    doc.setFont('Helvetica', 'italic');
    doc.text('with love from amiy naturals', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    // Divider line
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    // Barcodes section header
    doc.setFontSize(12);
    doc.setTextColor(50, 50, 50);
    doc.setFont('Helvetica', 'bold');
    doc.text('Product Barcodes', margin, yPosition);
    yPosition += 8;

    const barcodeHeight = 25;
    const barcodeSpacing = 8;

    for (const barcode of manifests[i].barcodes) {
      if (yPosition + barcodeHeight > pageHeight - margin - 10) {
        break;
      }

      // Barcode container with subtle border
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.2);
      doc.roundedRect(margin, yPosition - 2, pageWidth - (margin * 2), barcodeHeight + 4, 1, 1, 'FD');

      try {
        const barcodeDataUrl = await generateBarcodeImage(barcode);
        doc.addImage(barcodeDataUrl, 'PNG', margin + 5, yPosition, 80, barcodeHeight);
        
        // Barcode text below
        doc.setFontSize(9);
        doc.setTextColor(60, 60, 60);
        doc.setFont('Helvetica', 'normal');
        doc.text(barcode, margin + 5, yPosition + barcodeHeight + 5);
        
        yPosition += barcodeHeight + barcodeSpacing;
      } catch (error) {
        console.error(`Error generating barcode ${barcode}:`, error);
        doc.setFontSize(10);
        doc.text(barcode, margin + 5, yPosition);
        yPosition += 12;
      }
    }

    // Footer
    const footerY = pageHeight - 10;
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.setFont('Helvetica', 'normal');
    doc.text('forandbyindusind@gmail.com', pageWidth / 2, footerY, { align: 'center' });
  }

  const fileName = `manifests-${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}
