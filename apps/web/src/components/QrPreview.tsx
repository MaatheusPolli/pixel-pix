import { QRCodeSVG } from 'qrcode.react';

export interface QrPreviewProps {
  readonly payload: string | null;
}

export function QrPreview({ payload }: QrPreviewProps): JSX.Element {
  return (
    <div className="qr-preview">
      {payload ? (
        <QRCodeSVG value={payload} size={220} level="M" marginSize={2} />
      ) : (
        <div className="qr-preview__placeholder">
          Preencha os campos obrigatórios para gerar o QR Code
        </div>
      )}
    </div>
  );
}
