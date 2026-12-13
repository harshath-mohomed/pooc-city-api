export type ImageType = 'jpg' | 'png';

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG = [0xff, 0xd8, 0xff];

const startsWith = (data: Buffer, signature: number[]) =>
  data.length >= signature.length && signature.every((b, i) => data[i] === b);

/** Looks at the first bytes of the file. The file name and the browser's type are not trusted. */
export function detectImageType(data: Buffer): ImageType | null {
  if (startsWith(data, PNG)) return 'png';
  if (startsWith(data, JPG)) return 'jpg';
  return null;
}
