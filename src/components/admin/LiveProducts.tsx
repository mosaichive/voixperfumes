import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, Check, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  changeLiveProduct,
  prepareProductImage,
  removeUnusedImages,
  saveLiveProduct,
} from "@/lib/products/api";
import {
  productCategories,
  productInput,
  productSlug,
  validateProductImage,
  type LiveProduct,
  type ProductInput,
  type imageTypes,
} from "@/lib/products/model";
import { productsKey, useProducts } from "@/lib/products/queries";
import { money } from "./data";

type ImageChoice = { file: File | null; url: string };
function ImageUpload({
  slot,
  value,
  onChange,
  disabled,
}: {
  slot: "Primary" | "Hover";
  value: ImageChoice;
  onChange: (v: ImageChoice) => void;
  disabled: boolean;
}) {
  const [preview, setPreview] = useState(value.url);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!value.file) {
      setPreview(value.url);
      return;
    }
    const url = URL.createObjectURL(value.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  async function choose(file?: File) {
    if (!file || disabled) return;
    const issue = validateProductImage(file);
    if (issue) {
      setError(issue);
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error();
      setError("");
      onChange({ file, url: "" });
    } catch {
      setError("This image could not be opened. Choose another file.");
    } finally {
      URL.revokeObjectURL(url);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div className="admin-product-upload">
      <strong>{slot === "Primary" ? "Primary Product Image" : "Hover Image"}</strong>
      <p>
        {slot === "Primary"
          ? "Shown by default on product cards."
          : "Shown when customers hover over the product."}
      </p>
      <button
        type="button"
        className="admin-upload-preview"
        disabled={disabled}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void choose(e.dataTransfer.files[0]);
        }}
        aria-label={`Upload ${slot.toLowerCase()} image`}
      >
        {preview ? (
          <img src={preview} alt={`${slot} preview`} />
        ) : (
          <>
            <Upload size={20} />
            <span>Choose image</span>
          </>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        disabled={disabled}
        aria-label={`${slot} image file`}
        onChange={(e) => void choose(e.target.files?.[0])}
      />
      <small>{slot.toUpperCase()} · JPG, PNG, WEBP · up to 5 MB</small>
      {preview && (
        <div className="admin-upload-actions">
          <button type="button" disabled={disabled} onClick={() => input.current?.click()}>
            Replace image
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onChange({ file: null, url: "" });
              setError("");
            }}
          >
            Remove image
          </button>
        </div>
      )}
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
function ProductEditor({
  product,
  close,
  saved,
}: {
  product: LiveProduct | null;
  close: () => void;
  saved: (message: string) => void;
}) {
  const [primary, setPrimary] = useState<ImageChoice>({
    file: null,
    url: product?.primary_image_url ?? "",
  });
  const [hover, setHover] = useState<ImageChoice>({
    file: null,
    url: product?.hover_image_url ?? "",
  });
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const f = new FormData(event.currentTarget);
    const category = String(f.get("category")) as ProductInput["category"];
    const name = String(f.get("name")).trim();
    const id = product?.id ?? crypto.randomUUID();
    const tags = product?.category === category ? product.tags : [category];
    const details: ProductInput = {
      id,
      name,
      slug: product?.slug ?? `${productSlug(name)}-${id.slice(0, 8)}`,
      category,
      tags,
      price: Number(f.get("price")),
      max_price: String(f.get("max_price") ?? "") ? Number(f.get("max_price")) : null,
      stock: Number(f.get("stock")),
      active: f.get("active") === "on",
      primary_image_url: primary.url || "https://upload.pending/primary",
      hover_image_url: hover.url || null,
      badge: product?.badge ?? "",
      rating: product?.rating ?? 0,
      reviews: product?.reviews ?? 0,
      sort_order: product?.sort_order ?? Math.floor(Date.now() / 1000),
    };
    const valid = productInput.safeParse(details);
    if (!valid.success) {
      setError(valid.error.issues[0]?.message ?? "Check product details.");
      return;
    }
    if (!primary.file && !primary.url) {
      setError("Choose a Primary Product Image.");
      return;
    }
    saving.current = true;
    setBusy(true);
    setError("");
    const uploaded: string[] = [];
    try {
      async function upload(choice: ImageChoice, slot: "primary" | "hover") {
        if (!choice.file) return choice.url || null;
        const info = await prepareProductImage({
          data: { id, slot, type: choice.file.type as (typeof imageTypes)[number] },
        });
        uploaded.push(info.path);
        const result = await fetch(info.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": choice.file.type, "x-upsert": "false" },
          body: choice.file,
        });
        if (!result.ok)
          throw new Error(
            `${slot === "primary" ? "Primary" : "Hover"} image upload failed. Please try again.`,
          );
        return info.url;
      }
      details.primary_image_url = (await upload(primary, "primary"))!;
      details.hover_image_url = await upload(hover, "hover");
      await saveLiveProduct({ data: { product: details, updatedAt: product?.updated_at } });
      saved(product ? "Product updated successfully." : "Product added successfully.");
    } catch (e) {
      if (uploaded.length) await removeUnusedImages({ data: uploaded }).catch(() => {});
      setError(e instanceof Error ? e.message : "Product could not be saved. Please try again.");
    } finally {
      saving.current = false;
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
        className="voix-admin admin-modal"
        onInteractOutside={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{product ? "Edit Product" : "Add Product"}</DialogTitle>
          <DialogDescription>
            Save product details and images to your live VOIX storefront.
          </DialogDescription>
        </DialogHeader>
        <form className="admin-edit-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <label>
              Product name
              <input name="name" defaultValue={product?.name ?? ""} maxLength={160} required />
            </label>
            <label>
              Category
              <select name="category" defaultValue={product?.category ?? "Men"}>
                {productCategories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <div className="admin-form-row">
              <label>
                Price (GHS)
                <input
                  name="price"
                  type="number"
                  min="0"
                  step=".01"
                  defaultValue={product?.price ?? ""}
                  required
                />
              </label>
              <label>
                Stock
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={product?.stock ?? 0}
                  required
                />
              </label>
            </div>
            {product?.max_price != null && (
              <label>
                Maximum price (GHS)
                <input
                  name="max_price"
                  type="number"
                  min="0"
                  step=".01"
                  defaultValue={product.max_price}
                />
              </label>
            )}
            <div className="admin-product-uploads">
              <ImageUpload slot="Primary" value={primary} onChange={setPrimary} disabled={busy} />
              <ImageUpload slot="Hover" value={hover} onChange={setHover} disabled={busy} />
            </div>
            <label className="admin-check">
              <input type="checkbox" name="active" defaultChecked={product?.active ?? true} />
              Active product
            </label>
          </fieldset>
          {error && (
            <p className="admin-error" role="alert">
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
export function LiveProducts({ initialQuery }: { initialQuery: string }) {
  const query = useProducts(true);
  const client = useQueryClient();
  const [search, setSearch] = useState(initialQuery);
  const [tab, setTab] = useState("All");
  const [status, setStatus] = useState("All");
  const [editing, setEditing] = useState<LiveProduct | "new" | null>(null);
  const [deleting, setDeleting] = useState<LiveProduct | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const products = query.data ?? [];
  const shown = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (tab === "All" || p.tags.includes(tab as ProductInput["category"])) &&
      (status === "All" || p.active === (status === "Active")),
  );
  async function refresh(message: string) {
    setNotice(message);
    setEditing(null);
    setDeleting(null);
    await client.invalidateQueries({ queryKey: productsKey });
  }
  async function change(p: LiveProduct, action: "activate" | "deactivate" | "archive") {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await changeLiveProduct({ data: { id: p.id, action } });
      await refresh(
        action === "archive"
          ? "Product archived and removed from the storefront."
          : "Product updated successfully.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Product could not be updated.");
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <section className="admin-page-heading">
        <div>
          <h1>Products</h1>
          <p>Manage your fragrance products.</p>
        </div>
        <button className="admin-primary" onClick={() => setEditing("new")}>
          <Plus size={15} />
          Add Product
        </button>
      </section>
      {notice && (
        <div className="admin-notice" role="status">
          <Check size={15} />
          {notice}
          <button aria-label="Dismiss notification" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
      {(error || query.error) && (
        <div className="admin-error" role="alert">
          {error || query.error?.message}
          <button onClick={() => void query.refetch()}>Retry</button>
        </div>
      )}
      <section className="admin-card admin-management">
        <div className="admin-tabs" role="tablist" aria-label="Products filters">
          {["All", ...productCategories].map((c) => (
            <button key={c} role="tab" aria-selected={tab === c} onClick={() => setTab(c)}>
              {c === "All" ? "All Products" : c}
              <span>
                (
                {
                  products.filter(
                    (p) => c === "All" || p.tags.includes(c as ProductInput["category"]),
                  ).length
                }
                )
              </span>
            </button>
          ))}
        </div>
        <div className="admin-toolbar">
          <label className="admin-table-search">
            <Search size={15} />
            <input
              aria-label="Search products"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["All", "Active", "Inactive"].map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Status" : s}
              </option>
            ))}
          </select>
        </div>
        <div className="admin-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td>
                    <img className="admin-thumb" src={p.primary_image_url} alt="" />
                  </td>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>{money(p.price)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <button
                      disabled={pending}
                      className={`admin-switch ${p.active ? "on" : ""}`}
                      role="switch"
                      aria-checked={p.active}
                      aria-label={`${p.name} active`}
                      onClick={() => void change(p, p.active ? "deactivate" : "activate")}
                    >
                      <span />
                    </button>
                  </td>
                  <td>
                    <button
                      className="admin-icon-button"
                      aria-label={`Edit ${p.name}`}
                      onClick={() => setEditing(p)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="admin-icon-button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => setDeleting(p)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && (
          <div className="admin-empty">
            {query.isPending
              ? "Loading products…"
              : query.isError
                ? "Products are temporarily unavailable."
                : "No products match your filters."}
          </div>
        )}
        <div className="admin-table-footer">
          Live product catalog<span>Changes sync with your storefront</span>
        </div>
      </section>
      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          close={() => setEditing(null)}
          saved={(m) => void refresh(m)}
        />
      )}
      {deleting && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !pending) setDeleting(null);
          }}
        >
          <DialogContent className="voix-admin admin-modal">
            <DialogHeader>
              <DialogTitle>Delete product?</DialogTitle>
              <DialogDescription>
                {deleting.name} will be archived and removed from the storefront. Its record and
                images will be retained for recovery.
              </DialogDescription>
            </DialogHeader>
            <button
              className="admin-primary"
              disabled={pending}
              onClick={() => void change(deleting, "archive")}
            >
              {pending ? "Archiving…" : "Archive product"}
            </button>
            <button disabled={pending} onClick={() => setDeleting(null)}>
              Cancel
            </button>
            {error && (
              <p role="alert" className="admin-error">
                {error}
              </p>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
