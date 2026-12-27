import { normalizeSearchText } from './normalize-search-text';

describe('normalizeSearchText', () => {
  it.each([
    ['Açaí', 'acai'],
    ['PÃO de Queijo', 'pao de queijo'],
    ['cafe\u0301', 'cafe'],
    ['50%_\\', '50%_\\'],
  ])('turns %j into %j', (text, expected) => {
    expect(normalizeSearchText(text)).toBe(expected);
  });
});
