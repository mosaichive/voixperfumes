import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Search, Download, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { saveStoreEntry, saveStoreSettings, updateStoreOrder, testStoreSms, uploadComingSoonImage } from "@/lib/commerce/api";
import type { StoreEntry, StoreOrder } from "@/lib/commerce/model";
import { salesMetrics } from "@/lib/commerce/model";
import { useAdminData } from "./AdminState";
import { labels, sections, categories, money } from "./data";
import { SalesChart, Status, CardHeading } from "./Dashboard";
import { testimonyRecordId } from "@/lib/testimonials/model";
import { UberConnection, UberOrderDelivery } from "./UberDelivery";
function csv(name: string, rows: string[][]) {
  const url = URL.createObjectURL(
    new Blob(
      [
        rows
          .map((r) =>
            r.map((c) => '"' + c.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"').join(","),
          )
          .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
export function ManagementPage({
  section,
  initialQuery,
}: {
  section: string;
  initialQuery: string;
}) {
  const { data, refresh } = useAdminData();
  const [query, setQuery] = useState(initialQuery),
    [status, setStatus] = useState("All"),
    [range, setRange] = useState("Last 30 Days"),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [imageUploading, setImageUploading] = useState(false),
    [imagePreview, setImagePreview] = useState<string | null>(null),
    [imageGallery, setImageGallery] = useState<string[]>(data.settings.comingSoonImages?.length ? data.settings.comingSoonImages : [data.settings.comingSoonImage]),
    [launchLive, setLaunchLive] = useState(data.settings.siteLive !== false),
    [modal, setModal] = useState<StoreEntry | StoreOrder | "new" | null>(null),
    [marketingTab, setMarketingTab] = useState("marketing");
  const effective = section === "marketing" ? marketingTab : section;
  const title = labels[sections.indexOf(section as any)] ?? section;
  const matches = (s: string) => s.toLowerCase().includes(query.toLowerCase());
  const orders = data.orders.filter(
    (o) =>
      matches(`${o.reference} ${o.customer} ${o.email}`) &&
      (status === "All" || o.status === status),
  );
  const entries = (data.entries[effective] ?? []).filter(
    (e) => e.id !== testimonyRecordId && matches(`${e.name} ${e.detail}`) && (status === "All" || e.status === status),
  );
  const creatable = ["discounts", "content", "pages", "blog", "marketing"].includes(effective);
  const stats = salesMetrics(data.orders, range);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setNotice("");
    try {
      const result = await action();
      await refresh();
      setModal(null);
      const sms = result && typeof result === "object" && "smsMessage" in result ? String(result.smsMessage) : "";
      setNotice(`Saved to the live store. ${sms}`.trim());
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Save failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const entry = modal && modal !== "new" && "section" in modal ? modal : null;
    void run(() =>
      saveStoreEntry({
        data: {
          id: entry?.id,
          version: entry?.version,
          section: effective as any,
          name: String(f.get("name")),
          detail: String(f.get("detail")),
          status: String(f.get("status")) as any,
          data:
            effective === "discounts"
              ? {
                  type: String(f.get("type")) as "percent" | "fixed",
                  value: Number(f.get("value")),
                  minimum: Number(f.get("minimum")),
                  expires: String(f.get("expires")),
                }
              : ["blog", "pages"].includes(effective)
                ? { slug: String(f.get("slug")) }
                : {},
        },
      }),
    );
  }
  return (
    <>
      <section className="admin-page-heading">
        <div>
          <h1>{title}</h1>
          <p>Connected to your live VOIX store.</p>
        </div>
        {creatable && (
          <button className="admin-primary" onClick={() => setModal("new")}>
            <Plus size={15} />
            Create{" "}
            {effective === "marketing"
              ? "campaign draft"
              : effective === "discounts"
                ? "discount"
                : "content"}
          </button>
        )}
        {section === "orders" && (
          <button
            className="admin-primary"
            onClick={() =>
              csv("voix-orders", [
                ["Order", "Customer", "Email", "Total GHS", "Status", "Payment", "Date"],
                ...orders.map((o) => [
                  o.reference,
                  o.customer,
                  o.email,
                  String(o.total),
                  o.status,
                  o.payment_status,
                  o.date,
                ]),
              ])
            }
          >
            <Download size={15} />
            Export
          </button>
        )}
      </section>
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}
      {section === "settings" ? (
        <section className="admin-card admin-settings">
          <div>
            <h2>Store settings</h2>
            <p>These settings control the storefront and checkout.</p>
          </div>
          <form
            key={data.settingsVersion}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run(() =>
                saveStoreSettings({
                  data: {
                    version: data.settingsVersion,
                    value: {
                      name: String(f.get("name")),
                      email: String(f.get("email")),
                      currency: "GHS",
                      phone: String(f.get("phone")),
                      announcement: String(f.get("announcement")),
                      shippingFee: f.get("shipping") === "" ? null : Number(f.get("shipping")),
                      uberPickupAddress: String(f.get("uberPickupAddress")),
                      uberPickupCity: String(f.get("uberPickupCity")),
                      uberPickupRegion: String(f.get("uberPickupRegion")),
                      uberPickupPhone: String(f.get("uberPickupPhone")),
                      siteLive: launchLive,
                      comingSoonTitle: String(f.get("comingSoonTitle")),
                      comingSoonMessage: String(f.get("comingSoonMessage")),
                      comingSoonImage: String(f.get("comingSoonImage")),
                      comingSoonImages: JSON.parse(String(f.get("comingSoonImages") || "[]")),
                    },
                  },
                }),
              );
            }}
          >
            <label>
              Store name
              <input name="name" defaultValue={data.settings.name} required />
            </label>
            <label>
              Contact email
              <input name="email" type="email" defaultValue={data.settings.email} required />
            </label>
            <label>
              Phone / WhatsApp
              <input name="phone" defaultValue={data.settings.phone} required />
            </label>
            <label>
              Announcement
              <input
                name="announcement"
                maxLength={180}
                defaultValue={data.settings.announcement}
              />
            </label>
            <label>
              Ghana shipping fee (GHS)
              <input
                name="shipping"
                type="number"
                min="0"
                max="10000"
                step="0.01"
                defaultValue={data.settings.shippingFee ?? ""}
              />
              <small>Leave blank to quote shipping individually. Pickup is free.</small>
            </label>
            <p>Currency: GHS · Timezone: Africa/Accra</p>
            <h2>Website visibility</h2>
            <div className="admin-visibility-control">
              <div><strong>{launchLive ? "LIVE" : "COMING SOON"}</strong><small>{launchLive ? "The normal VOIX storefront is visible to customers." : "Visitors see the Coming Soon page while you prepare to launch."}</small></div>
              <label className="admin-switch"><input name="siteLive" type="checkbox" checked={launchLive} onChange={(e) => { if (e.target.checked && !window.confirm("Make the VOIX storefront live for customers?")) return; setLaunchLive(e.target.checked); }} /><span /></label>
            </div>
            <label>Coming-soon title<input name="comingSoonTitle" defaultValue={data.settings.comingSoonTitle} maxLength={120} required /></label>
            <label>Coming-soon message<textarea name="comingSoonMessage" defaultValue={data.settings.comingSoonMessage} maxLength={500} required /></label>
            <label>Coming-soon image
              <input type="hidden" name="comingSoonImage" value={imagePreview ?? data.settings.comingSoonImage} readOnly />
              <input type="hidden" name="comingSoonImages" value={JSON.stringify(imageGallery)} readOnly />
              <span className="admin-image-uploader">
                <span className="admin-image-gallery">{imageGallery.map((url, index) => <span key={url}><img src={url} alt={`Coming Soon slide ${index + 1}`} /><button type="button" onClick={() => setImageGallery((items) => items.filter((_, i) => i !== index))}>Remove</button></span>)}</span>
                <span><strong>{imageUploading ? "Uploading…" : "Add images"}</strong><small>JPG, PNG or WebP · max 5 MB each</small><input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={imageUploading} onChange={async (e) => { const files = Array.from(e.target.files ?? []); if (!files.length) return; if (files.some((file) => file.size > 5 * 1024 * 1024)) { setNotice("Each image must be smaller than 5 MB."); return; } try { setImageUploading(true); const urls: string[] = []; for (const file of files) { const reader = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(file); }); const result = await uploadComingSoonImage({ data: { name: file.name, type: file.type, data: reader } }); urls.push(result.url); } setImageGallery((items) => [...items, ...urls].slice(0, 12)); setImagePreview(urls[0] ?? null); setNotice("Images uploaded. Save settings to publish the gallery."); } catch (error) { setNotice(error instanceof Error ? error.message : "Image upload failed."); } finally { setImageUploading(false); e.currentTarget.value = ""; } }} /></span>
              </span>
            </label>
            <h2>Uber pickup location</h2>
            <label>Store pickup address<input name="uberPickupAddress" defaultValue={data.settings.uberPickupAddress} maxLength={250} required /></label>
            <label>Pickup city<input name="uberPickupCity" defaultValue={data.settings.uberPickupCity} maxLength={100} required /></label>
            <label>Pickup region<input name="uberPickupRegion" defaultValue={data.settings.uberPickupRegion} maxLength={100} required /></label>
            <label>Pickup phone<input name="uberPickupPhone" defaultValue={data.settings.uberPickupPhone} type="tel" required /></label>
            <button disabled={busy} className="admin-primary">
              {busy ? "Saving…" : "Save settings"}
            </button>
          </form>
          <UberConnection />
          <form onSubmit={async (e) => {
            e.preventDefault();
            const phone = String(new FormData(e.currentTarget).get("test_phone"));
            setBusy(true); setNotice("");
            try { const result = await testStoreSms({ data: { phone } }); setNotice(result.message); }
            catch (error) { setNotice(error instanceof Error ? error.message : "SMS test failed."); }
            finally { setBusy(false); }
          }}>
            <h2>SMS sandbox test</h2>
            <p>Send a test to a number registered in the Africa’s Talking simulator. No real SMS or order is created.</p>
            <label>Simulator phone number<input name="test_phone" type="tel" placeholder="+233…" pattern="\+[1-9][0-9]{7,14}" required /></label>
            <button disabled={busy} className="admin-primary">Send sandbox test SMS</button>
          </form>
        </section>
      ) : section === "analytics" ? (
        <>
          <div className="admin-kpis">
            {[
              ["Paid revenue", money(stats.revenue)],
              ["Orders", stats.orders],
              ["Customers", stats.customers],
              ["Average paid order", money(stats.average)],
            ].map(([k, v]) => (
              <div key={k} className="admin-card admin-stat">
                <p>{k}</p>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <SalesChart range={range} setRange={setRange} />
        </>
      ) : section === "team-access" ? (
        <section className="admin-card admin-access">
          <h2>Super Admin</h2>
          <Status value="Active" />
          <p>Access is enforced by the server using your existing administrator account.</p>
          <p>
            Additional team accounts require an identity-provider setup. No demo users or simulated
            invitations are shown.
          </p>
        </section>
      ) : section === "system-logs" ? (
        <section className="admin-card">
          <CardHeading title="Live store activity" />
          <ul className="admin-activity">
            {data.activity.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          {!data.activity.length && <p>No activity yet.</p>}
        </section>
      ) : (
        <section className="admin-card admin-management">
          {section === "marketing" && (
            <>
              <div className="admin-tabs">
                {[
                  ["marketing", "Campaign drafts"],
                  ["subscribers", "Subscribers"],
                  ["messages", "Contact messages"],
                ].map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => {
                      setMarketingTab(v!);
                      setStatus("All");
                    }}
                    aria-pressed={effective === v}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <p className="admin-muted p-4">
                Signups and messages arrive here automatically. Campaign delivery needs an email
                provider; saving a campaign does not send email.
              </p>
            </>
          )}
          <div className="admin-toolbar">
            <label className="admin-table-search">
              <Search size={15} />
              <input
                aria-label="Search records"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search records…"
              />
            </label>
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {[
                "All",
                ...(section === "orders"
                  ? ["Pending", "Processing", "Shipped", "Completed", "Cancelled"]
                  : effective === "reviews"
                    ? ["Pending", "Approved", "Rejected"]
                    : [
                        "Draft",
                        "Published",
                        "Active",
                        "Paused",
                        "Subscribed",
                        "Unsubscribed",
                        "New",
                        "Resolved",
                      ]),
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="admin-table-scroll">
            <table>
              {section === "orders" ? (
                <>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th>Date</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td>{o.reference}</td>
                        <td>{o.customer}</td>
                        <td>
                          {money(o.total)}
                          {o.shipping === null && <small> + shipping quote</small>}
                        </td>
                        <td>
                          <Status value={o.status} />
                        </td>
                        <td>
                          <Status value={o.payment_status} />
                        </td>
                        <td>{o.date}</td>
                        <td>
                          <button aria-label={`Manage ${o.reference}`} onClick={() => setModal(o)}>
                            <Pencil size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              ) : section === "customers" ? (
                <>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Orders</th>
                      <th>Paid total</th>
                      <th>Since</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.customers
                      .filter((c) => matches(c.name + c.email))
                      .map((c) => (
                        <tr key={c.id}>
                          <td>{c.name}</td>
                          <td>{c.email}</td>
                          <td>{c.orders}</td>
                          <td>{money(c.spent)}</td>
                          <td>{c.date}</td>
                        </tr>
                      ))}
                  </tbody>
                </>
              ) : section === "collections" ? (
                <>
                  <thead>
                    <tr>
                      <th>Collection</th>
                      <th>Live products</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.filter(matches).map((c) => (
                      <tr key={c}>
                        <td>{c}</td>
                        <td>{data.products.filter((p) => p.category === c && p.active).length}</td>
                        <td>
                          <Link
                            to="/admin/$section"
                            params={{ section: "products" }}
                            search={{ q: c }}
                          >
                            Manage products →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              ) : (
                <>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Details</th>
                      <th>Status</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((e) => (
                      <tr key={e.id}>
                        <td>
                          {e.name}
                          {e.data.slug && (
                            <a
                              className="block text-xs"
                              href={`/${e.section === "blog" ? "journal" : "pages"}/${e.data.slug}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              View page →
                            </a>
                          )}
                        </td>
                        <td style={{ maxWidth: 440, whiteSpace: "pre-wrap" }}>
                          {e.detail.slice(0, 300)}
                          {e.data.reviewer && (
                            <small className="block">
                              {e.data.reviewer} · {e.data.rating ? `${e.data.rating}/5 · ` : ""}
                              {e.data.email}
                            </small>
                          )}
                        </td>
                        <td>
                          <Status value={e.status} />
                        </td>
                        <td>
                          {["reviews", "subscribers", "messages"].includes(effective) ? (
                            <select
                              disabled={busy}
                              aria-label={`Status for ${e.name}`}
                              value={e.status}
                              onChange={(event) =>
                                void run(() =>
                                  saveStoreEntry({
                                    data: {
                                      id: e.id,
                                      version: e.version,
                                      section: effective as any,
                                      name: e.name,
                                      detail: e.detail,
                                      data: {},
                                      status: event.target.value as any,
                                    },
                                  }),
                                )
                              }
                            >
                              {(effective === "reviews"
                                ? ["Pending", "Approved", "Rejected"]
                                : effective === "messages"
                                  ? ["New", "Resolved"]
                                  : ["Subscribed", "Unsubscribed"]
                              ).map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          ) : (
                            <button aria-label={`Edit ${e.name}`} onClick={() => setModal(e)}>
                              <Pencil size={15} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>
          </div>
          {(section === "orders"
            ? !orders.length
            : section === "customers"
              ? !data.customers.length
              : section === "collections"
                ? false
                : !entries.length) && (
            <div className="admin-empty">
              No records yet. Real storefront activity will appear here.
            </div>
          )}
          <div className="admin-table-footer">
            Live Supabase data<span>Refreshes every 15 seconds</span>
          </div>
        </section>
      )}
      {modal && (
        <Dialog
          open
          onOpenChange={(o) => {
            if (!o && !busy) setModal(null);
          }}
        >
          <DialogContent className="voix-admin admin-modal max-h-[90vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>
                {modal !== "new" && "reference" in modal
                  ? `Order ${modal.reference}`
                  : modal === "new"
                    ? "Create record"
                    : "Edit record"}
              </DialogTitle>
              <DialogDescription>Changes are saved to the live store.</DialogDescription>
            </DialogHeader>
            {modal !== "new" && "reference" in modal ? (
              <>
                <p>
                  {modal.customer} · {modal.email}
                </p>
                <p>
                  {Object.values(modal.address)
                    .filter((v) => typeof v === "string")
                    .join(", ")}
                </p>
                <p>{modal.note}</p>
                <UberOrderDelivery order={modal} refresh={refresh} />
                {modal.items.map((i, index) => (
                  <p key={index}>
                    {i.name} {i.shade_name ?? ""} {i.size_label} × {i.quantity} · {money(i.unit_price)}
                  </p>
                ))}
                <form
                  className="admin-edit-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void run(() =>
                      updateStoreOrder({
                        data: {
                          id: modal.id,
                          version: modal.version,
                          status: String(f.get("status")) as any,
                          payment: String(f.get("payment")) as any,
                          ...(f.get("shipping") !== null && f.get("shipping") !== ""
                            ? { shipping: Number(f.get("shipping")) }
                            : {}),
                        },
                      }),
                    );
                  }}
                >
                  <label>
                    Status
                    <select name="status" defaultValue={modal.status}>
                      {["Pending", "Processing", "Shipped", "Completed", "Cancelled"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Payment record
                    <select name="payment" defaultValue={modal.payment_status}>
                      {["Unpaid", "Paid", "Refunded"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  {modal.mode === "ship" && modal.payment_status === "Unpaid" && (
                    <label>
                      Shipping quote (GHS)
                      <input
                        name="shipping"
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={modal.shipping ?? ""}
                      />
                    </label>
                  )}
                  <p>
                    Mark Paid only after verifying receipt of payment. Refunded records a refund
                    already made; it does not transfer money. Processing reserves inventory;
                    cancelling releases it.
                  </p>
                  <button disabled={busy} className="admin-primary">
                    Save order
                  </button>
                </form>
              </>
            ) : (
              <form className="admin-edit-form" onSubmit={save}>
                <label>
                  {effective === "discounts" ? "Coupon code" : "Title"}
                  <input
                    name="name"
                    required
                    maxLength={180}
                    defaultValue={modal === "new" ? "" : modal.name}
                  />
                </label>
                {["blog", "pages"].includes(effective) && (
                  <label>
                    URL slug
                    <input
                      name="slug"
                      required
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      defaultValue={modal === "new" ? "" : modal.data.slug}
                    />
                  </label>
                )}
                <label>
                  {effective === "content" ? "Storefront notice text" : "Content / details"}
                  <textarea
                    name="detail"
                    rows={6}
                    maxLength={20000}
                    defaultValue={modal === "new" ? "" : modal.detail}
                  />
                </label>
                {effective === "discounts" && (
                  <>
                    <label>
                      Type
                      <select
                        name="type"
                        defaultValue={modal === "new" ? "percent" : modal.data.type}
                      >
                        <option value="percent">Percentage</option>
                        <option value="fixed">Fixed GHS</option>
                      </select>
                    </label>
                    <label>
                      Discount value
                      <input
                        name="value"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        defaultValue={modal === "new" ? "" : modal.data.value}
                      />
                    </label>
                    <label>
                      Minimum subtotal
                      <input
                        name="minimum"
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={modal === "new" ? 0 : (modal.data.minimum ?? 0)}
                      />
                    </label>
                    <label>
                      Expiry date
                      <input
                        name="expires"
                        type="date"
                        defaultValue={modal === "new" ? "" : modal.data.expires}
                      />
                    </label>
                  </>
                )}
                <label>
                  Status
                  <select name="status" defaultValue={modal === "new" ? "Draft" : modal.status}>
                    {(effective === "marketing"
                      ? ["Draft", "Paused"]
                      : effective === "discounts"
                        ? ["Draft", "Active", "Paused"]
                        : ["Draft", "Published", "Paused"]
                    ).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                {effective === "content" && (
                  <p>Published notices appear above the storefront footer.</p>
                )}
                <button disabled={busy} className="admin-primary">
                  {busy ? "Saving…" : "Save"}
                </button>
              </form>
            )}
            {notice && <p role="status">{notice}</p>}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
