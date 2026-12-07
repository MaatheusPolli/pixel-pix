/** Códigos de erro de validação, estáveis para consumo programático. */
export type PixErrorCode =
  | 'INVALID_KEY'
  | 'INVALID_MERCHANT_NAME'
  | 'INVALID_MERCHANT_CITY'
  | 'INVALID_AMOUNT'
  | 'INVALID_TXID'
  | 'INVALID_DESCRIPTION'
  | 'INVALID_PAYLOAD'
  | 'INVALID_CRC';

export interface PixIssue {
  readonly code: PixErrorCode;
  readonly field: string;
  readonly message: string;
}

/**
 * Erro lançado quando a entrada não atende às regras do Pix.
 * Agrupa todos os problemas encontrados em `issues`.
 */
export class PixValidationError extends Error {
  override readonly name = 'PixValidationError';

  constructor(readonly issues: readonly PixIssue[]) {
    super(issues.map((i) => `${i.field}: ${i.message}`).join('; '));
  }
}

/** Erro lançado ao decodificar um payload malformado. */
export class PixDecodeError extends Error {
  override readonly name = 'PixDecodeError';

  constructor(
    readonly code: Extract<PixErrorCode, 'INVALID_PAYLOAD' | 'INVALID_CRC'>,
    message: string,
  ) {
    super(message);
  }
}
