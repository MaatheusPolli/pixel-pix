/**
 * CRC16-CCITT (FALSE): polinômio 0x1021, valor inicial 0xFFFF,
 * sem reflexão e sem XOR final — exatamente como exige o padrão EMV/Pix.
 */
const POLYNOMIAL = 0x1021;
const INITIAL = 0xffff;

/** Calcula o CRC16 e retorna 4 dígitos hexadecimais maiúsculos. */
export function crc16(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let crc = INITIAL;

  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ POLYNOMIAL) & 0xffff : (crc << 1) & 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}
