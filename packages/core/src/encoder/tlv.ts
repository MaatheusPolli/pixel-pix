import type { TlvField } from '../domain/types.js';

/**
 * Serializa um campo TLV: `ID(2) + LENGTH(2) + VALUE`.
 * Campos aninhados (templates) são serializados recursivamente.
 */
export function serializeTlv(field: TlvField): string {
  const value = typeof field.value === 'string' ? field.value : serializeTlvList(field.value);

  if (value.length > 99) {
    throw new RangeError(`Campo ${field.id} excede 99 caracteres (${value.length})`);
  }

  return `${field.id}${value.length.toString().padStart(2, '0')}${value}`;
}

/** Serializa uma lista de campos TLV em sequência. */
export function serializeTlvList(fields: readonly TlvField[]): string {
  return fields.map(serializeTlv).join('');
}

/** Cria um campo TLV simples. Omite campos com valor vazio quando `optional`. */
export function tlv(id: string, value: string): TlvField {
  return { id, value };
}

/** Cria um campo template (com sub-campos). */
export function template(id: string, children: readonly TlvField[]): TlvField {
  return { id, value: children };
}
