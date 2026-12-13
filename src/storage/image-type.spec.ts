import { detectImageType } from './image-type';

describe('detectImageType', () => {
  it('recognises a PNG', () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1,
    ]);
    expect(detectImageType(png)).toBe('png');
  });

  it('recognises a JPEG', () => {
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]))).toBe(
      'jpg',
    );
  });

  it.each([
    ['text', Buffer.from('hello world')],
    ['a script', Buffer.from('<?php echo 1; ?>')],
    ['an empty file', Buffer.alloc(0)],
    ['a GIF', Buffer.from('GIF89a')],
  ])('rejects %s', (_name, data) => {
    expect(detectImageType(data)).toBeNull();
  });
});
