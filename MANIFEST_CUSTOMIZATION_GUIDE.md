# Manifest PDF Customization Guide

## Overview

The manifest PDF is generated using a programmatic approach with jsPDF, ensuring reliable, fast PDF creation without rendering issues.

## Key Files

- **`lib/pdf-simple.ts`** - PDF generation code (modify this to customize design)
- **`app/manifest-preview/page.tsx`** - Preview page showing the manifest
- **`lib/barcode.ts`** - Barcode generation

## How It Works

1. **pdf-simple.ts** contains the `generateManifestPDFSimple()` function
2. This function uses jsPDF to directly render PDF content programmatically
3. Barcodes are generated on-the-fly using `generateBarcodeImage()`
4. The PDF is created with precise layout, fonts, colors, and positioning
5. No HTML cloning or rendering issues - pure PDF generation

## Customization Examples

To customize the manifest, edit the `generateManifestPDFSimple()` function in `lib/pdf-simple.ts`.

### Example 1: Change Title Color

Find this line:
```typescript
doc.setTextColor(50, 50, 50);  // RGB values for dark gray
doc.setFont('Helvetica', 'bold');
doc.text('Thank You', pageWidth / 2, yPosition, { align: 'center' });
```

Change the RGB values:
- `doc.setTextColor(255, 0, 0)` - Red
- `doc.setTextColor(0, 128, 0)` - Green
- `doc.setTextColor(0, 0, 255)` - Blue

### Example 2: Adjust Font Size

Find the title section:
```typescript
doc.setFontSize(28);  // Title size
doc.text('Thank You', pageWidth / 2, yPosition, { align: 'center' });
```

Change `28` to any size:
- `24` - Smaller
- `36` - Larger
- `40` - Very large

### Example 3: Change Spacing Between Sections

Find the spacing variables:
```typescript
yPosition += 12;  // Space after title
yPosition += 10;  // Space after name
yPosition += 8;   // Space after message
```

Increase these numbers for more space, decrease for less.

### Example 4: Modify Colors Throughout

The document uses these color-setting functions:
```typescript
doc.setTextColor(R, G, B);      // Text color (0-255 each)
doc.setDrawColor(R, G, B);      // Line/border color
doc.setFillColor(R, G, B);      // Background color
```

Example: Change background color of order details box:
```typescript
doc.setFillColor(255, 255, 200);  // Light yellow instead of white
```

## Adding Decorative Borders

To add decorative borders like your A4 border design, you can draw borders programmatically in the PDF.

### Add a Decorative Border Frame

Edit `lib/pdf-simple.ts` in the `generateManifestPDFSimple()` function and add border lines:

```typescript
const pageWidth = doc.internal.pageSize.getWidth();
const pageHeight = doc.internal.pageSize.getHeight();
const margin = 20;
const borderMargin = 5; // Distance from edge

// Draw decorative border frame
doc.setDrawColor(180, 130, 80);  // Brown color
doc.setLineWidth(2);

// Top border
doc.line(borderMargin, borderMargin, pageWidth - borderMargin, borderMargin);

// Bottom border
doc.line(borderMargin, pageHeight - borderMargin, pageWidth - borderMargin, pageHeight - borderMargin);

// Left border
doc.line(borderMargin, borderMargin, borderMargin, pageHeight - borderMargin);

// Right border
doc.line(pageWidth - borderMargin, borderMargin, pageWidth - borderMargin, pageHeight - borderMargin);
```

### Add Border Image (Advanced)

To add your PNG border image to each PDF:

1. Save your border image as: `public/manifest-border.png`
2. In `generateManifestPDFSimple()`, add:

```typescript
try {
  doc.addImage('/manifest-border.png', 'PNG', 0, 0, pageWidth, pageHeight);
} catch (error) {
  console.log('Border image not found, continuing without it');
}
```

Note: The image will be placed behind all other content.

## jsPDF Reference for Manifest Customization

Here are the key jsPDF methods used in `generateManifestPDFSimple()`:

