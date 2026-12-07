/**
 * Normalização de texto para o charset aceito pelo Pix:
 * remove acentos, colapsa espaços e restringe a caracteres ASCII imprimíveis.
 */

const COMBINING_MARKS = new RegExp('[\\u0300-\\u036f]', 'g');
const NON_PRINTABLE_ASCII = new RegExp('[^\\x20-\\x7e]', 'g');

/** Remove diacríticos (á → a, ç → c) via decomposição Unicode. */
export function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(COMBINING_MARKS, '');
}

/**
 * Normaliza um campo textual livre (nome, cidade, descrição):
 * sem acentos, apenas ASCII imprimível, espaços colapsados, sem espaços nas bordas.
 */
export function normalizeText(input: string): string {
  return stripDiacritics(input).replace(NON_PRINTABLE_ASCII, '').replace(/\s+/g, ' ').trim();
}

/** Normaliza e trunca ao limite informado. */
export function normalizeAndTruncate(input: string, maxLength: number): string {
  return normalizeText(input).slice(0, maxLength).trim();
}

/** Mantém apenas dígitos. */
export function onlyDigits(input: string): string {
  return input.replace(/\D/g, '');
}

/** Formata valor monetário com ponto decimal e duas casas, sem separador de milhar. */
export function formatAmount(amount: number): string {
  return amount.toFixed(2);
}
