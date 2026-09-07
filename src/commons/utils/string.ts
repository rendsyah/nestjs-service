type TypeTransform = 'char' | 'numeric' | 'encode' | 'decode';

type TargetFormat = '08' | '62';

/**
 * Capitalize first letter of each word
 */
export const capitalizeWords = (input: string): string => {
  if (!input) return '';

  return input
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/**
 * Convert string to URL-friendly slug
 */
export const slugify = (input: string): string => {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Validate and transform string based on type
 */
export const transformString = <T = string>(input: string, type: TypeTransform): T => {
  if (!input) return '' as T;

  switch (type) {
    case 'char':
      return input.replace(/[^a-z\d\s]+/gi, '') as T;
    case 'numeric':
      return input.replace(/[^0-9]/g, '') as T;
    case 'encode':
      return Buffer.from(input).toString('base64') as T;
    case 'decode':
      return Buffer.from(input, 'base64').toString('utf-8') as T;
    default:
      return '' as T;
  }
};

/**
 * Replace placeholders in message template
 */
export const replaceMessageVariables = (template: string, variables: string[]): string => {
  if (!template) return '';

  return variables.reduce(
    (result, variable, index) => result.replace(`{{${index + 1}}}`, variable),
    template,
  );
};

/**
 * Normalize phone number prefix
 */
export const normalizePhone = (phone: string, targetFormat: TargetFormat): string => {
  if (!phone) return '';

  const prefix = phone.substring(0, 2);
  const rest = phone.slice(2);

  if (targetFormat === '08') {
    return prefix === '08' ? phone : '0' + rest;
  }

  return prefix === '62' ? phone : '628' + rest;
};

/**
 * Safe JSON parse with fallback
 */
export const safeJsonParse = <T>(input: string, fallback: T): T => {
  try {
    return typeof input === 'string' && input.trim() !== '' ? (JSON.parse(input) as T) : fallback;
  } catch {
    return fallback;
  }
};
