'use client';

import { forwardRef, useEffect, useState } from 'react';
import { generateBarcodeImage } from '@/lib/barcode';

/**
 * HTML-based Manifest Template
 * Styled using CSS for easy customization
 * Edit public/manifest-styles.css to change appearance
 */
const ManifestHTMLTemplate = forwardRef(
  ({ data }, ref) => {
    const [barcodeImages, setBarcodeImages] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const loadBarcodes = async () => {
        const images = {};
        for (const barcode of data.barcodes) {
          try {
            const img = await generateBarcodeImage(barcode);
            images[barcode] = img;
          } catch (error) {
            console.error(`Error generating barcode ${barcode}:`, error);
          }
        }
        setBarcodeImages(images);
        setLoading(false);
      };

      loadBarcodes();
    }, [data.barcodes]);

    const orderValue = parseFloat(data.orderValue || '0');
    const formattedValue = `₹${orderValue.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

    return (
      <>
        <link rel="stylesheet" href="/manifest-styles.css" />
        <div ref={ref} className="manifest-page">
          {/* Header */}
          <div className="manifest-header">
            <h1 className="manifest-title">Thank You</h1>
            <h2 className="manifest-buyername">{data.buyerName}</h2>
            <p className="manifest-message">for your purchase</p>
          </div>

          {/* Divider */}
          <div className="manifest-divider" />

          {/* Order Details */}
          <div className="manifest-details-box">
            <div className="manifest-details-row">
              <div>Order #{data.orderNumber}</div>
              <div>Order Value: {formattedValue}</div>
            </div>
            <div className="manifest-details-row">
              <div>AWB: {data.awbNumber}</div>
            </div>
          </div>

          {/* Signature */}
          <div className="manifest-signature">with love from amiy naturals</div>

          {/* Divider */}
          <div className="manifest-divider" />

          {/* Barcodes Section */}
          <h3 className="manifest-barcodes-header">Product Barcodes</h3>
          <div className="manifest-barcodes-container">
            {!loading ? (
              data.barcodes.map((barcode) => (
                <div key={barcode} className="manifest-barcode-item">
                  {barcodeImages[barcode] ? (
                    <div className="manifest-barcode-image">
                      <img
                        src={barcodeImages[barcode]}
                        alt={barcode}
                      />
                    </div>
                  ) : (
                    <div className="manifest-barcode-image">
                      <span style={{ fontSize: '12px', color: '#999' }}>Loading...</span>
                    </div>
                  )}
                  <p className="manifest-barcode-text">{barcode}</p>
                </div>
              ))
            ) : (
              <p style={{ color: '#999', fontSize: '12px' }}>Loading barcodes...</p>
            )}
          </div>

          {/* Footer */}
          <div className="manifest-footer">support@mayinbrands.com</div>
        </div>
      </>
    );
  }
);

ManifestHTMLTemplate.displayName = 'ManifestHTMLTemplate';

export default ManifestHTMLTemplate;
