import { safeValidatePixInput, validatePixInput } from '../src/validation/schemas.js';
import { detectPixKey, isValidCnpj, isValidCpf } from '../src/validation/key-detector.js';
import { PixValidationError } from '../src/domain/errors.js';

describe('detectPixKey', () => {
  it('detecta e-mail', () => {
    expect(detectPixKey('foo@bar.com')).toEqual({ kind: 'email', value: 'foo@bar.com' });
  });

  it('detecta EVP (UUID)', () => {
    expect(detectPixKey('123e4567-e12b-12d1-a456-426655440000')).toEqual({
      kind: 'evp',
      value: '123e4567-e12b-12d1-a456-426655440000',
    });
  });

  it('detecta telefone com +55', () => {
    expect(detectPixKey('+55 11 99999-9999')).toEqual({ kind: 'phone', value: '+5511999999999' });
  });

  it('detecta telefone sem +55 (DDD + número)', () => {
    expect(detectPixKey('11999999999')).toEqual({ kind: 'phone', value: '+5511999999999' });
  });

  it('detecta CPF válido', () => {
    expect(detectPixKey('529.982.247-25')).toEqual({ kind: 'cpf', value: '52998224725' });
  });

  it('detecta CNPJ válido', () => {
    expect(detectPixKey('11.222.333/0001-81')).toEqual({ kind: 'cnpj', value: '11222333000181' });
  });

  it('retorna null para entrada vazia ou não reconhecida', () => {
    expect(detectPixKey('')).toBeNull();
    expect(detectPixKey('abc')).toBeNull();
  });

  it('rejeita e-mail com caracteres não-ASCII (quebraria o tamanho declarado no TLV)', () => {
    expect(detectPixKey('usuário@exemplo.com')).toBeNull();
    expect(detectPixKey('日本@example.com')).toBeNull();
  });

  it('rejeita CPF com dígitos verificadores inválidos', () => {
    expect(isValidCpf('11111111111')).toBe(false);
    expect(isValidCpf('52998224700')).toBe(false);
  });

  it('rejeita CNPJ com dígitos verificadores inválidos', () => {
    expect(isValidCnpj('11111111111111')).toBe(false);
    expect(isValidCnpj('11222333000100')).toBe(false);
  });
});

describe('validatePixInput', () => {
  it('aceita entrada mínima válida e normaliza textos', () => {
    const result = validatePixInput({
      key: 'foo@bar.com',
      merchantName: '  João   da  Silva  ',
      merchantCity: 'São Paulo',
    });
    expect(result.merchantName).toBe('Joao da Silva');
    expect(result.merchantCity).toBe('Sao Paulo');
    expect(result.key).toEqual({ kind: 'email', value: 'foo@bar.com' });
  });

  it('aceita chave já classificada como objeto', () => {
    const result = validatePixInput({
      key: { kind: 'cpf', value: '52998224725' },
      merchantName: 'Fulano',
      merchantCity: 'Brasilia',
    });
    expect(result.key).toEqual({ kind: 'cpf', value: '52998224725' });
  });

  it('rejeita chave inválida', () => {
    expect(() =>
      validatePixInput({ key: 'nao-e-uma-chave', merchantName: 'Fulano', merchantCity: 'BR' }),
    ).toThrow(PixValidationError);
  });

  it('rejeita nome do recebedor acima de 25 caracteres', () => {
    expect(() =>
      validatePixInput({
        key: 'foo@bar.com',
        merchantName: 'x'.repeat(26),
        merchantCity: 'Sao Paulo',
      }),
    ).toThrow(PixValidationError);
  });

  it('rejeita chave Pix acima do limite de 77 caracteres', () => {
    const tooLong = `${'a'.repeat(90)}@bb.com`;
    expect(() =>
      validatePixInput({ key: tooLong, merchantName: 'Fulano', merchantCity: 'BR' }),
    ).toThrow(PixValidationError);
  });

  it('rejeita quando chave (válida isoladamente) + descrição excedem o template de 99 caracteres', () => {
    const key = `${'a'.repeat(60)}@bb.com`; // 67 chars, dentro do limite de 77
    try {
      validatePixInput({
        key,
        merchantName: 'Fulano',
        merchantCity: 'BR',
        description: 'x'.repeat(30),
      });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(PixValidationError);
      const issue = (error as PixValidationError).issues.find((i) => i.field === 'description');
      expect(issue).toBeDefined();
    }
  });

  it('rejeita valor negativo ou com mais de 2 casas decimais', () => {
    expect(() =>
      validatePixInput({
        key: 'foo@bar.com',
        merchantName: 'Fulano',
        merchantCity: 'BR',
        amount: -1,
      }),
    ).toThrow(PixValidationError);

    expect(() =>
      validatePixInput({
        key: 'foo@bar.com',
        merchantName: 'Fulano',
        merchantCity: 'BR',
        amount: 1.999,
      }),
    ).toThrow(PixValidationError);
  });

  it('rejeita txid com caracteres não alfanuméricos', () => {
    expect(() =>
      validatePixInput({
        key: 'foo@bar.com',
        merchantName: 'Fulano',
        merchantCity: 'BR',
        txid: 'abc-123',
      }),
    ).toThrow(PixValidationError);
  });

  it('acumula múltiplas issues em um único erro', () => {
    try {
      validatePixInput({ key: 'invalida', merchantName: '', merchantCity: '' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(PixValidationError);
      expect((error as PixValidationError).issues.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('safeValidatePixInput', () => {
  it('retorna success:false com issues em vez de lançar', () => {
    const result = safeValidatePixInput({ key: 'invalida', merchantName: 'A', merchantCity: 'B' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.issues[0]?.code).toBe('INVALID_KEY');
    }
  });

  it('retorna success:true com dados normalizados', () => {
    const result = safeValidatePixInput({
      key: 'foo@bar.com',
      merchantName: 'Fulano',
      merchantCity: 'BR',
    });
    expect(result.success).toBe(true);
  });
});
