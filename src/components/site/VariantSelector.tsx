import { useState } from "react";
import type { ProductVariant } from "@/lib/products/model";
import { ghs } from "./StorefrontCommerce";
/** The legacy has_sizes flag means variant inventory, including shades. */
export function VariantSelector({
  variants,
  value,
  onChange,
  onPreview,
}: {
  variants: ProductVariant[];
  value: string | null;
  onChange: (id: string | null) => void;
  onPreview?: (imageId: string | null) => void;
}) {
  const active = variants.filter((v) => v.active);
  const selected = active.find((v) => v.id === value);
  const [shade, setShade] = useState("");
  const shades = Array.from(new Set(active.map((v) => v.shade_name).filter(Boolean))) as string[];
  const hasSize = active.some((v) => v.size_label);
  const chosenShade = selected?.shade_name || shade;
  const choices = shades.length ? active.filter((v) => v.shade_name === chosenShade) : active;
  return (
    <div className="detail-sizes">
      {shades.length > 0 && (
        <fieldset className="detail-shades">
          <legend className="eyebrow">Shade{chosenShade ? `: ${chosenShade}` : ""}</legend>
          <div>
            {shades.map((name) => {
              const group = active.filter((v) => v.shade_name === name),
                v = group[0]!,
                available = group.some((v) => v.stock > 0);
              return (
                <button
                  key={name}
                  type="button"
                  title={`${name}${available ? "" : " — unavailable"}`}
                  aria-label={`${name}${available ? "" : " — unavailable"}`}
                  aria-pressed={chosenShade === name}
                  disabled={!available}
                  className={`detail-swatch ${!available ? "is-sold-out" : ""}`}
                  onClick={() => {
                    setShade(name);
                    onPreview?.(v.image_id ?? null);
                    onChange(hasSize ? null : v.id);
                  }}
                >
                  <span style={{ backgroundColor: v.shade_hex || "transparent" }}>
                    {v.shade_hex ? "" : name.slice(0, 2)}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      {hasSize && (
        <>
          <p className="eyebrow">Size{selected?.size_label ? `: ${selected.size_label}` : ""}</p>
          {shades.length > 0 && !chosenShade ? (
            <p className="text-sm py-3">Choose a shade to see available sizes.</p>
          ) : (
            <div className="detail-size-grid">
              {choices.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  disabled={v.stock === 0}
                  aria-pressed={value === v.id}
                  onClick={() => onChange(v.id)}
                >
                  {v.badge && <span className="detail-size-badge">{v.badge}</span>}
                  <strong>{v.size_label}</strong>
                  <small>
                    {ghs(v.price)}
                    {v.stock === 0 ? " · Sold out" : ""}
                  </small>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <button
        type="button"
        className="detail-clear"
        onClick={() => {
          setShade("");
          onChange(null);
        }}
      >
        Clear
      </button>
    </div>
  );
}
