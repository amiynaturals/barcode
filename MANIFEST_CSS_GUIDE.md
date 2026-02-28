# Manifest Customization Guide - CSS Edition 🎨

## Quick Start

Your manifest now uses **CSS for styling** - this means you can see changes in real-time!

### The Workflow:
1. **Edit** `public/manifest-styles.css`
2. **Save** the file
3. **Preview** updates automatically
4. **Download** the PDF with your customizations

---

## Where to Find the Files

| File | Purpose | Location |
|------|---------|----------|
| **CSS Styles** | All appearance customization | `public/manifest-styles.css` |
| **HTML Template** | Manifest structure | `components/ManifestHTMLTemplate.tsx` |
| **Border Image** | A4 decorative border | `public/manifest-border.png` (create this) |
| **Preview Page** | Where you see changes | `app/manifest-preview/page.tsx` |

---

## How to Add Your A4 Border

### Step 1: Save the Border Image

1. You already have the border image uploaded
2. Save it to: `public/manifest-border.png`
3. Make sure it's PNG format

### Step 2: That's It! ✅

The border will automatically appear in your manifests. The CSS file already references it:

```css
.manifest-page {
  background-image: url('/manifest-border.png');
  background-size: contain;
  background-repeat: no-repeat;
}
```

---

## CSS Customization Examples

All customization is in **`public/manifest-styles.css`**

### Example 1: Change the Title Color

Find this line in the CSS file:

```css
:root {
  --primary-color: #323232;  /* Change this */
}
```

Change it to:
- `#FF0000` for red
- `#0066CC` for blue
- `#008000` for green

### Example 2: Make the Title Larger

Find:
```css
:root {
  --title-size: 36px;  /* Change this */
}
```

Try:
- `48px` for larger
- `28px` for smaller

### Example 3: Change the Background Color

Find:
```css
:root {
  --bg-color: #fafafa;  /* Change this */
}
```

Try:
- `#FFFFFF` for pure white
- `#F0F0F0` for light gray
- `#FFFACD` for light yellow

### Example 4: Adjust Spacing Between Sections

Find:
```css
:root {
  --section-gap: 12px;  /* Change this */
}
```

Increase to add more space, decrease for compact layout.

### Example 5: Change Font Family

Find:
```css
:root {
  --font-family: 'Helvetica', 'Arial', sans-serif;  /* Change this */
}
```

Try:
- `'Georgia', 'Times New Roman', serif` for elegant serif
- `'Courier New', monospace` for technical look
- `'Verdana', sans-serif` for clean sans-serif

---

## Complete CSS Variables Reference

All these can be customized in the `:root` section:

```css
:root {
  /* Colors */
  --primary-color: #323232;        /* Main text color */
  --secondary-color: #666;         /* Secondary text */
  --border-color: #d0d0d0;         /* Border/divider color */
  --bg-color: #fafafa;             /* Page background */
  --box-bg: #ffffff;               /* Box backgrounds */
  --text-dark: #1e1e1e;            /* Dark text */
  --text-light: #999;              /* Light text */
  
  /* Font Sizes (in pixels) */
  --title-size: 36px;              /* "Thank You" */
  --subtitle-size: 26px;           /* Customer name */
  --message-size: 18px;            /* "for your purchase" */
  --body-size: 10px;               /* Order details text */
  
  /* Spacing */
  --section-gap: 12px;             /* Space between barcode items */
  
  /* Font */
  --font-family: 'Helvetica', 'Arial', sans-serif;
}
```

---

## CSS Class Reference

If you want to customize specific sections directly, use these class names:

```css
/* Main container */
.manifest-page { }

/* Header section */
.manifest-header { }
.manifest-title { }
.manifest-buyername { }
.manifest-message { }

/* Divider lines */
.manifest-divider { }

/* Order details */
.manifest-details-box { }
.manifest-details-row { }

/* Signature */
.manifest-signature { }

/* Barcodes */
.manifest-barcodes-header { }
.manifest-barcodes-container { }
.manifest-barcode-item { }
.manifest-barcode-image { }
.manifest-barcode-text { }

/* Footer */
.manifest-footer { }
```

### Example: Add a shadow to the order details box

```css
.manifest-details-box {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
```

### Example: Make barcode items have a background color

```css
.manifest-barcode-item {
  background-color: #f9f9f9;
}
```

---

## How to See Your Changes

1. **Edit the CSS file** → `public/manifest-styles.css`
2. **Save the file**
3. **Refresh the preview page** → `http://localhost:3000/manifest-preview`
4. **Your changes appear automatically!** 🎉

---

## Common Customizations

### Make it More Professional

```css
:root {
  --primary-color: #003366;
  --title-size: 40px;
  --font-family: 'Georgia', serif;
}
```

### Make it Colorful

```css
:root {
  --primary-color: #FF6B6B;
  --border-color: #FF6B6B;
  --bg-color: #FFF5F5;
}
```

### Make it Compact

```css
:root {
  --section-gap: 6px;
  --title-size: 28px;
  --margin: 15mm;
}
```

### Make it Modern

```css
:root {
  --font-family: 'Arial', sans-serif;
  --primary-color: #2E86AB;
  --border-color: #A23B72;
  --bg-color: #FFFFFF;
}
```

---

## Adding Custom Fonts

To use Google Fonts or other web fonts, add to the CSS file:

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap');

:root {
  --font-family: 'Playfair Display', serif;
}
```

---

## Print vs Screen

The CSS includes print-specific styles:

```css
@media print {
  /* Optimizations for printing */
  body {
    margin: 0;
    padding: 0;
  }
}
```

Customize these if needed for different print output.

---

## Quick Tips

✅ **DO:**
- Use hex colors (#FF0000) or named colors (red)
- Test changes by refreshing the preview page
- Keep margins reasonable (15mm-25mm is good)
- Use simple fonts for better PDF compatibility

❌ **DON'T:**
- Use CSS properties not supported by jsPDF (like gradients)
- Make fonts too small (under 8px)
- Use complex animations or transitions
- Modify the HTML structure (edit CSS only)

---

## Still Need Help?

Check these locations:
- **CSS file:** `public/manifest-styles.css`
- **Template:** `components/ManifestHTMLTemplate.tsx`
- **Preview page:** `app/manifest-preview/page.tsx`

Any CSS changes take effect immediately on preview and download!
