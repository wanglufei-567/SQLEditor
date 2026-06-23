import '@testing-library/jest-dom/vitest';

if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => {
    const rects: DOMRect[] = [];

    return {
      length: rects.length,
      item: (index: number) => rects[index] ?? null,
      [Symbol.iterator]: () => rects[Symbol.iterator](),
    };
  };
}

if (!Range.prototype.getBoundingClientRect) {
  Range.prototype.getBoundingClientRect = () => ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    toJSON: () => ({}),
  });
}
