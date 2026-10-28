import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { changeLiveProduct } from "@/lib/products/api";
import {
  productCategories,
  productTypes,
  productTypeLabels,
  type LiveProduct,
  type ProductInput,
} from "@/lib/products/model";
import { productsKey, useProducts } from "@/lib/products/queries";
import { money } from "./data";

import { ProductEditor } from "./ProductEditor";
export function LiveProducts({ initialQuery }: { initialQuery: string }) {
  const query = useProducts(true);
  const client = useQueryClient();
  const [search, setSearch] = useState(initialQuery);
  const [tab, setTab] = useState("All");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");
  const [editing, setEditing] = useState<LiveProduct | "new" | null>(null);
  const [deleting, setDeleting] = useState<LiveProduct | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const products = query.data ?? [];
  const shown = products.filter(
    (p) =>
      (type === "All" || p.product_type === type) &&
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
          <p>Manage your fragrance and room diffuser products. Edit a product and enable Homepage bestseller to feature it on the homepage.</p>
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
            aria-label="Filter product type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="All">All product types</option>
            {productTypes.map((t) => (
              <option key={t} value={t}>
                {productTypeLabels[t]}
              </option>
            ))}
          </select>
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
                <th>Type / Category</th>
                <th>Variants</th>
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
                  <td>{p.name}{p.featured && <small className="block text-[#A97A36]">Homepage bestseller</small>}</td>
                  <td>
                    {productTypeLabels[p.product_type]} / {p.category}
                  </td>
                  <td>{p.has_sizes ? p.variants.filter((v) => v.active).length : "—"}</td>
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
