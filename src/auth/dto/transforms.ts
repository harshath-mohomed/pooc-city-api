type Raw = { value: unknown };

export const trim = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.trim() : value;
export const lowerTrim = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
export const stripSpaces = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.replace(/[\s-]/g, '') : value;
export const toBool = ({ value }: Raw): unknown =>
  value === 'true' ? true : value === 'false' ? false : value;

/** Accepts 325 or "325.00" and gives a trimmed string, so the pattern check can handle both. */
export const moneyString = ({ value }: Raw): unknown =>
  typeof value === 'number'
    ? value.toString()
    : typeof value === 'string'
      ? value.trim()
      : value;
