import { ADF, EMV, MAI, PIX } from '../domain/constants.js';
import type { PixPayloadInput, TlvField } from '../domain/types.js';
import type { ValidatedPixInput } from '../validation/schemas.js';
import { validatePixInput } from '../validation/schemas.js';
import { crc16 } from './crc16.js';
import { formatAmount } from './normalize.js';
import { serializeTlvList, template, tlv } from './tlv.js';

/** Opções de geração do payload. */
export interface BuildOptions {
  /**
   * Inclui o campo 01 (Point of Initiation Method = 11, estático).
   * O campo é opcional na especificação; o exemplo oficial do Bacen o omite.
   * @default false
   */
  readonly pointOfInitiation?: boolean;
}

/** Monta a árvore TLV a partir de uma entrada já validada. */
export function buildTlvTree(input: ValidatedPixInput, options: BuildOptions = {}): TlvField[] {
  const merchantAccountInfo: TlvField[] = [tlv(MAI.GUI, PIX.GUI), tlv(MAI.KEY, input.key.value)];
  if (input.description) {
    merchantAccountInfo.push(tlv(MAI.DESCRIPTION, input.description));
  }

  const fields: TlvField[] = [tlv(EMV.PAYLOAD_FORMAT_INDICATOR, PIX.PAYLOAD_FORMAT)];
  if (options.pointOfInitiation) {
    fields.push(tlv(EMV.POINT_OF_INITIATION_METHOD, PIX.POINT_OF_INITIATION_STATIC));
  }
  fields.push(
    template(EMV.MERCHANT_ACCOUNT_INFORMATION, merchantAccountInfo),
    tlv(EMV.MERCHANT_CATEGORY_CODE, PIX.MERCHANT_CATEGORY_CODE),
    tlv(EMV.TRANSACTION_CURRENCY, PIX.CURRENCY_BRL),
  );

  if (input.amount !== undefined) {
    fields.push(tlv(EMV.TRANSACTION_AMOUNT, formatAmount(input.amount)));
  }

  fields.push(
    tlv(EMV.COUNTRY_CODE, PIX.COUNTRY_BR),
    tlv(EMV.MERCHANT_NAME, input.merchantName),
    tlv(EMV.MERCHANT_CITY, input.merchantCity),
    template(EMV.ADDITIONAL_DATA_FIELD_TEMPLATE, [tlv(ADF.TXID, input.txid ?? PIX.DEFAULT_TXID)]),
  );

  return fields;
}

/**
 * Anexa o campo 63 (CRC16) ao corpo serializado.
 * O CRC é calculado sobre o payload incluindo o cabeçalho `6304`.
 */
export function appendCrc(body: string): string {
  const withHeader = `${body}${EMV.CRC16}04`;
  return `${withHeader}${crc16(withHeader)}`;
}

/**
 * Gera o payload Pix estático ("copia e cola") completo.
 * Valida e normaliza a entrada; lança `PixValidationError` em caso de erro.
 */
export function buildPixPayload(input: PixPayloadInput, options: BuildOptions = {}): string {
  const validated = validatePixInput(input);
  const body = serializeTlvList(buildTlvTree(validated, options));
  return appendCrc(body);
}
