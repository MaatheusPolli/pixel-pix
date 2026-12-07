import { formatAmount, normalizeText, stripDiacritics } from '../src/encoder/normalize.js';

describe('normalize', () => {
  it('remove acentos e cedilha', () => {
    expect(stripDiacritics('São José dos Campos – Ação')).toBe('Sao Jose dos Campos – Acao');
  });

  it('normalizeText remove não-ASCII, colapsa espaços e faz trim', () => {
    expect(normalizeText('  João   da  Silva 🚀 ')).toBe('Joao da Silva');
  });

  it('formatAmount usa ponto e duas casas', () => {
    expect(formatAmount(10)).toBe('10.00');
    expect(formatAmount(0.1)).toBe('0.10');
    expect(formatAmount(1234.5)).toBe('1234.50');
  });
});
