import { ADF, EMV, MAI, PIX } from '../domain/constants.js';
import { PixDecodeError } from '../domain/errors.js';
import type { DecodedPixPayload, PixKey, TlvField } from '../domain/types.js';
import { crc16 } from '../encoder/crc16.js';
import { detectPixKey } from '../validation/key-detector.js';

/** Campos que, no Pix, são templates com sub-campos. */
const TEMPLATE_IDS: ReadonlySet<string> = new Set([
  EMV.MERCHANT_ACCOUNT_INFORMATION,
  EMV.ADDITIONAL_DATA_FIELD_TEMPLATE,
]);

/** Faz o parse de uma string TLV plana em uma lista de campos. */
export function parseTlv(input: string, nested = false): TlvField[] {
  const fields: TlvField[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    const id = input.slice(cursor, cursor + 2);
    const lengthStr = input.slice(cursor + 2, cursor + 4);
    const length = Number(lengthStr);

    if (id.length !== 2 || !/^\d{2}$/.test(lengthStr)) {
      throw new PixDecodeError('INVALID_PAYLOAD', `Cabeçalho TLV inválido na posição ${cursor}`);
    }

    const start = cursor + 4;
    const end = start + length;
    if (end > input.length) {
      throw new PixDecodeError(
        'INVALID_PAYLOAD',
        `Campo ${id} declara ${length} caracteres mas o payload termina antes`,
      );
    }

    const rawValue = input.slice(start, end);
    const value = !nested && TEMPLATE_IDS.has(id) ? parseTlv(rawValue, true) : rawValue;
    fields.push({ id, value });
    cursor = end;
  }

  return fields;
}

function findField(fields: readonly TlvField[], id: string): TlvField | undefined {
  return fields.find((f) => f.id === id);
}

function stringValue(fields: readonly TlvField[], id: string): string | undefined {
  const field = findField(fields, id);
  return field && typeof field.value === 'string' ? field.value : undefined;
}

function templateValue(fields: readonly TlvField[], id: string): readonly TlvField[] {
  const field = findField(fields, id);
  return field && typeof field.value !== 'string' ? field.value : [];
}

function require(value: string | undefined, label: string): string {
  if (value === undefined || value === '') {
    throw new PixDecodeError('INVALID_PAYLOAD', `Campo obrigatório ausente: ${label}`);
  }
  return value;
}

/** Verifica se o CRC16 informado no payload confere com o calculado. */
export function verifyCrc(payload: string): boolean {
  const crcHeader = `${EMV.CRC16}04`;
  const idx = payload.lastIndexOf(crcHeader);
  if (idx === -1 || idx + 8 !== payload.length) return false;

  const body = payload.slice(0, idx + 4);
  const declared = payload.slice(idx + 4).toUpperCase();
  return crc16(body) === declared;
}

function toPixKey(raw: string): PixKey {
  const key = detectPixKey(raw);
  if (key === null) {
    throw new PixDecodeError('INVALID_PAYLOAD', `Chave Pix não reconhecida: ${raw}`);
  }
  return key;
}

/**
 * Decodifica um payload Pix "copia e cola" em um objeto tipado.
 * Não lança erro por CRC inválido — apenas sinaliza em `crcValid`,
 * para permitir inspeção de payloads corrompidos.
 */
export function parsePixPayload(raw: string): DecodedPixPayload {
  const payload = raw.trim();
  if (payload === '') {
    throw new PixDecodeError('INVALID_PAYLOAD', 'Payload vazio');
  }

  const fields = parseTlv(payload);

  const mai = templateValue(fields, EMV.MERCHANT_ACCOUNT_INFORMATION);
  const gui = stringValue(mai, MAI.GUI);
  if (gui?.toLowerCase() !== PIX.GUI) {
    throw new PixDecodeError('INVALID_PAYLOAD', 'GUI do Pix (br.gov.bcb.pix) não encontrado');
  }

  const adf = templateValue(fields, EMV.ADDITIONAL_DATA_FIELD_TEMPLATE);
  const amountStr = stringValue(fields, EMV.TRANSACTION_AMOUNT);
  const description = stringValue(mai, MAI.DESCRIPTION);
  const poi = stringValue(fields, EMV.POINT_OF_INITIATION_METHOD);

  const decoded: DecodedPixPayload = {
    key: toPixKey(require(stringValue(mai, MAI.KEY), 'chave Pix')),
    merchantName: require(stringValue(fields, EMV.MERCHANT_NAME), 'nome do recebedor'),
    merchantCity: require(stringValue(fields, EMV.MERCHANT_CITY), 'cidade'),
    txid: stringValue(adf, ADF.TXID) ?? PIX.DEFAULT_TXID,
    pointOfInitiation: poi === PIX.POINT_OF_INITIATION_DYNAMIC ? 'dynamic' : 'static',
    raw: payload,
    crcValid: verifyCrc(payload),
    ...(amountStr !== undefined && { amount: Number(amountStr) }),
    ...(description !== undefined && { description }),
  };

  return decoded;
}