| Method | Purpose | Example |
|--------|---------|---------|
| `doc.setFontSize(size)` | Set text size in points | `doc.setFontSize(28)` |
| `doc.setTextColor(r, g, b)` | Set text color (RGB 0-255) | `doc.setTextColor(50, 50, 50)` |
| `doc.setFont(family, style)` | Set font type | `doc.setFont('Helvetica', 'bold')` |
| `doc.text(text, x, y, options)` | Add text to PDF | `doc.text('Hello', 10, 10)` |
| `doc.line(x1, y1, x2, y2)` | Draw a line | `doc.line(10, 10, 100, 10)` |
| `doc.roundedRect(x, y, w, h, rx, ry)` | Draw rounded rectangle | `doc.roundedRect(10, 10, 100, 20, 2, 2)` |
| `doc.addImage(src, format, x, y, w, h)` | Add image | `doc.addImage(barcode, 'PNG', 10, 10, 80, 25)` |
| `doc.setDrawColor(r, g, b)` | Set line/border color | `doc.setDrawColor(200, 200, 200)` |
| `doc.setFillColor(r, g, b)` | Set background color | `doc.setFillColor(255, 255, 255)` |
| `doc.setLineWidth(width)` | Set line thickness | `doc.setLineWidth(0.5)` |

All positions are in millimeters (mm) by default.

## Tips for Best Results

1. **Test in preview first** - Make changes and check the preview before downloading
2. **Print quality** - The PDF is generated at 2x scale for sharp printing
3. **A4 dimensions** - Template is exactly A4 size (210mm × 297mm)
4. **Border image** - Should be PNG with transparent background for best results
5. **Browser reload** - Refresh the page after making changes to see updates

## Advanced: Adding New Sections

If you want to add a new section (like a special message or QR code), you can add it to the ManifestTemplate. For example:

```tsx
{/* Add after the signature section */}
<div style={{ textAlign: 'center', marginTop: '20px', fontSize: '12px' }}>
  <p style={{ margin: '0' }}>Your custom message here</p>
</div>
```

## PDF Generation for Production

When you're ready to generate manifests in production, use the functions from `lib/pdf-simple.ts`:

### Generate Single Manifest

```typescript
import { downloadManifestPDF } from '@/lib/pdf-simple';
import type { ManifestData } from '@/lib/pdf-simple';

const manifest: ManifestData = {
  orderNumber: '4023',
  awbNumber: 'BIG12345678',
  buyerName: 'Rajesh',
  orderValue: '2499.99',
  barcodes: ['s-as-reg-0001', 's-as-mini-0002'],
};

await downloadManifestPDF(manifest, 'manifest-4023.pdf');
```

### Get PDF as Data URL (for preview)

```typescript
import { generateManifestPDFAsDataUrl } from '@/lib/pdf-simple';

const pdfDataUrl = await generateManifestPDFAsDataUrl(manifest);
// Use pdfDataUrl in an iframe or for email attachment
```

### Batch Processing

For multiple manifests, generate and download each one:

```typescript
const manifests: ManifestData[] = [/* array of manifests */];

for (const manifest of manifests) {
  await downloadManifestPDF(manifest, `manifest-${manifest.orderNumber}.pdf`);
}
```

## Troubleshooting

**Q: Changes aren't showing in the preview?**
- Refresh the page (Ctrl+R or Cmd+R)
- Check that you saved the file
- Look for TypeScript errors in the browser console
- Restart the dev server if changes don't appear

**Q: PDF generation fails?**
- Check the browser console (F12 → Console) for error messages
- Make sure all barcode strings are valid
- Verify that `lib/pdf-simple.ts` has no syntax errors

**Q: Barcode images aren't showing?**
- Check the browser console for barcode generation errors
- Try using a different barcode format in `lib/barcode.ts`
- Ensure barcodes are not too long

**Q: Text is cut off at the bottom?**
- Reduce `yPosition` increments to make sections more compact
- Decrease font sizes
- Reduce the number of barcodes or show fewer per page
- The A4 template has margins of 20mm - keep content within bounds

**Q: PDF looks different on different devices?**
- jsPDF generates consistent PDFs across devices
- Font rendering may vary slightly - this is normal
- Test PDF on actual printer for final results

## Need Help?

The manifest template is fully customizable with CSS. Refer to the inline comments in `components/ManifestTemplate.tsx` for each section.
