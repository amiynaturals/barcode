'use client';

import { useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import ManifestHTMLTemplate from '@/components/ManifestHTMLTemplate';

export default function ManifestPreviewPage() {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(null);
  const manifestRef = useRef(null);

  const sampleManifest = {
    orderNumber: '4023',
    awbNumber: 'BIG12345678',
    buyerName: 'Rajesh',
    orderValue: '2499.99',
    barcodes: [
      's-as-reg-0001',
      's-as-mini-0002',
      's-gr-reg-0003',
      's-gr-mini-0004',
    ],
  };

  const handleDownloadTemplate = async () => {
    try {
      setError(null);
      setDownloading(true);
      console.log('📥 Downloading manifest PDF...');

      if (!manifestRef.current) {
        throw new Error('Manifest element not found');
      }

      // Wait for images to load
      const images = manifestRef.current.querySelectorAll('img');
      await Promise.all(
        Array.from(images).map(
          (img) =>
            new Promise((resolve) => {
              if (img.complete) {
                resolve();
              } else {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              }
            })
        )
      );

      // Wait for rendering
      await new Promise((resolve) => setTimeout(resolve, 500));

      console.log('Converting to canvas...');
      const canvas = await html2canvas(manifestRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        allowTaint: true,
        backgroundColor: '#fafafa',
      });

      console.log('Creating PDF...');
      const imgData = canvas.toDataURL('image/png');
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      doc.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

      doc.save('manifest-template.pdf');
      console.log('✅ PDF downloaded successfully');
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error('❌ Error downloading:', err);
      setError(errorMsg);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Back Link */}
        <div className="mb-6">
          <a href="/" className="text-blue-600 hover:text-blue-800 text-lg">← Back to Home</a>
        </div>

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800">Manifest Customization</h1>
          <button
            onClick={handleDownloadTemplate}
            disabled={downloading}
            className={`${
              downloading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-green-500 hover:bg-green-600'
            } text-white font-bold py-3 px-6 rounded-lg transition`}
          >
            {downloading ? '⏳ Downloading...' : '📥 Download Template'}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600 font-semibold mb-2">❌ Download Error</p>
            <p className="text-sm text-red-700 font-mono bg-white p-2 rounded">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Instructions */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">How to Customize Your Manifest</h2>
              <div className="space-y-4 text-gray-700">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 text-2xl">1️⃣</div>
                  <div>
                    <p className="font-semibold">Edit the CSS file</p>
                    <p className="text-sm">Open <code className="bg-gray-100 px-2 py-1 rounded">public/manifest-styles.css</code></p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 text-2xl">2️⃣</div>
                  <div>
                    <p className="font-semibold">Modify colors, fonts, spacing, etc.</p>
                    <p className="text-sm">All CSS variables are at the top of the file with clear comments</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 text-2xl">3️⃣</div>
                  <div>
                    <p className="font-semibold">Save the CSS file</p>
                    <p className="text-sm">The changes will be used when you download</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 text-2xl">4️⃣</div>
                  <div>
                    <p className="font-semibold">Click "📥 Download Template"</p>
                    <p className="text-sm">Your customized PDF will be downloaded</p>
                  </div>
                </div>
              </div>
            </div>

            {/* CSS Variables Quick Reference */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4 text-blue-900">🎨 Customizable CSS Variables</h3>
              <div className="bg-white p-4 rounded font-mono text-sm space-y-2 text-gray-800">
                <div><span className="text-blue-600">--primary-color:</span> #323232 <span className="text-gray-500">/* Main text color */</span></div>
                <div><span className="text-blue-600">--title-size:</span> 36px <span className="text-gray-500">/* Title font size */</span></div>
                <div><span className="text-blue-600">--subtitle-size:</span> 26px <span className="text-gray-500">/* Customer name size */</span></div>
                <div><span className="text-blue-600">--border-color:</span> #d0d0d0 <span className="text-gray-500">/* Border color */</span></div>
                <div><span className="text-blue-600">--bg-color:</span> #fafafa <span className="text-gray-500">/* Background color */</span></div>
                <div><span className="text-blue-600">--font-family:</span> 'Helvetica', 'Arial', sans-serif <span className="text-gray-500">/* Font */</span></div>
                <div><span className="text-blue-600">--section-gap:</span> 12px <span className="text-gray-500">/* Spacing */</span></div>
              </div>
              <p className="text-sm text-blue-800 mt-4">
                See <code className="bg-white px-2 py-1 rounded">MANIFEST_CSS_GUIDE.md</code> for complete customization options
              </p>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Add Border */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <h3 className="font-bold text-yellow-900 mb-3">🖼️ Add A4 Border</h3>
              <div className="text-sm text-yellow-800 space-y-3">
                <div>
                  <p className="font-semibold mb-1">Save your border image:</p>
                  <code className="bg-white px-2 py-1 rounded text-xs block">public/manifest-border.png</code>
                </div>
                <p className="text-xs">The border will appear automatically in your manifest</p>
              </div>
            </div>

            {/* Sample Customizations */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="font-bold text-green-900 mb-3">💡 Quick Customizations</h3>
              <div className="space-y-3 text-xs text-green-800">
                <div>
                  <p className="font-semibold">Blue title:</p>
                  <code className="bg-white px-1 py-0.5 rounded block text-xs">--primary-color: #0066cc</code>
                </div>
                <div>
                  <p className="font-semibold">Larger title:</p>
                  <code className="bg-white px-1 py-0.5 rounded block text-xs">--title-size: 48px</code>
                </div>
                <div>
                  <p className="font-semibold">White background:</p>
                  <code className="bg-white px-1 py-0.5 rounded block text-xs">--bg-color: #ffffff</code>
                </div>
              </div>
            </div>

            {/* About */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <h3 className="font-bold text-gray-900 mb-3">📋 Template Info</h3>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>✓ HTML + CSS based</li>
                <li>✓ Easy to customize</li>
                <li>✓ A4 sized pages</li>
                <li>✓ Includes barcodes</li>
                <li>✓ Professional layout</li>
              </ul>
            </div>

            {/* Files */}
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
              <h3 className="font-bold text-purple-900 mb-3">📁 Files to Edit</h3>
              <div className="space-y-2 text-xs text-purple-800">
                <div>
                  <p className="font-semibold">CSS Styles:</p>
                  <code className="bg-white px-1 rounded block">public/manifest-styles.css</code>
                </div>
                <div>
                  <p className="font-semibold">Border Image:</p>
                  <code className="bg-white px-1 rounded block">public/manifest-border.png</code>
                </div>
                <div>
                  <p className="font-semibold">Guide:</p>
                  <code className="bg-white px-1 rounded block">MANIFEST_CSS_GUIDE.md</code>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sample Manifest - Hidden, only for downloading */}
        <div
          style={{
            position: 'absolute',
            left: '-9999px',
            top: '-9999px',
            pointerEvents: 'none',
          }}
        >
          <ManifestHTMLTemplate ref={manifestRef} data={sampleManifest} />
        </div>
      </div>
    </div>
  );
}
