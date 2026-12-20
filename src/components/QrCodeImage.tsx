"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Real scannable QR code rendered client-side as a data URL. */
export function QrCodeImage({
  value,
  size = 220,
  className = "",
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: size, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-white text-slate-500 font-mono text-[10px] p-2 text-center break-all ${className}`}
        style={{ width: size, height: size }}
      >
        generating QR…
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={`QR code for ${value}`} width={size} height={size} className={className} />
  );
}
