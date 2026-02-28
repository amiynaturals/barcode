import JsBarcode from 'jsbarcode';

// Generate barcode as data URL
export function generateBarcodeImage(barcode) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    try {
      JsBarcode(canvas, barcode, {
        format: 'CODE128',
        width: 2,
        height: 80,
        displayValue: true,
        fontSize: 14,
        margin: 10,
      });
      resolve(canvas.toDataURL('image/png'));
    } catch (error) {
      reject(error);
    }
  });
}

// Generate multiple barcodes
export async function generateMultipleBarcodes(barcodes) {
  const promises = barcodes.map((barcode) => generateBarcodeImage(barcode));
  return Promise.all(promises);
}
