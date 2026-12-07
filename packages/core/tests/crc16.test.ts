import { crc16 } from '../src/encoder/crc16.js';

describe('crc16 (CCITT-FALSE)', () => {
  it('bate com o vetor de teste canônico "123456789"', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('string vazia retorna o valor inicial', () => {
    expect(crc16('')).toBe('FFFF');
  });

  it('retorna sempre 4 hex maiúsculos com zero à esquerda', () => {
    expect(crc16('A')).toMatch(/^[0-9A-F]{4}$/);
  });

  it('é determinístico', () => {
    expect(crc16('pixelpix')).toBe(crc16('pixelpix'));
  });

  it('bate com o CRC de um payload Pix conhecido', () => {
    const body =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000' +
      '5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304';
    expect(crc16(body)).toBe('1D3D');
  });
});
