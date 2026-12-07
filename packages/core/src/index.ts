// Domínio
export type {
  PixKey,
  PixKeyKind,
  PixPayloadInput,
  DecodedPixPayload,
  TlvField,
} from './domain/types.js';
export { EMV, MAI, ADF, PIX, LIMITS } from './domain/constants.js';
export { PixValidationError, PixDecodeError } from './domain/errors.js';
export type { PixIssue, PixErrorCode } from './domain/errors.js';

// Validação
export {
  validatePixInput,
  safeValidatePixInput,
  pixPayloadInputSchema,
} from './validation/schemas.js';
export type { ValidatedPixInput } from './validation/schemas.js';
export { detectPixKey, isValidPixKey, isValidCpf, isValidCnpj } from './validation/key-detector.js';

// Encoder
export { buildPixPayload, buildTlvTree, appendCrc } from './encoder/build-payload.js';
export type { BuildOptions } from './encoder/build-payload.js';
export { crc16 } from './encoder/crc16.js';
export { serializeTlv, serializeTlvList, tlv, template } from './encoder/tlv.js';
export { normalizeText, stripDiacritics, formatAmount } from './encoder/normalize.js';

// Decoder
export { parsePixPayload, parseTlv, verifyCrc } from './decoder/parse-payload.js';
