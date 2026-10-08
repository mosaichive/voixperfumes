import { useEffect, useRef, useState } from "react";
import "./interaction-motion.css";

/** Only crossfade once the current alternate image has successfully loaded. */
export function ProductImages({ image, alternate, name, contain = false }: { image: string; alternate?: string | null; name: string; contain?: boolean }) {
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const ready = Boolean(alternate && loadedSource === alternate);
  const alternateImage = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = alternateImage.current;
    setLoadedSource(image?.complete && image.naturalWidth > 0 ? alternate ?? null : null);
  }, [alternate]);
  return (
    <span className={`product-images ${ready ? "has-alternate" : ""}`}>
      <img src={image} alt={name} loading="lazy" width={1024} height={1280} className={`product-images__primary ${contain ? "object-contain p-6 mix-blend-multiply" : "object-cover"}`} />
      {alternate && <img key={alternate} ref={alternateImage} src={alternate} alt="" loading="lazy" width={1024} height={1280} onLoad={() => setLoadedSource(alternate)} onError={() => setLoadedSource(null)} className={`product-images__alternate ${ready ? "is-ready" : ""}`} />}
    </span>
  );
}
