type Raw = { value: unknown };

export const trim = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.trim() : value;
export const lowerTrim = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
export const stripSpaces = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.replace(/[\s-]/g, '') : value;
