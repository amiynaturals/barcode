export const PRODUCTS = [
  {
    id: 'acne-sos',
    name: 'Acne SOS',
    sku: 's-as-reg',
    displayName: 'Acne SOS',
  },
  {
    id: 'acne-sos-mini',
    name: 'Acne SOS Mini',
    sku: 's-as-mini',
    displayName: 'Acne SOS Mini',
  },
  {
    id: 'gut-reset',
    name: 'Gut Reset',
    sku: 's-gr-reg',
    displayName: 'Gut Reset',
  },
  {
    id: 'gut-reset-mini',
    name: 'Gut Reset Mini',
    sku: 's-gr-mini',
    displayName: 'Gut Reset Mini',
  },
  {
    id: 'period-pecifier',
    name: 'Period Pecifier',
    sku: 's-pp-reg',
    displayName: 'Period Pecifier',
  },
  {
    id: 'period-pecifier-mini',
    name: 'Period Pecifier Mini',
    sku: 's-pp-mini',
    displayName: 'Period Pecifier Mini',
  },
  {
    id: 'tranquil-tonic',
    name: 'Tranquil Tonic',
    sku: 's-tt-reg',
    displayName: 'Tranquil Tonic',
  },
  {
    id: 'tranquil-tonic-mini',
    name: 'Tranquil Tonic Mini',
    sku: 's-tt-mini',
    displayName: 'Tranquil Tonic Mini',
  },
  {
    id: 'muscle-mercy',
    name: 'Muscle Mercy',
    sku: 's-mm-reg',
    displayName: 'Muscle Mercy',
  },
  {
    id: 'muscle-mercy-mini',
    name: 'Muscle Mercy Mini',
    sku: 's-mm-mini',
    displayName: 'Muscle Mercy Mini',
  },
];

export function getProductBySku(sku) {
  return PRODUCTS.find((p) => p.sku === sku);
}

export function getProductById(id) {
  return PRODUCTS.find((p) => p.id === id);
}

// Convert decimal to hexadecimal with padding
export function decimalToHex(num, padding = 4) {
  return num.toString(16).toUpperCase().padStart(padding, '0');
}

// Convert hexadecimal to decimal
export function hexToDecimal(hex) {
  return parseInt(hex, 16);
}

// Generate barcode from SKU and sequence number
export function generateBarcode(sku, sequence) {
  const hexSequence = decimalToHex(sequence);
  return `${sku}-${hexSequence}`;
}

// Parse barcode to get SKU and sequence
export function parseBarcode(barcode) {
  const parts = barcode.split('-');
  if (parts.length < 3) return null;
  
  const hexSequence = parts[parts.length - 1];
  const sku = parts.slice(0, -1).join('-');
  
  const sequence = hexToDecimal(hexSequence);
  if (isNaN(sequence)) return null;
  
  return { sku, sequence };
}
