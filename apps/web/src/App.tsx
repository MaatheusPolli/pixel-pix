import { useState } from 'react';
import { CopyButton } from './components/CopyButton.js';
import { PixForm } from './components/PixForm.js';
import { QrPreview } from './components/QrPreview.js';
import type { PixFormState } from './hooks/usePixPayload.js';
import { EMPTY_FORM_STATE, usePixPayload } from './hooks/usePixPayload.js';

export function App(): JSX.Element {
  const [form, setForm] = useState<PixFormState>(EMPTY_FORM_STATE);
  const [touched, setTouched] = useState<Set<keyof PixFormState>>(new Set());
  const { payload, issues } = usePixPayload(form);

  function handleChange(field: keyof PixFormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleBlur(field: keyof PixFormState) {
    setTouched((prev) => new Set(prev).add(field));
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1>PixelPix</h1>
        <p>Gerador de PIX copia e cola (BR Code) — 100% no navegador, nada sai da sua máquina.</p>
      </header>

      <main className="app__main">
        <PixForm
          form={form}
          issues={issues}
          touched={touched}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <div className="app__result">
          <QrPreview payload={payload} />
          <CopyButton text={payload} />
          {payload && <code className="app__payload">{payload}</code>}
        </div>
      </main>

      <footer className="app__footer">
        <a href="https://github.com" target="_blank" rel="noreferrer">
          Código-fonte
        </a>
      </footer>
    </div>
  );
}
