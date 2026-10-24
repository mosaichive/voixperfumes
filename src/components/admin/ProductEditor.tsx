import { useState, useRef, useEffect, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { prepareProductImage, saveLiveProduct } from "@/lib/products/api";
import {
  productInput,
  fragranceCategories,
  cosmeticsCategories,
  productTypes,
  productTypeLabels,
  cosmeticSubcategories,
  beautyFields,
  isCosmetic,
  productCategories,
  productSlug,
  validateProductImage,
  type ProductImage,
  type ProductVariant,
  type LiveProduct,
  type imageTypes,
} from "@/lib/products/model";
import "./product-editor.css";
type Media = ProductImage & { file?: File };
function Preview({ item }: { item: Media }) {
  const [src, setSrc] = useState(item.image_url);
  useEffect(() => {
    if (!item.file) {
      setSrc(item.image_url);
      return;
    }
    const url = URL.createObjectURL(item.file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [item.file, item.image_url]);
  return <img src={src} alt={item.alt_text || "Product image preview"} />;
}
export function ProductEditor({
  product,
  close,
  saved,
}: {
  product: LiveProduct | null;
  close: () => void;
  saved: (message: string) => void;
}) {
  const [media, setMedia] = useState<Media[]>(product?.images ?? []);
  const [variants, setVariants] = useState<ProductVariant[]>(product?.variants ?? []);
  const [type, setType] = useState(product?.product_type ?? "fragrance");
  const beauty = isCosmetic({ product_type: type });
  const [category, setCategory] = useState(product?.category ?? "Men");
  const [mode, setMode] = useState(
    product?.has_sizes
      ? product.variants.some((v) => v.shade_name)
        ? product.variants.some((v) => v.size_label)
          ? "both"
          : "shades"
        : "sizes"
      : "none",
  );
  const [hasSizes, setHasSizes] = useState(product?.has_sizes ?? false);
  const [notes, setNotes] = useState(product?.show_notes ?? false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const guard = useRef(false),
    input = useRef<HTMLInputElement>(null);
  const [id] = useState(() => product?.id ?? crypto.randomUUID());
  async function choose(files: File[], replace?: string) {
    if (busy || !files.length) return;
    if (media.length + files.length - (replace ? 1 : 0) > 50) {
      setError("Use up to 50 images per product.");
      return;
    }
    for (const file of files) {
      const issue = validateProductImage(file);
      if (issue) {
        setError(issue);
        return;
      }
    }
    setError("");
    setMedia((current) =>
      replace
        ? current.map((m) =>
            m.id === replace
              ? { ...m, file: files[0]!, image_url: "https://upload.pending/gallery" }
              : m,
          )
        : [
            ...current,
            ...files.map((file, index) => ({
              id: crypto.randomUUID(),
              file,
              image_url: "https://upload.pending/gallery",
              sort_order: current.length + index,
              is_primary: current.length === 0 && index === 0,
              is_hover: false,
              alt_text: "",
            })),
          ],
    );
  }
  function move(index: number, direction: number) {
    setMedia((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  }
  function updateVariant(id: string, patch: Partial<ProductVariant>) {
    setVariants((v) => v.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (guard.current) return;
    const f = new FormData(event.currentTarget),
      name = String(f.get("name")).trim(),
      category = String(f.get("category"));
    const fields = Object.fromEntries(
      [
        "fragrance_type",
        "short_tagline",
        "description",
        "sku",
        "badge",
        "care_instructions",
        "top_notes",
        "heart_notes",
        "base_notes",
      ].map((k) => [k, String(f.get(k) ?? "")]),
    );
    const parsed = productInput.safeParse({
      ...product,
      ...fields,
      id,
      name,
      slug: String(f.get("slug") || productSlug(name)),
      category,
      product_type: type,
      subcategory: String(f.get("subcategory") ?? ""),
      collection: String(f.get("collection") ?? ""),
      brand: String(f.get("brand") ?? "VOIX"),
      new_arrival: f.get("new_arrival") === "on",
      featured: f.get("featured") === "on",
      cosmetic_details: beauty
        ? Object.fromEntries(Object.keys(beautyFields).map((k) => [k, String(f.get(k) ?? "")]))
        : {},
      tags: Array.from(new Set([category, ...f.getAll("tags").map(String)])),
      price: Number(f.get("price")),
      stock: Number(f.get("stock")),
      max_price: f.get("max_price") ? Number(f.get("max_price")) : null,
      active: f.get("active") === "on",
      rating: product?.rating ?? 0,
      reviews: product?.reviews ?? 0,
      sort_order: product?.sort_order ?? Math.floor(Date.now() / 1000),
      primary_image_url: media.find((m) => m.is_primary)?.image_url ?? "",
      hover_image_url: media.find((m) => m.is_hover)?.image_url ?? null,
      images: media.map((m, i) => ({ ...m, sort_order: i })),
      variants: variants.map((v, i) => ({
        ...v,
        shade_name: beauty && mode !== "sizes" ? v.shade_name : "",
        size_label: beauty && mode === "shades" ? "" : v.size_label,
        image_id: media.some((m) => m.id === v.image_id) ? v.image_id : null,
        sort_order: i,
      })),
      has_sizes: hasSizes,
      show_notes: !beauty && notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your product details.");
      return;
    }
    if (!media.length) {
      setError("Choose a primary image.");
      return;
    }
    guard.current = true;
    setBusy(true);
    setError("");
    try {
      const images: ProductImage[] = [];
      for (const [index, item] of media.entries()) {
        let url = item.image_url;
        if (item.file) {
          const upload = await prepareProductImage({
            data: { id, slot: "gallery", type: item.file.type as (typeof imageTypes)[number] },
          });
          const response = await fetch(upload.signedUrl, {
            method: "PUT",
            headers: { "Content-Type": item.file.type, "x-upsert": "false" },
            body: item.file,
          });
          if (!response.ok)
            throw new Error(`Image ${index + 1} could not be uploaded. Please retry.`);
          url = upload.url;
        }
        images.push({
          id: item.id,
          image_url: url,
          sort_order: index,
          is_primary: item.is_primary,
          is_hover: item.is_hover,
          alt_text: item.alt_text || [name, variants.find(v=>v.image_id===item.id)?.shade_name].filter(Boolean).join(" — "),
        });
      }
      const details = {
        ...parsed.data,
        images,
        primary_image_url: images.find((i) => i.is_primary)!.image_url,
        hover_image_url: images.find((i) => i.is_hover)?.image_url ?? null,
      };
      await saveLiveProduct({ data: { product: details, updatedAt: product?.updated_at } });
      saved("Product saved successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Product could not be saved.");
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent
        className="voix-admin admin-modal product-editor"
        onInteractOutside={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{product ? "Edit Product" : "Add Product"}</DialogTitle>
          <DialogDescription>
            Manage your live product, gallery and optional sizes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="admin-edit-form">
          <fieldset disabled={busy}>
            <h3>Basic info</h3>
            <label>
              Product type
              <select
                value={type}
                onChange={(e) => {
                  const t = e.target.value as typeof type;
                  setType(t);
                  setCategory(
                    isCosmetic({ product_type: t })
                      ? t === "beauty_set"
                        ? "Beauty Sets"
                        : "Face"
                      : t === "body_care"
                        ? "Body Care"
                        : "Men",
                  );
                  setVariants([]);
                  setMode("none");
                  setHasSizes(false);
                }}
              >
                {productTypes.map((t) => (
                  <option key={t} value={t}>
                    {productTypeLabels[t]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Product name
              <input name="name" defaultValue={product?.name ?? ""} required maxLength={160} />
            </label>
            <label>
              Slug
              <input
                name="slug"
                defaultValue={product?.slug ?? ""}
                placeholder="Generated from product name"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={180}
              />
            </label>
            <div className="admin-form-row">
              <label>
                Category
                <select
                  name="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                >
                  {(beauty ? cosmeticsCategories : fragranceCategories).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              {!beauty && (
                <label>
                  Fragrance type
                  <input name="fragrance_type" defaultValue={product?.fragrance_type ?? ""} />
                </label>
              )}
            </div>
            {beauty && (
              <>
                <label>
                  Subcategory
                  <input
                    name="subcategory"
                    list="beauty-subcategories"
                    defaultValue={product?.subcategory ?? ""}
                  />
                  <datalist id="beauty-subcategories">
                    {(cosmeticSubcategories[category] ?? []).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </label>
                <label>
                  Collection
                  <input name="collection" defaultValue={product?.collection ?? ""} />
                </label>
                <label>
                  Brand
                  <input name="brand" defaultValue={product?.brand ?? "VOIX"} />
                </label>
              </>
            )}
            <label>
              Badge
              <input name="badge" defaultValue={product?.badge ?? ""} />
            </label>
            <div className="media-tags">
              {[...(beauty ? cosmeticsCategories : fragranceCategories), "New"].map((tag) => (
                <label className="admin-check" key={tag}>
                  <input
                    type="checkbox"
                    name="tags"
                    value={tag}
                    defaultChecked={product?.tags.includes(tag as LiveProduct["tags"][number])}
                  />{" "}
                  {tag}
                </label>
              ))}
            </div>
            <h3>Description</h3>
            <label>
              Short tagline
              <input name="short_tagline" defaultValue={product?.short_tagline ?? ""} />
            </label>
            <label>
              Product description
              <textarea name="description" rows={5} defaultValue={product?.description ?? ""} />
            </label>
            <h3>Product images</h3>
            <button
              type="button"
              className="admin-secondary"
              onClick={() => input.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void choose(Array.from(e.dataTransfer.files));
              }}
            >
              Upload product images
            </button>
            <small>JPG, JPEG, PNG or WEBP · up to 5 MB each · use arrows to reorder</small>
            <input
              ref={input}
              aria-label="Upload product images"
              hidden
              multiple
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                void choose(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <div className="product-media-grid">
              {media.map((item, index) => (
                <div key={item.id} className="product-media-item">
                  <Preview item={item} />
                  <div className="media-badges">
                    {item.is_primary && <b>PRIMARY</b>}
                    {item.is_hover && <b>HOVER</b>}
                  </div>
                  <label>
                    Alt text
                    <input
                      value={item.alt_text}
                      onChange={(e) =>
                        setMedia((m) =>
                          m.map((i) => (i.id === item.id ? { ...i, alt_text: e.target.value } : i)),
                        )
                      }
                    />
                  </label>
                  <div className="media-actions">
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((m) => m.map((i) => ({ ...i, is_primary: i.id === item.id })))
                      }
                    >
                      Set as Primary
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((m) =>
                          m.map((i) => ({ ...i, is_hover: i.id === item.id && !item.is_hover })),
                        )
                      }
                    >
                      {item.is_hover ? "Clear Hover" : "Set as Hover"}
                    </button>
                    <button
                      type="button"
                      disabled={index === 0}
                      aria-label={`Move image ${index + 1} left`}
                      onClick={() => move(index, -1)}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={index === media.length - 1}
                      aria-label={`Move image ${index + 1} right`}
                      onClick={() => move(index, 1)}
                    >
                      →
                    </button>
                    <label className="media-replace">
                      Replace
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label={`Replace image ${index + 1}`}
                        onChange={(e) => {
                          if (e.target.files?.[0]) void choose([e.target.files[0]], item.id);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((m) => {
                          const next = m.filter((i) => i.id !== item.id);
                          if (item.is_primary && next[0])
                            next[0] = { ...next[0], is_primary: true };
                          return next;
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <h3>Pricing & inventory</h3>
            <div className="admin-form-row">
              <label>
                Base price (GHS)
                <input
                  name="price"
                  type="number"
                  min="0"
                  step=".01"
                  defaultValue={product?.price ?? 0}
                  required={!hasSizes}
                />
              </label>
              <label>
                Base stock
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={product?.stock ?? 0}
                  required={!hasSizes}
                />
              </label>
            </div>
            <label>
              Maximum price (optional)
              <input
                name="max_price"
                type="number"
                min="0"
                step=".01"
                defaultValue={product?.max_price ?? ""}
              />
            </label>
            <label>
              SKU
              <input name="sku" defaultValue={product?.sku ?? ""} />
            </label>
            {beauty && (
              <>
                <h3>Cosmetic details</h3>
                {Object.entries(beautyFields).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <textarea
                      name={key}
                      rows={["ingredients", "how_to_use", "benefits"].includes(key) ? 4 : 2}
                      defaultValue={
                        product?.cosmetic_details?.[key as keyof typeof beautyFields] ?? ""
                      }
                    />
                  </label>
                ))}
              </>
            )}
            <h3>{beauty ? "Variants" : "Size options"}</h3>
            {beauty ? (
              <label>
                Variant options
                <select
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value);
                    setHasSizes(e.target.value !== "none");
                  }}
                >
                  <option value="none">No variants</option>
                  <option value="shades">Shades</option>
                  <option value="sizes">Sizes</option>
                  <option value="both">Shades + sizes</option>
                </select>
              </label>
            ) : (
              <>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={hasSizes}
                    onChange={(e) => setHasSizes(e.target.checked)}
                  />
                  Product has size options
                </label>
              </>
            )}
            {hasSizes && (
              <>
                <p>
                  Active variants control the storefront price and inventory. Base stock is ignored.
                </p>
                <div className="variant-editor">
                  {variants.map((v, index) => (
                    <div className="variant-row" key={v.id}>
                      {beauty && mode !== "sizes" && (
                        <>
                          <label>
                            Shade name
                            <input
                              required
                              value={v.shade_name ?? ""}
                              onChange={(e) => updateVariant(v.id, { shade_name: e.target.value })}
                            />
                          </label>
                          <label>
                            Shade color
                            <input
                              type="color"
                              value={v.shade_hex || "#8B2635"}
                              onChange={(e) => updateVariant(v.id, { shade_hex: e.target.value })}
                            />
                            <input
                              aria-label="Shade hex"
                              placeholder="#8B2635"
                              value={v.shade_hex ?? ""}
                              onChange={(e) => updateVariant(v.id, { shade_hex: e.target.value })}
                            />
                          </label>
                          <label>
                            Shade family
                            <input
                              value={v.shade_family ?? ""}
                              onChange={(e) =>
                                updateVariant(v.id, { shade_family: e.target.value })
                              }
                            />
                          </label>
                          <label>
                            Undertone
                            <input
                              value={v.undertone ?? ""}
                              onChange={(e) => updateVariant(v.id, { undertone: e.target.value })}
                            />
                          </label>
                        </>
                      )}
                      {(!beauty || mode !== "shades") && (
                        <label>
                          Size
                          <input
                            required
                            value={v.size_label}
                            onChange={(e) => updateVariant(v.id, { size_label: e.target.value })}
                          />
                        </label>
                      )}
                      {beauty && (
                        <label>
                          Variant image
                          <select
                            value={v.image_id ?? ""}
                            onChange={(e) =>
                              updateVariant(v.id, { image_id: e.target.value || null })
                            }
                          >
                            <option value="">Keep current image</option>
                            {media.map((m, i) => (
                              <option key={m.id} value={m.id}>
                                Image {i + 1}: {m.alt_text || "Gallery image"}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <label>
                        Price
                        <input
                          required
                          type="number"
                          min="0"
                          step=".01"
                          value={v.price}
                          onChange={(e) => updateVariant(v.id, { price: Number(e.target.value) })}
                        />
                      </label>
                      <label>
                        Stock
                        <input
                          required
                          type="number"
                          min="0"
                          step="1"
                          value={v.stock}
                          onChange={(e) => updateVariant(v.id, { stock: Number(e.target.value) })}
                        />
                      </label>
                      <label>
                        SKU
                        <input
                          value={v.sku}
                          onChange={(e) => updateVariant(v.id, { sku: e.target.value })}
                        />
                      </label>
                      <label>
                        Badge
                        <input
                          value={v.badge}
                          onChange={(e) => updateVariant(v.id, { badge: e.target.value })}
                        />
                      </label>
                      <label className="admin-check">
                        <input
                          type="checkbox"
                          checked={v.active}
                          onChange={(e) => updateVariant(v.id, { active: e.target.checked })}
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                          setVariants((rows) => {
                            const n = [...rows];
                            [n[index - 1], n[index]] = [n[index]!, n[index - 1]!];
                            return n;
                          })
                        }
                      >
                        Move up
                      </button>
                      <button
                        type="button"
                        onClick={() => setVariants((rows) => rows.filter((row) => row.id !== v.id))}
                      >
                        Remove variant
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((v) => [
                      ...v,
                      {
                        id: crypto.randomUUID(),
                        size_label: "",
                        price: 0,
                        stock: 0,
                        sku: "",
                        badge: "",
                        active: true,
                        sort_order: v.length,
                      },
                    ])
                  }
                >
                  {beauty ? (mode === "shades" ? "+ Add Shade" : "+ Add Variant") : "+ Add Size"}
                </button>
              </>
            )}
            {!beauty && (
              <>
                <h3>Fragrance composition</h3>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={notes}
                    onChange={(e) => setNotes(e.target.checked)}
                  />
                  Show fragrance notes
                </label>
                <div hidden={!notes}>
                  {(
                    [
                      ["top_notes", "Top Notes"],
                      ["heart_notes", "Heart Notes"],
                      ["base_notes", "Base Notes"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input name={key} defaultValue={product?.[key] ?? ""} />
                    </label>
                  ))}
                </div>
              </>
            )}
            <label>
              Authenticity & care override
              <textarea
                name="care_instructions"
                rows={3}
                defaultValue={product?.care_instructions ?? ""}
                placeholder="Leave blank to use the store default"
              />
            </label>
            <h3>Status</h3>
            {beauty && (
              <>
                <label className="admin-check">
                  <input name="new_arrival" type="checkbox" defaultChecked={product?.new_arrival} />
                  New arrival
                </label>
                <label className="admin-check">
                  <input name="featured" type="checkbox" defaultChecked={product?.featured} />
                  Featured
                </label>
              </>
            )}
            <label className="admin-check">
              <input name="active" type="checkbox" defaultChecked={product?.active ?? true} />
              Active product
            </label>
          </fieldset>
          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}
          <button className="admin-primary" disabled={busy}>
            {busy ? "Saving…" : "Save product"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
