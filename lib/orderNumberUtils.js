/**
 * Order Number Normalization and Validation Utility
 */

/**
 * Normalize order number by extracting just the numeric part
 * Examples:
 * - "#4023" → "4023"
 * - "4056-rs" → "4056"
 * - "4056" → "4056"
 * - "ritvik-001" → not valid (outside Shopify)
 */
export function normalizeOrderNumber(input) {
  if (!input || typeof input !== 'string') {
    return {
      isValid: false,
      normalizedNumber: null,
      isOutsideShopify: false,
      reason: 'Order number is empty',
    };
  }

  const trimmed = input.trim();

  // Remove leading # if present
  let cleaned = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;

  // Try to extract numeric part from the beginning
  const numericMatch = cleaned.match(/^(\d+)/);

  if (!numericMatch) {
    // No numeric prefix found - this looks outside Shopify format
    return {
      isValid: false,
      normalizedNumber: null,
      isOutsideShopify: true,
      reason: `"${trimmed}" doesn't match expected order format (no numeric prefix found)`,
    };
  }

  const extractedNumber = numericMatch[1];

  // Check if the entire input was just the number (with optional # prefix)
  // or if it has known suffixes like "-rs", "-uk", etc.
  const knownSuffixes = /^(\d+)(-[a-z]{2,})?$/i;

  if (knownSuffixes.test(cleaned)) {
    // Valid format - return the extracted number
    return {
      isValid: true,
      normalizedNumber: extractedNumber,
      isOutsideShopify: false,
    };
  }

  // Has something that doesn't match expected patterns (could be like "4056-abc" or "4056xyz")
  // Since we have a numeric prefix, let's be lenient and use it
  // but mark as potentially outside Shopify if it looks suspicious
  const hasSuspiciousPattern = /[a-z]{3,}/i.test(cleaned);

  if (hasSuspiciousPattern) {
    return {
      isValid: false,
      normalizedNumber: extractedNumber,
      isOutsideShopify: true,
      reason: `"${trimmed}" looks like it might be outside Shopify format. Use only "${extractedNumber}" to search?`,
    };
  }

  return {
    isValid: true,
    normalizedNumber: extractedNumber,
    isOutsideShopify: false,
  };
}

/**
 * Check if an order number looks like it's definitely outside Shopify
 * (e.g., contains text patterns that wouldn't appear in Shopify order numbers)
 */
export function isLikelyOutsideShopify(input) {
  const validation = normalizeOrderNumber(input);
  return validation.isOutsideShopify;
}

/**
 * Get the normalized number from input, or null if invalid
 */
export function getNormalizedOrderNumber(input) {
  const validation = normalizeOrderNumber(input);
  return validation.normalizedNumber;
}
