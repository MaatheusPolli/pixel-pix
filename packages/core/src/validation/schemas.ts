import { z } from 'zod';
import { LIMITS, PIX } from '../domain/constants.js';
import type { PixIssue, PixErrorCode } from '../domain/errors.js';
import { PixValidationError } from '../domain/errors.js';
import type { PixKey, PixPayloadInput } from '../domain/types.js';
import { normalizeText } from '../encoder/normalize.js';
import { detectPixKey, isValidPixKey } from './key-detector.js';

const TXID_RE = /^[A-Za-z0-9]{1,25}$/;

const pixKeyObjectSchema = z.object({
  kind: z.enum(['cpf', 'cnpj', 'email', 'phone', 'evp']),
  value: z.string().min(1),
});

/** Converte a chave (string ou objeto) em `PixKey` validada. */
const keySchema = z.union([z.string(), pixKeyObjectSchema]).transform((input, ctx): PixKey => {
  const key = typeof input === 'string' ? detectPixKey(input) : input;
  if (key === null || !isValidPixKey(key)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Chave Pix inválida ou tipo não reconhecido',
      params: { pixCode: 'INVALID_KEY' },
    });
    return z.NEVER;
  }
  if (key.value.length > LIMITS.KEY) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Chave Pix deve ter no máximo ${LIMITS.KEY} caracteres`,
      params: { pixCode: 'INVALID_KEY' },
    });
    return z.NEVER;
  }
  return key;
});

/**
 * Tamanho, em caracteres, do template 26 (Merchant Account Information)
 * já serializado — usado para garantir que a chave e a descrição juntas
 * cabem no limite de 99 caracteres imposto pelo formato TLV.
 */
function merchantAccountInfoLength(keyLength: number, descriptionLength: number): number {
  const guiField = 4 + PIX.GUI.length;
  const keyField = 4 + keyLength;
  const descriptionField = descriptionLength > 0 ? 4 + descriptionLength : 0;
  return guiField + keyField + descriptionField;
}

/** Texto livre normalizado (sem acentos/ASCII) com tamanho entre 1 e `max`. */
const boundedText = (max: number, label: string) =>
  z
    .string({ required_error: `${label} é obrigatório` })
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(1, { message: `${label} é obrigatório` })
        .max(max, { message: `${label} deve ter no máximo ${max} caracteres` }),
    );

/** Schema completo da entrada; produz um objeto já normalizado. */
export const pixPayloadInputSchema = z
  .object({
    key: keySchema,
    merchantName: boundedText(LIMITS.MERCHANT_NAME, 'Nome do recebedor'),
    merchantCity: boundedText(LIMITS.MERCHANT_CITY, 'Cidade'),
    amount: z
      .number({ invalid_type_error: 'Valor deve ser numérico' })
      .positive({ message: 'Valor deve ser maior que zero' })
      .max(LIMITS.AMOUNT_MAX, { message: 'Valor excede o máximo permitido' })
      .refine((v) => Number.isFinite(v) && Math.abs(v - Math.round(v * 100) / 100) < 1e-9, {
        message: 'Valor deve ter no máximo 2 casas decimais',
      })
      .optional(),
    txid: z
      .string()
      .trim()
      .regex(TXID_RE, { message: 'txid deve conter apenas letras e números (1–25)' })
      .optional(),
    description: z
      .string()
      .transform(normalizeText)
      .pipe(
        z.string().max(LIMITS.DESCRIPTION, {
          message: `Descrição deve ter no máximo ${LIMITS.DESCRIPTION} caracteres`,
        }),
      )
      .optional(),
  })
  .superRefine((data, ctx) => {
    // A chave sozinha nunca excede o template (LIMITS.KEY já garante isso);
    // só a combinação com uma descrição longa pode estourar os 99 caracteres.
    if (typeof data.key?.value !== 'string' || !data.description) return;

    const length = merchantAccountInfoLength(data.key.value.length, data.description.length);
    if (length > 99) {
      // Espaço restante no template (99) além de GUI, chave e o cabeçalho da descrição.
      const maxDescription = Math.max(0, 99 - 18 - (4 + data.key.value.length) - 4);
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['description'],
        message: `Chave e descrição juntas excedem o limite do campo (reduza a descrição para até ${maxDescription} caracteres com esta chave)`,
      });
    }
  });

/** Entrada validada e normalizada, pronta para o encoder. */
export type ValidatedPixInput = z.output<typeof pixPayloadInputSchema>;

const FIELD_TO_CODE: Record<string, PixErrorCode> = {
  key: 'INVALID_KEY',
  merchantName: 'INVALID_MERCHANT_NAME',
  merchantCity: 'INVALID_MERCHANT_CITY',
  amount: 'INVALID_AMOUNT',
  txid: 'INVALID_TXID',
  description: 'INVALID_DESCRIPTION',
};

function toPixIssues(error: z.ZodError): PixIssue[] {
  return error.issues.map((issue) => {
    const field = String(issue.path[0] ?? 'input');
    return {
      code: FIELD_TO_CODE[field] ?? 'INVALID_PAYLOAD',
      field,
      message: issue.message,
    };
  });
}

/**
 * Valida e normaliza a entrada. Lança `PixValidationError` com todas as
 * issues encontradas, nunca apenas a primeira.
 */
export function validatePixInput(input: PixPayloadInput): ValidatedPixInput {
  const result = pixPayloadInputSchema.safeParse(input);
  if (!result.success) {
    throw new PixValidationError(toPixIssues(result.error));
  }
  return result.data;
}

/** Versão sem exceção, para uso em formulários. */
export function safeValidatePixInput(
  input: PixPayloadInput,
): { success: true; data: ValidatedPixInput } | { success: false; issues: PixIssue[] } {
  const result = pixPayloadInputSchema.safeParse(input);
  return result.success
    ? { success: true, data: result.data }
    : { success: false, issues: toPixIssues(result.error) };
}
