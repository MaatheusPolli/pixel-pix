/** Tipos de chave Pix aceitos pelo Bacen. */
export type PixKeyKind = 'cpf' | 'cnpj' | 'email' | 'phone' | 'evp';

/** Chave Pix já classificada por tipo. */
export type PixKey =
  | { readonly kind: 'cpf'; readonly value: string }
  | { readonly kind: 'cnpj'; readonly value: string }
  | { readonly kind: 'email'; readonly value: string }
  | { readonly kind: 'phone'; readonly value: string }
  | { readonly kind: 'evp'; readonly value: string };

/** Entrada para geração de um payload Pix estático. */
export interface PixPayloadInput {
  /** Chave Pix. Aceita string bruta (tipo detectado) ou objeto já classificado. */
  readonly key: string | PixKey;
  /** Nome do recebedor (≤ 25 caracteres após normalização). */
  readonly merchantName: string;
  /** Cidade do recebedor (≤ 15 caracteres após normalização). */
  readonly merchantCity: string;
  /** Valor da transação. Omitido = pagador informa. */
  readonly amount?: number;
  /** Identificador da transação (≤ 25, [A-Za-z0-9]). Padrão: `***`. */
  readonly txid?: string;
  /** Descrição livre exibida ao pagador. */
  readonly description?: string;
}

/** Nó de uma árvore TLV (Tag-Length-Value). */
export interface TlvField {
  readonly id: string;
  readonly value: string | readonly TlvField[];
}

/** Resultado da decodificação de um payload. */
export interface DecodedPixPayload {
  readonly key: PixKey;
  readonly merchantName: string;
  readonly merchantCity: string;
  readonly amount?: number;
  readonly txid: string;
  readonly description?: string;
  readonly pointOfInitiation: 'static' | 'dynamic';
  /** Payload original recebido. */
  readonly raw: string;
  /** Indica se o CRC16 presente no payload confere com o calculado. */
  readonly crcValid: boolean;
}
