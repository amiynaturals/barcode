/**
 * Format customer name from first and last name
 * If last name is missing or just "-", show only first name
 * Otherwise show full name
 */
export function formatCustomerName(firstName, lastName) {
  const first = (firstName || '').trim();
  const last = (lastName || '').trim();
  
  // If last name is missing or just "-", return only first name
  if (!last || last === '-' || last === '') {
    return first || 'Customer';
  }
  
  // Return full name
  return `${first} ${last}`.trim() || 'Customer';
}
