import fixtures from './fixtures/payloads.json';
import { buildPixPayload } from '../src/encoder/build-payload.js';
import { PixValidationError } from '../src/domain/errors.js';

describe('buildPixPayload (golden tests)', () => {
  for (const { name, input, payload } of fixtures) {
    it(`reproduz o payload: ${name}`, () => {
      expect(buildPixPayload(input)).toBe(payload);
    });
  }

  it('lança PixValidationError com todas as issues quando a entrada é inválida', () => {
    try {
      buildPixPayload({ key: 'chave-invalida', merchantName: '', merchantCity: 'SAO PAULO' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(PixValidationError);
      const issues = (error as PixValidationError).issues;
      expect(issues.map((i) => i.field)).toEqual(expect.arrayContaining(['key', 'merchantName']));
    }
  });

  it('rejeita nome do recebedor acima de 25 caracteres', () => {
    expect(() =>
      buildPixPayload({
        key: 'loja@exemplo.com',
        merchantName: 'Nome Muito Longo Para Caber Aqui',
        merchantCity: 'SAO PAULO',
      }),
    ).toThrow(PixValidationError);
  });

  it('rejeita com PixValidationError (não RangeError) quando chave + descrição excedem o limite do template, em vez de crashar', () => {
    const longEmail = `${'a'.repeat(70)}@bb.com`; // 77 chars: válida isoladamente, mas grande
    expect(() =>
      buildPixPayload({
        key: longEmail,
        merchantName: 'Fulano',
        merchantCity: 'Sao Paulo',
        description: 'Uma descricao qualquer',
      }),
    ).toThrow(PixValidationError);
  });

  it('rejeita chave Pix acima de 77 caracteres', () => {
    const tooLongEmail = `${'a'.repeat(90)}@bb.com`;
    expect(() =>
      buildPixPayload({ key: tooLongEmail, merchantName: 'Fulano', merchantCity: 'BR' }),
    ).toThrow(PixValidationError);
  });

  it('inclui o campo 01 quando pointOfInitiation é true', () => {
    const payload = buildPixPayload(
      { key: 'loja@exemplo.com', merchantName: 'Loja Exemplo', merchantCity: 'SAO PAULO' },
      { pointOfInitiation: true },
    );
    expect(payload).toContain('010211');
  });

  it('rejeita e-mail com acento na chave (evita payload cujo tamanho declarado no TLV diverge dos bytes UTF-8)', () => {
    expect(() =>
      buildPixPayload({ key: 'usuário@exemplo.com', merchantName: 'Fulano', merchantCity: 'BR' }),
    ).toThrow(PixValidationError);
  });

  it('invariante: todo payload gerado é ASCII puro (comprimento em caracteres == bytes UTF-8)', () => {
    for (const { input } of fixtures) {
      const payload = buildPixPayload(input);
      expect(payload.length).toBe(new TextEncoder().encode(payload).length);
      expect(payload).toMatch(/^[\x20-\x7e]*$/);
    }
  });
});
