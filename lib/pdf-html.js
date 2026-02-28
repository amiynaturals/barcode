import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Generates a manifest PDF from an HTML element using html2canvas
 * This approach allows full CSS customization of the manifest template
 *
 * Usage:
 * 1. Render your ManifestTemplate component with a ref
 * 2. Pass the ref element to this function
 * 3. The PDF will be generated with all CSS styles applied
 */
export async function generateManifestPDFFromHTML(element, fileName = 'manifest.pdf') {
  try {
    // Wait for all images to load first
    await waitForImagesToLoad(element);

    // Small delay to ensure rendering is complete
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Capture the element as a canvas with high DPI for print quality
    const canvas = await html2canvas(element, {
      scale: 2, // Higher scale = better quality for print
      useCORS: true,
      logging: false,
      allowTaint: true,
      backgroundColor: '#fafafa',
      imageTimeout: 3000,
    });

    // Create PDF with A4 dimensions
    const imgData = canvas.toDataURL('image/png', 0.95);

    if (!imgData || imgData.length < 100) {
      throw new Error('Failed to generate valid image data from canvas');
    }

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const imgWidth = 210; // A4 width in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    doc.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

    doc.save(fileName);
  } catch (error) {
    console.error('Error generating PDF from HTML:', error);
    throw error;
  }
}

/**
 * Wait for all images in an element to load
 */
function waitForImagesToLoad(element) {
  const images = Array.from(element.querySelectorAll('img'));

  if (images.length === 0) {
    return Promise.resolve();
  }

  return Promise.all(
    images.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve();
          } else {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
            // Timeout after 5 seconds
            setTimeout(resolve, 5000);
          }
        })
    )
  ).then(() => undefined);
}

/**
 * Generates a manifest PDF from HTML and returns it as data URL for preview
 */
export async function generateManifestPDFFromHTMLAsDataUrl(element) {
  try {
    console.log('Starting PDF generation...');

    // Validate element
    if (!element) {
      throw new Error('No element provided for PDF generation');
    }

    console.log('Element dimensions:', {
      width: element.offsetWidth,
      height: element.offsetHeight,
      scrollWidth: element.scrollWidth,
      scrollHeight: element.scrollHeight,
    });

    // Wait for all images to load first
    console.log('Waiting for images to load...');
    await waitForImagesToLoad(element);
    console.log('All images loaded');

    // Small delay to ensure rendering is complete
    await new Promise((resolve) => setTimeout(resolve, 500));

    console.log('Converting HTML to canvas...');
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      allowTaint: true,
      backgroundColor: '#fafafa',
      imageTimeout: 3000,
      ignoreElements: (el) => {
        // Ignore loading state elements
        return el.textContent?.includes('Loading') || false;
      },
    });

    console.log('Canvas created:', {
      width: canvas.width,
      height: canvas.height,
    });

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error('Canvas has invalid dimensions');
    }

    console.log('Converting canvas to image data...');
    const imgData = canvas.toDataURL('image/png', 0.95);

    // Validate that we have actual image data
    if (!imgData || imgData.length < 100) {
      throw new Error(`Canvas conversion failed. Data length: ${imgData?.length || 0}`);
    }

    console.log('Image data generated, size:', imgData.length, 'bytes');

    console.log('Creating PDF document...');
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    console.log('Adding image to PDF:', {
      width: imgWidth,
      height: imgHeight,
    });

    // Use a PNG format that jsPDF understands better
    doc.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

    console.log('Generating PDF data URL...');
    const result = doc.output('dataurlstring');

    if (!result) {
      throw new Error('PDF output is empty');
    }

    console.log('PDF generated successfully, size:', result.length);
    return result;
  } catch (error) {
    console.error('Error generating PDF from HTML:', error);
    throw new Error(`PDF generation failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Generates multiple manifests as a single PDF file
 */
export async function generateBatchManifestPDFFromHTML(elements, fileName = 'manifests.pdf') {
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    for (let i = 0; i < elements.length; i++) {
      if (i > 0) {
        doc.addPage();
      }

      // Wait for images in this element
      await waitForImagesToLoad(elements[i]);
      await new Promise((resolve) => setTimeout(resolve, 200));

      const canvas = await html2canvas(elements[i], {
        scale: 2,
        useCORS: true,
        logging: false,
        allowTaint: true,
        backgroundColor: '#fafafa',
        imageTimeout: 3000,
      });

      const imgData = canvas.toDataURL('image/png', 0.95);

      if (!imgData || imgData.length < 100) {
        console.warn(`Skipping page ${i + 1} - invalid image data`);
        continue;
      }

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      doc.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    }

    doc.save(fileName);
  } catch (error) {
    console.error('Error generating batch PDF from HTML:', error);
    throw error;
  }
}
