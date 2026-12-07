import fc from 'fast-check';
import fixtures from './fixtures/payloads.json';
import { buildPixPayload } from '../src/encoder/build-payload.js';
import { parsePixPayload, verifyCrc } from '../src/decoder/parse-payload.js';
import { appendCrc } from '../src/encoder/build-payload.js';
import { serializeTlvList, template, tlv } from '../src/encoder/tlv.js';
import { PixDecodeError } from '../src/domain/errors.js';
import { PIX } from '../src/domain/constants.js';

describe('parsePixPayload (golden tests)', () => {
  for (const { name, input, payload } of fixtures) {
    it(`decodifica corretamente: ${name}`, () => {
      const decoded = parsePixPayload(payload);
      expect(decoded.crcValid).toBe(true);
      expect(decoded.merchantName).toBe(input.merchantName);
      expect(decoded.merchantCity).toBe(input.merchantCity);
      if (input.amount !== undefined) expect(decoded.amount).toBe(input.amount);
      if (input.txid !== undefined) expect(decoded.txid).toBe(input.txid);
    });
  }
});

describe('verifyCrc', () => {
  it('detecta payload com CRC adulterado', () => {
    const payload = buildPixPayload({
      key: 'loja@exemplo.com',
      merchantName: 'Loja Exemplo',
      merchantCity: 'SAO PAULO',
    });
    const tampered = payload.slice(0, -4) + '0000';
    expect(verifyCrc(tampered)).toBe(false);
  });
});

describe('parsePixPayload — erros', () => {
  it('rejeita payload vazio', () => {
    expect(() => parsePixPayload('')).toThrow(PixDecodeError);
  });

  it('rejeita payload sem o GUI do Pix', () => {
    const body = serializeTlvList([
      tlv('00', '01'),
      template('26', [tlv('00', 'not.the.pix.gui'), tlv('01', 'chave')]),
      tlv('58', 'BR'),
    ]);
    expect(() => parsePixPayload(appendCrc(body))).toThrow(/GUI do Pix/);
  });

  it('rejeita TLV malformado', () => {
    expect(() => parsePixPayload('AB')).toThrow(PixDecodeError);
  });

  it('rejeita payload com chave Pix não reconhecível', () => {
    const body = serializeTlvList([
      template('26', [tlv('00', PIX.GUI), tlv('01', 'nao-e-uma-chave-valida')]),
      tlv('59', 'Fulano'),
      tlv('60', 'BR'),
    ]);
    expect(() => parsePixPayload(appendCrc(body))).toThrow(/Chave Pix não reconhecida/);
  });

  it('rejeita payload sem nome do recebedor', () => {
    const body = serializeTlvList([
      template('26', [tlv('00', PIX.GUI), tlv('01', 'foo@bar.com')]),
      tlv('60', 'BR'),
    ]);
    expect(() => parsePixPayload(appendCrc(body))).toThrow(/Campo obrigatório ausente/);
  });
});

describe('round-trip (property-based)', () => {
  const validKeyArb = fc.oneof(
    fc
      .emailAddress()
      .filter((value) => value.length <= 60)
      .map((value) => ({ kind: 'email' as const, value: value.toLowerCase() })),
    fc.uuid().map((value) => ({ kind: 'evp' as const, value: value.toLowerCase() })),
  );

  const asciiWord = (maxLength: number) =>
    fc
      .stringOf(
        fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 '),
        {
          minLength: 1,
          maxLength,
        },
      )
      .filter((s) => s.trim().length > 0);

  const inputArb = fc.record({
    key: validKeyArb,
    merchantName: asciiWord(25),
    merchantCity: asciiWord(15),
    amount: fc.option(
      fc.double({ min: 0.01, max: 1000, noNaN: true }).map((n) => Math.round(n * 100) / 100),
      { nil: undefined },
    ),
  });

  it('decode(encode(x)) preserva os campos essenciais e o CRC é sempre válido', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const { key, merchantName, merchantCity, amount } = input;
        const payload = buildPixPayload({
          key,
          merchantName,
          merchantCity,
          ...(amount !== undefined && { amount }),
        });
        const decoded = parsePixPayload(payload);

        expect(decoded.crcValid).toBe(true);
        expect(decoded.key).toEqual(input.key);
        if (input.amount !== undefined) {
          expect(decoded.amount).toBeCloseTo(input.amount, 2);
        }
      }),
    );
  });
});
