import { useState } from 'react';

export interface CopyButtonProps {
  readonly text: string | null;
}

type Status = 'idle' | 'copied' | 'error';

const LABELS: Record<Status, string> = {
  idle: 'Copiar código Pix',
  copied: 'Copiado!',
  error: 'Não foi possível copiar — selecione o texto manualmente',
};

export function CopyButton({ text }: CopyButtonProps): JSX.Element {
  const [status, setStatus] = useState<Status>('idle');

  async function handleClick() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('error');
    } finally {
      setTimeout(() => setStatus('idle'), 2000);
    }
  }

  return (
    <button
      type="button"
      className="copy-button"
      data-status={status}
      disabled={!text}
      onClick={handleClick}
    >
      {LABELS[status]}
    </button>
  );
}
