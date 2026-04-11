'use client';

import { useEffect, useRef, useState } from 'react';
import Quagga from 'quagga';

export default function BarcodeScanner({ onScan, onError, onClose }) {
  const [manualInput, setManualInput] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  
  const isInitializedRef = useRef(false);
  const isInitializingRef = useRef(false);
  const scannerId = 'barcode-scanner-container';
  const detectedCodesRef = useRef(new Set());
  const lastDetectionRef = useRef(0);

  // Initialize scanner on mount
  useEffect(() => {
    startScanner();

    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    // Prevent multiple simultaneous initialization attempts
    if (isInitializingRef.current || isInitializedRef.current) {
      return;
    }

    isInitializingRef.current = true;

    try {
      setCameraError(null);
      detectedCodesRef.current.clear();

      // Request camera permissions explicitly
      try {
        await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
      } catch (permError) {
        throw new Error('Camera permission denied. Please enable camera access in your browser settings.');
      }

      // Wait for DOM element to be available
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Check if element exists
      const scannerElement = document.getElementById(scannerId);
      if (!scannerElement) {
        throw new Error('Scanner element not found in DOM');
      }

      // Initialize Quagga with optimized settings
      await new Promise((resolve, reject) => {
        try {
          Quagga.init(
            {
              inputStream: {
                type: 'LiveStream',
                target: scannerElement,
                constraints: {
                  facingMode: 'environment',
                  width: { min: 320, ideal: 640, max: 1280 },
                  height: { min: 240, ideal: 480, max: 960 },
                },
                area: {
                  top: '10%',
                  right: '10%',
                  left: '10%',
                  bottom: '10%',
                },
              },
              decoder: {
                readers: [
                  'code_128_reader',
                  'ean_reader',
                  'upc_reader',
                  'code_39_reader',
                ],
                debug: {
                  showCanvas: true,
                  showPatternLabel: false,
                  showFrequency: false,
                  showSkeleton: false,
                },
              },
              locate: true,
              numOfWorkers: 2,
              frequency: 30,
              multiple: false,
            },
            (err) => {
              if (err) {
                console.error('Quagga init error:', err);
                reject(err);
              } else {
                resolve();
              }
            }
          );
        } catch (error) {
          reject(error);
        }
      });

      // Set up detection handler before starting
      Quagga.onDetected((result) => {
        if (result?.codeResult?.code) {
          const code = result.codeResult.code;
          const now = Date.now();

          // Prevent duplicate detections within 800ms
          if (now - lastDetectionRef.current > 800 && !detectedCodesRef.current.has(code)) {
            detectedCodesRef.current.add(code);
            lastDetectionRef.current = now;

            playBeep();
            handleScan(code);
          }
        }
      });

      // Start Quagga
      Quagga.start();
      isInitializedRef.current = true;
      setCameraActive(true);
      isInitializingRef.current = false;
    } catch (error) {
      console.error('Error starting scanner:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to start camera';
      setCameraError(errorMessage);
      if (onError) {
        onError(errorMessage);
      }
      setShowManualInput(true);
      isInitializingRef.current = false;
    }
  };

  const stopScanner = async () => {
    try {
      if (isInitializedRef.current) {
        Quagga.stop();
        // Remove all listeners
        Quagga.offDetected();
        Quagga.offProcessed();
      }
    } catch (error) {
      console.error('Error stopping scanner:', error);
    }
    isInitializedRef.current = false;
    setCameraActive(false);
  };

  const playBeep = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioCtx();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gain.gain.setValueAtTime(0.3, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (error) {
      // Silently fail if audio context is not available
    }
  };

  const handleScan = (barcode) => {
    stopScanner();
    onScan(barcode);
  };

  const handleManualSubmit = () => {
    if (manualInput.trim()) {
      onScan(manualInput.trim());
      setManualInput('');
      setShowManualInput(false);
    }
  };

  // Handle barcode scanner input (keyboard wedge mode)
  useEffect(() => {
    let barcodeBuffer = '';
    let bufferTimeout;

    const handleKeyDown = (e) => {
      // Only capture if not typing in manual input
      if (showManualInput) return;

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        barcodeBuffer += e.key;
        
        clearTimeout(bufferTimeout);
        bufferTimeout = setTimeout(() => {
          if (barcodeBuffer.length > 5) {
            handleScan(barcodeBuffer.trim());
          }
          barcodeBuffer = '';
        }, 100);
      } else if (e.key === 'Enter' && barcodeBuffer.length > 0) {
        clearTimeout(bufferTimeout);
        handleScan(barcodeBuffer.trim());
        barcodeBuffer = '';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(bufferTimeout);
    };
  }, [showManualInput, onScan]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Scan Barcode</h2>
          <button
            onClick={() => {
              stopScanner();
              onClose();
            }}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ✕
          </button>
        </div>

        {!showManualInput ? (
          <>
            <div className="mb-4 bg-gray-900 rounded overflow-hidden w-full" style={{ minHeight: '480px' }}>
              <div
                id={scannerId}
                className="barcode-scanner-container w-full h-full"
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: '480px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#000',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              />
            </div>

            {cameraError && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                <p className="text-sm">
                  <strong>Camera Error:</strong> {cameraError}
                </p>
                <p className="text-xs mt-1">
                  Please ensure you've allowed camera access and try again, or use manual input.
                </p>
              </div>
            )}

            {cameraActive && (
              <div className="mb-2 text-center text-green-600 font-semibold">
                ✓ Camera is running - Point barcode at center
              </div>
            )}

            {!cameraActive && !cameraError && (
              <div className="mb-2 text-center text-gray-500">
                Initializing camera...
              </div>
            )}

            <button
              onClick={() => {
                stopScanner();
                setShowManualInput(true);
              }}
              className="w-full mt-2 bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600"
            >
              Enter Manually
            </button>
          </>
        ) : (
          <div>
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleManualSubmit();
                }
              }}
              placeholder="Enter barcode manually"
              className="w-full border border-gray-300 rounded px-4 py-2 mb-2"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleManualSubmit}
                className="flex-1 bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600"
              >
                Submit
              </button>
              <button
                onClick={() => {
                  setShowManualInput(false);
                  setManualInput('');
                  startScanner();
                }}
                className="flex-1 bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600"
              >
                Back to Camera
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
