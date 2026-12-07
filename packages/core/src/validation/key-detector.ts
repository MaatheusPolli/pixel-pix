import type { PixKey } from '../domain/types.js';
import { onlyDigits } from '../encoder/normalize.js';

// ASCII imprimível (0x21–0x7E) exceto "@": evita e-mails com acentos/Unicode,
// que quebrariam o payload — o comprimento TLV é contado em caracteres, mas o
// CRC é calculado sobre os bytes UTF-8, e os dois só coincidem em ASCII puro.
const EMAIL_RE = /^[!-?A-~]+@[!-?A-~]+\.[!-?A-~]+$/;
const EVP_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Telefone no formato E.164 brasileiro: +55 + DDD (2) + número (8 ou 9). */
const PHONE_E164_RE = /^\+55\d{10,11}$/;

function isRepeatedSequence(digits: string): boolean {
  return /^(\d)\1+$/.test(digits);
}

/** Valida dígitos verificadores de CPF (módulo 11). */
export function isValidCpf(input: string): boolean {
  const cpf = onlyDigits(input);
  if (cpf.length !== 11 || isRepeatedSequence(cpf)) return false;

  const calc = (len: number): number => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

/** Valida dígitos verificadores de CNPJ (módulo 11 com pesos cíclicos). */
export function isValidCnpj(input: string): boolean {
  const cnpj = onlyDigits(input);
  if (cnpj.length !== 14 || isRepeatedSequence(cnpj)) return false;

  const calc = (len: number): number => {
    let weight = len - 7;
    let sum = 0;
    for (let i = 0; i < len; i++) {
      sum += Number(cnpj[i]) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  return calc(12) === Number(cnpj[12]) && calc(13) === Number(cnpj[13]);
}

/**
 * Detecta o tipo de uma chave Pix informada como texto livre e a normaliza
 * para o formato exigido no payload. Retorna `null` se não reconhecer.
 *
 * Ordem de detecção: EVP → e-mail → telefone → CNPJ → CPF.
 */
export function detectPixKey(raw: string): PixKey | null {
  const value = raw.trim();
  if (value === '') return null;

  if (EVP_RE.test(value)) return { kind: 'evp', value: value.toLowerCase() };
  if (EMAIL_RE.test(value)) return { kind: 'email', value: value.toLowerCase() };

  if (value.startsWith('+')) {
    const phone = `+${onlyDigits(value)}`;
    return PHONE_E164_RE.test(phone) ? { kind: 'phone', value: phone } : null;
  }

  const digits = onlyDigits(value);
  if (digits.length === 14 && isValidCnpj(digits)) return { kind: 'cnpj', value: digits };
  if (digits.length === 11 && isValidCpf(digits)) return { kind: 'cpf', value: digits };

  // Telefone sem "+": aceita DDD+número (10/11 dígitos) ou já com 55.
  if (digits.length === 10 || digits.length === 11) {
    return { kind: 'phone', value: `+55${digits}` };
  }
  if (digits.length === 12 || digits.length === 13) {
    const phone = `+${digits}`;
    return PHONE_E164_RE.test(phone) ? { kind: 'phone', value: phone } : null;
  }

  return null;
}

/** Garante que um `PixKey` já classificado tem valor válido para o seu tipo. */
export function isValidPixKey(key: PixKey): boolean {
  switch (key.kind) {
    case 'cpf':
      return isValidCpf(key.value);
    case 'cnpj':
      return isValidCnpj(key.value);
    case 'email':
      return EMAIL_RE.test(key.value);
    case 'phone':
      return PHONE_E164_RE.test(key.value);
    case 'evp':
      return EVP_RE.test(key.value);
  }
}
