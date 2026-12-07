import { serializeTlv, serializeTlvList, template, tlv } from '../src/encoder/tlv.js';
import { parseTlv } from '../src/decoder/parse-payload.js';

describe('TLV', () => {
  it('serializa campo simples com tamanho de 2 dígitos', () => {
    expect(serializeTlv(tlv('00', '01'))).toBe('000201');
    expect(serializeTlv(tlv('58', 'BR'))).toBe('5802BR');
  });

  it('serializa template com sub-campos', () => {
    const t = template('26', [tlv('00', 'br.gov.bcb.pix'), tlv('01', 'a@b.com')]);
    expect(serializeTlv(t)).toBe('26290014br.gov.bcb.pix0107a@b.com');
  });

  it('serializa lista em sequência', () => {
    expect(serializeTlvList([tlv('00', '01'), tlv('58', 'BR')])).toBe('0002015802BR');
  });

  it('rejeita valores acima de 99 caracteres', () => {
    expect(() => serializeTlv(tlv('26', 'x'.repeat(100)))).toThrow(RangeError);
  });

  it('parseTlv é inverso de serializeTlvList (templates 26 e 62)', () => {
    const tree = [
      tlv('00', '01'),
      template('26', [tlv('00', 'br.gov.bcb.pix'), tlv('01', 'chave')]),
      tlv('58', 'BR'),
      template('62', [tlv('05', '***')]),
    ];
    expect(parseTlv(serializeTlvList(tree))).toEqual(tree);
  });

  it('parseTlv rejeita cabeçalho truncado', () => {
    expect(() => parseTlv('0002015')).toThrow(/Cabeçalho TLV inválido/);
  });

  it('parseTlv rejeita tamanho maior que o restante', () => {
    expect(() => parseTlv('0005AB')).toThrow(/termina antes/);
  });
});
