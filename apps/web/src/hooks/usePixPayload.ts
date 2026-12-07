import type { PixIssue } from '@pixelpix/core';
import { buildPixPayload, safeValidatePixInput } from '@pixelpix/core';
import { useMemo } from 'react';

/** Estado bruto do formulário — tudo como string, como vem dos inputs. */
export interface PixFormState {
  readonly key: string;
  readonly merchantName: string;
  readonly merchantCity: string;
  readonly amount: string;
  readonly txid: string;
  readonly description: string;
}

export const EMPTY_FORM_STATE: PixFormState = {
  key: '',
  merchantName: '',
  merchantCity: '',
  amount: '',
  txid: '',
  description: '',
};

export interface UsePixPayloadResult {
  readonly payload: string | null;
  readonly issues: readonly PixIssue[];
}

function issueByField(issues: readonly PixIssue[], field: string): string | undefined {
  return issues.find((i) => i.field === field)?.message;
}

/**
 * Converte um valor digitado em formato brasileiro ("1.500,00", "99,90")
 * ou já em formato numérico ("99.90") para `number`. Retorna `undefined`
 * para campo vazio e `NaN` para texto que não representa um número —
 * nunca descarta silenciosamente uma entrada não vazia.
 */
function parseAmount(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;

  const lastComma = trimmed.lastIndexOf(',');
  const lastDot = trimmed.lastIndexOf('.');

  let normalized = trimmed;
  if (lastComma !== -1 && lastComma > lastDot) {
    // Vírgula é o separador decimal; pontos anteriores são de milhar.
    normalized = trimmed.replace(/\./g, '').replace(',', '.');
  } else if (lastDot !== -1 && lastComma !== -1) {
    // Ponto é o separador decimal; vírgulas anteriores são de milhar.
    normalized = trimmed.replace(/,/g, '');
  }

  return Number(normalized);
}

/**
 * Valida o estado do formulário e gera o payload Pix em tempo real.
 * Campos vazios não geram erro até que o usuário tenha preenchido algo
 * (evita "poluir" o formulário com erros antes da primeira digitação).
 */
export function usePixPayload(form: PixFormState): UsePixPayloadResult {
  return useMemo(() => {
    const amount = parseAmount(form.amount);

    if (amount !== undefined && Number.isNaN(amount)) {
      return {
        payload: null,
        issues: [
          {
            code: 'INVALID_AMOUNT',
            field: 'amount',
            message: 'Valor deve ser um número válido (ex.: 99,90 ou 1.500,00)',
          },
        ],
      };
    }

    const result = safeValidatePixInput({
      key: form.key.trim(),
      merchantName: form.merchantName,
      merchantCity: form.merchantCity,
      ...(amount !== undefined && { amount }),
      ...(form.txid.trim() !== '' && { txid: form.txid.trim() }),
      ...(form.description.trim() !== '' && { description: form.description }),
    });

    if (!result.success) {
      return { payload: null, issues: result.issues };
    }

    const payload = buildPixPayload({
      key: result.data.key,
      merchantName: result.data.merchantName,
      merchantCity: result.data.merchantCity,
      ...(result.data.amount !== undefined && { amount: result.data.amount }),
      ...(result.data.txid !== undefined && { txid: result.data.txid }),
      ...(result.data.description !== undefined && { description: result.data.description }),
    });

    return { payload, issues: [] };
  }, [form]);
}

export { issueByField };
