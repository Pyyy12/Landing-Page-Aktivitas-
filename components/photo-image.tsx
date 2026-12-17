"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";

export function PhotoImage({ src, alt, eager }: { src?: string; alt: string; eager?: boolean }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return <div className="photo-fallback" aria-label="Foto tidak tersedia" role="img"><ImageIcon size={28} strokeWidth={1.25} /></div>;
  // Media is authorized by our own route. A shared image cache would outlive publication changes.
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(src)} />;
}
