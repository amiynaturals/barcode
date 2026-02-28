'use client';

import { forwardRef, useEffect, useState } from 'react';
import { generateBarcodeImage } from '@/lib/barcode';

const ManifestTemplate = forwardRef(
  ({ data, showBorder = false }, ref) => {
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
      <div
        ref={ref}
        data-loading={loading}
        data-barcodes-loaded={Object.keys(barcodeImages).length === data.barcodes.length}
        style={{
          width: '210mm',
          height: '297mm',
          padding: '20mm',
          margin: '0',
          backgroundColor: '#fafafa',
          fontFamily: 'Helvetica, Arial, sans-serif',
          position: 'relative',
        }}
      >
        {/* Border Background - A4 Border PNG */}
        {showBorder && (
          <div
            style={{
              position: 'absolute',
              top: '0',
              left: '0',
              width: '100%',
              height: '100%',
              backgroundImage: 'url(/manifest-border.png)',
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />
        )}

        {/* Content Container */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header Section */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <h1
              style={{
                fontSize: '36px',
                fontWeight: 'bold',
                color: '#323232',
                margin: '0 0 8px 0',
                letterSpacing: '-0.5px',
              }}
            >
              Thank You
            </h1>
            <h2
              style={{
                fontSize: '26px',
                fontWeight: 'normal',
                color: '#1e1e1e',
                margin: '0 0 8px 0',
              }}
            >
              {data.buyerName}
            </h2>
            <p
              style={{
                fontSize: '18px',
                color: '#666',
                margin: '0',
              }}
            >
              for your purchase
            </p>
          </div>

          {/* Decorative Line */}
          <div
            style={{
              height: '1px',
              backgroundColor: '#d0d0d0',
              margin: '16px 0 20px 0',
            }}
          />

          {/* Order Details Box */}
          <div
            style={{
              backgroundColor: '#fff',
              border: '1px solid #e0e0e0',
              borderRadius: '4px',
              padding: '16px',
              marginBottom: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '12px',
              }}
            >
              <div>
                <p style={{ fontSize: '10px', color: '#666', margin: '0' }}>
                  Order #{data.orderNumber}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '10px', color: '#666', margin: '0' }}>
                  Order Value: {formattedValue}
                </p>
              </div>
            </div>
            <div>
              <p style={{ fontSize: '10px', color: '#666', margin: '0' }}>
                AWB: {data.awbNumber}
              </p>
            </div>
          </div>

          {/* Signature */}
          <div
            style={{
              textAlign: 'center',
              marginBottom: '20px',
              fontStyle: 'italic',
              color: '#888',
              fontSize: '14px',
            }}
          >
            with love from amiy naturals
          </div>

          {/* Divider */}
          <div
            style={{
              height: '1px',
              backgroundColor: '#d0d0d0',
              margin: '16px 0 20px 0',
            }}
          />

          {/* Barcodes Section */}
          <div style={{ flex: 1 }}>
            <h3
              style={{
                fontSize: '14px',
                fontWeight: 'bold',
                color: '#323232',
                marginBottom: '12px',
                margin: '0 0 12px 0',
              }}
            >
              Product Barcodes
            </h3>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {!loading ? (
                data.barcodes.map((barcode) => (
                  <div
                    key={barcode}
                    style={{
                      backgroundColor: '#fff',
                      border: '1px solid #e8e8e8',
                      borderRadius: '4px',
                      padding: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    {barcodeImages[barcode] ? (
                      <div
                        style={{
                          backgroundColor: '#f5f5f5',
                          padding: '8px',
                          borderRadius: '2px',
                          minWidth: '100px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={barcodeImages[barcode]}
                          alt={barcode}
                          style={{
                            maxWidth: '100%',
                            height: 'auto',
                            maxHeight: '40px',
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        style={{
                          backgroundColor: '#f5f5f5',
                          padding: '8px',
                          borderRadius: '2px',
                          minWidth: '100px',
                          minHeight: '40px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '12px',
                          color: '#999',
                        }}
                      >
                        Loading...
                      </div>
                    )}
                    <div>
                      <p
                        style={{
                          fontSize: '12px',
                          color: '#333',
                          margin: '0',
                          fontWeight: 'bold',
                        }}
                      >
                        {barcode}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ color: '#999', fontSize: '12px' }}>
                  Loading barcodes...
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              textAlign: 'center',
              marginTop: '20px',
              fontSize: '10px',
              color: '#999',
              borderTop: '1px solid #e0e0e0',
              paddingTop: '12px',
            }}
          >
            forandbyindusind@gmail.com
          </div>
        </div>
      </div>
    );
  }
);

ManifestTemplate.displayName = 'ManifestTemplate';

export default ManifestTemplate;
