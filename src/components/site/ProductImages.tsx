import { useEffect, useRef, useState } from "react";
import "./interaction-motion.css";

/** Keep the first image visible underneath while the alternate crossfades. */
export function ProductImages({ image, alternate, name, contain = false }: { image: string; alternate: string; name: string; contain?: boolean }) {
  const [ready, setReady] = useState(false);
  const alternateImage = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = alternateImage.current;
    setReady(Boolean(image?.complete && image.naturalWidth > 0));
  }, [alternate]);
  return (
    <span className="product-images">
      <img src={image} alt={name} loading="lazy" width={1024} height={1280} className={`product-images__primary ${contain ? "object-contain p-6 mix-blend-multiply" : "object-cover"}`} />
      <img ref={alternateImage} src={alternate} alt="" loading="lazy" width={1024} height={1280} onLoad={() => setReady(true)} onError={() => setReady(false)} className={`product-images__alternate ${ready ? "is-ready" : ""}`} />
    </span>
  );
}
