import type { PixIssue } from '@pixelpix/core';
import type { PixFormState } from '../hooks/usePixPayload.js';

export interface PixFormProps {
  readonly form: PixFormState;
  readonly issues: readonly PixIssue[];
  readonly touched: ReadonlySet<keyof PixFormState>;
  readonly onChange: (field: keyof PixFormState, value: string) => void;
  readonly onBlur: (field: keyof PixFormState) => void;
}

function errorFor(
  issues: readonly PixIssue[],
  touched: ReadonlySet<keyof PixFormState>,
  field: keyof PixFormState,
): string | undefined {
  if (!touched.has(field)) return undefined;
  return issues.find((i) => i.field === field)?.message;
}

interface FieldProps {
  readonly label: string;
  readonly field: keyof PixFormState;
  readonly form: PixFormState;
  readonly error: string | undefined;
  readonly onChange: (field: keyof PixFormState, value: string) => void;
  readonly onBlur: (field: keyof PixFormState) => void;
  readonly placeholder?: string;
  readonly required?: boolean;
}

function Field({ label, field, form, error, onChange, onBlur, placeholder, required }: FieldProps) {
  return (
    <label className="pix-form__field">
      <span>
        {label}
        {required && <span className="pix-form__required"> *</span>}
      </span>
      <input
        type="text"
        value={form[field]}
        placeholder={placeholder}
        onChange={(e) => onChange(field, e.target.value)}
        onBlur={() => onBlur(field)}
        aria-invalid={error !== undefined}
      />
      {error && <span className="pix-form__error">{error}</span>}
    </label>
  );
}

export function PixForm({ form, issues, touched, onChange, onBlur }: PixFormProps): JSX.Element {
  return (
    <form className="pix-form" onSubmit={(e) => e.preventDefault()}>
      <Field
        label="Chave Pix"
        field="key"
        form={form}
        error={errorFor(issues, touched, 'key')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
        required
      />
      <Field
        label="Nome do recebedor"
        field="merchantName"
        form={form}
        error={errorFor(issues, touched, 'merchantName')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder="Até 25 caracteres"
        required
      />
      <Field
        label="Cidade"
        field="merchantCity"
        form={form}
        error={errorFor(issues, touched, 'merchantCity')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder="Até 15 caracteres"
        required
      />
      <Field
        label="Valor (R$)"
        field="amount"
        form={form}
        error={errorFor(issues, touched, 'amount')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder="Opcional — deixe em branco para valor livre"
      />
      <Field
        label="Identificador (txid)"
        field="txid"
        form={form}
        error={errorFor(issues, touched, 'txid')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder="Opcional — apenas letras e números"
      />
      <Field
        label="Descrição"
        field="description"
        form={form}
        error={errorFor(issues, touched, 'description')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder="Opcional"
      />
    </form>
  );
}
