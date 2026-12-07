/**
 * Identificadores (IDs) dos campos do padrão EMV® QRCPS-MPM
 * conforme o Manual de Padrões para Iniciação do Pix (Bacen).
 */
export const EMV = {
  PAYLOAD_FORMAT_INDICATOR: '00',
  POINT_OF_INITIATION_METHOD: '01',
  MERCHANT_ACCOUNT_INFORMATION: '26',
  MERCHANT_CATEGORY_CODE: '52',
  TRANSACTION_CURRENCY: '53',
  TRANSACTION_AMOUNT: '54',
  COUNTRY_CODE: '58',
  MERCHANT_NAME: '59',
  MERCHANT_CITY: '60',
  ADDITIONAL_DATA_FIELD_TEMPLATE: '62',
  CRC16: '63',
} as const;

/** Sub-campos do template 26 (Merchant Account Information). */
export const MAI = {
  GUI: '00',
  KEY: '01',
  DESCRIPTION: '02',
} as const;

/** Sub-campos do template 62 (Additional Data Field). */
export const ADF = {
  TXID: '05',
} as const;

/** Valores fixos definidos pelo Bacen para o Pix. */
export const PIX = {
  GUI: 'br.gov.bcb.pix',
  PAYLOAD_FORMAT: '01',
  POINT_OF_INITIATION_STATIC: '11',
  POINT_OF_INITIATION_DYNAMIC: '12',
  MERCHANT_CATEGORY_CODE: '0000',
  CURRENCY_BRL: '986',
  COUNTRY_BR: 'BR',
  DEFAULT_TXID: '***',
} as const;

/** Limites de tamanho de cada campo, em caracteres. */
export const LIMITS = {
  MERCHANT_NAME: 25,
  MERCHANT_CITY: 15,
  TXID: 25,
  /** Limite prático do template 26 (99) menos GUI (4+14) e chave. */
  DESCRIPTION: 72,
  KEY: 77,
  AMOUNT_MAX: 999_999_999.99,
} as const;
