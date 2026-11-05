import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { AlertCircle, ChevronDown, Lock, MapPin, Store, Truck } from "lucide-react";
import { AnnouncementBar, Navbar, Footer, Strip } from "@/components/site/Chrome";
import { useCommerce, ghs } from "@/components/site/StorefrontCommerce";
import { cartKey } from "@/lib/products/cart";
import { submitStoreOrder, checkStoreCoupon, getCheckoutUberQuote } from "@/lib/commerce/api";
import { usableUberQuote, type CheckoutUberQuote } from "@/lib/commerce/delivery";
import { useStorePublic } from "@/lib/commerce/queries";
import { stripC } from "@/components/site/data";
import "@/components/site/checkout.css";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Secure Checkout — VOIX" },
      { name: "description", content: "Complete your VOIX fragrance order securely." },
      { property: "og:title", content: "Secure Checkout — VOIX" },
      { property: "og:description", content: "Complete your VOIX fragrance order securely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const countries = [
  "Ghana",
  "Nigeria",
  "Côte d'Ivoire",
  "Togo",
  "Burkina Faso",
  "South Africa",
  "Kenya",
  "United Kingdom",
  "United States",
  "Canada",
  "France",
  "Germany",
  "United Arab Emirates",
  "Other",
];
const ghRegions = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
];
// Real VOIX pickup points. Add more entries here as locations open.
const pickups = [
  {
    id: "madina",
    name: "Accra — Madina",
    address: "Ontario Street, Madina-Accra",
    phone: "+233 (0) 54 490 9011",
  },
];

type Address = Record<
  "country" | "first" | "last" | "address" | "apt" | "city" | "region" | "postal" | "phone",
  string
>;
const blank: Address = {
  country: "Ghana",
  first: "",
  last: "",
  address: "",
  apt: "",
  city: "",
  region: "",
  postal: "",
  phone: "",
};

/** One place for the totals so the summary and the button always agree. */
export function checkoutTotals(subtotal: number, shipping: number | null, discount = 0) {
  return {
    subtotal,
    discount,
    shipping: shipping ?? 0,
    total: Math.max(0, subtotal - discount) + (shipping ?? 0),
  };
}

const field = "ck-field";

function AddressFields({
  v,
  set,
  prefix,
}: {
  v: Address;
  set: (a: Address) => void;
  prefix: string;
}) {
  const [apt, setApt] = useState(!!v.apt);
  const on = (k: keyof Address) => (e: { target: { value: string } }) =>
    set({ ...v, [k]: e.target.value });
  return (
    <div className="space-y-3">
      <label className="ck-select-label">
        Country/Region
        <select
          aria-label="Country/Region"
          value={v.country}
          onChange={(e) => set({ ...v, country: e.target.value, region: "" })}
          className={field}
        >
          {countries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          aria-label="First name"
          placeholder="First name"
          value={v.first}
          onChange={on("first")}
          className={field}
        />
        <input
          aria-label="Last name"
          placeholder="Last name"
          value={v.last}
          onChange={on("last")}
          className={field}
        />
      </div>
      <input
        aria-label="Address"
        placeholder="Address"
        value={v.address}
        onChange={on("address")}
        className={field}
      />
      {apt ? (
        <input
          id={`${prefix}-apt`}
          aria-label="Apartment, suite, etc."
          placeholder="Apartment, suite, etc."
          value={v.apt}
          onChange={on("apt")}
          className={field}
        />
      ) : (
        <button
          type="button"
          onClick={() => setApt(true)}
          className="text-[13px] text-gold hover:text-foreground"
        >
          + Add apartment, suite, etc.
        </button>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          aria-label="City"
          placeholder="City"
          value={v.city}
          onChange={on("city")}
          className={field}
        />
        {v.country === "Ghana" ? (
          <select aria-label="Region" value={v.region} onChange={on("region")} className={field}>
            <option value="">Select a region</option>
            {ghRegions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        ) : (
          <input
            aria-label="Region"
            placeholder="Region / State"
            value={v.region}
            onChange={on("region")}
            className={field}
          />
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          aria-label="Postal code (optional)"
          placeholder="Postal code (optional)"
          value={v.postal}
          onChange={on("postal")}
          className={field}
        />
        <input
          aria-label="Phone"
          type="tel"
          placeholder="Phone"
          value={v.phone}
          onChange={on("phone")}
          className={field}
        />
      </div>
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="ck-fade ck-section">
      <h2 className="eyebrow flex gap-4 !text-[12px] text-foreground">
        <span className="-ml-1 w-4 text-muted-foreground">{n}.</span>
        {title}
      </h2>
      <div className="ml-1 mt-5 border-l border-line pl-6">{children}</div>
    </section>
  );
}

function addressErrors(a: Address, label: string) {
  const e: string[] = [];
  if (!a.first.trim()) e.push(`${label}: first name is required.`);
  if (!a.last.trim()) e.push(`${label}: last name is required.`);
  if (!a.address.trim()) e.push(`${label}: address is required.`);
  if (!a.city.trim()) e.push(`${label}: city is required.`);
  if (!a.region.trim()) e.push(`${label}: please select a region.`);
  if (!a.phone.trim()) e.push(`${label}: phone is required.`);
  return e;
}

function CheckoutPage() {
  const { lines, ready, openBag } = useCommerce();
  const { data: store } = useStorePublic();
  const requestKey = useRef<string>("");
  const [receipt, setReceipt] = useState("");
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const selection = JSON.stringify(
    lines.map((i) => ({
      product_id: i.product_id,
      variant_id: i.variant_id,
      quantity: i.quantity,
      price: i.unit_price,
    })),
  );
  useEffect(() => {
    setDiscount(0);
    setAppliedCoupon("");
    setCouponMessage("");
  }, [selection]);
  const [couponOpen, setCouponOpen] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [mode, setMode] = useState<"ship" | "pickup">("ship");
  const [delivery, setDelivery] = useState<"standard" | "uber">("standard");
  const requestUberQuote = useServerFn(getCheckoutUberQuote);
  const [uberQuote, setUberQuote] = useState<CheckoutUberQuote | null>(null);
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quoteBusy, setQuoteBusy] = useState(false);
  const quoteRequest = useRef(0);
  const [email, setEmail] = useState("");
  const [ship, setShip] = useState(blank);
  const [bill, setBill] = useState(blank);
  const [same, setSame] = useState(true);
  const [pickup, setPickup] = useState(pickups.length === 1 ? (pickups[0]?.id ?? "") : "");
  const [note, setNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const quoteAddress = JSON.stringify(ship);
  useEffect(() => {
    quoteRequest.current += 1;
    setUberQuote(null);
    setQuoteMessage("");
    setQuoteBusy(false);
  }, [quoteAddress, mode, delivery]);
  useEffect(() => {
    if (!uberQuote?.expires) return;
    const expire = () => { setUberQuote(null); setQuoteMessage("Your Uber quote expired. Check delivery again."); };
    const timer = window.setTimeout(expire, Math.max(0, Date.parse(uberQuote.expires) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [uberQuote]);

  async function checkUberDelivery() {
    const validation = addressErrors(ship, "Shipping address");
    if (validation.length) { setQuoteMessage(validation.join(" ")); return; }
    const id = ++quoteRequest.current;
    setQuoteBusy(true);
    setUberQuote(null);
    setQuoteMessage("");
    try {
      const result = await requestUberQuote({ data: { ...ship, apartment: ship.apt } });
      if (id !== quoteRequest.current) return;
      if (!usableUberQuote(result.quote)) {
        setQuoteMessage(result.error ?? "Uber delivery is currently unavailable for this address.");
        return;
      }
      setUberQuote(result.quote);
    } catch {
      if (id === quoteRequest.current) setQuoteMessage("Uber delivery is currently unavailable for this address.");
    } finally {
      if (id === quoteRequest.current) setQuoteBusy(false);
    }
  }

  const t = checkoutTotals(
    lines.reduce((n, i) => n + i.quantity * i.unit_price, 0),
    mode === "pickup" ? 0 : delivery === "uber" ? (uberQuote?.fee ?? null) : ship.country === "Ghana" ? (store?.settings.shippingFee ?? null) : null,
    discount,
  );
  const place = pickups.find((p) => p.id === pickup);

  async function submit() {
    const e: string[] = [];
    if (mode === "ship" && delivery === "uber") e.push("Uber ordering is not available yet. Choose Standard Delivery or Pickup.");
    if (!/^\S+@\S+\.\S+$/.test(email))
      e.push(email ? "Please enter a valid email address." : "Email address is required.");
    if (mode === "ship") {
      e.push(...addressErrors(ship, "Shipping address"));
      if (!same) e.push(...addressErrors(bill, "Billing address"));
    } else {
      if (!place) e.push("Please select a pickup location.");
      e.push(...addressErrors(bill, "Billing address"));
    }
    setErrors(e);
    setMsg("");
    if (e.length) {
      setTimeout(
        () => alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
        0,
      );
      return;
    }
    setBusy(true);
    try {
      if (!requestKey.current) requestKey.current = crypto.randomUUID();
      const address = mode === "ship" ? ship : bill;
      const result = await submitStoreOrder({
        data: {
          request_key: requestKey.current,
          email,
          mode,
          delivery: mode === "pickup" ? "standard" : delivery,
          address: { ...address, apartment: address.apt },
          billing: {
            ...(mode === "ship" && same ? ship : bill),
            apartment: (mode === "ship" && same ? ship : bill).apt,
          },
          items: lines.map(({ product_id, variant_id, quantity }) => ({
            product_id,
            variant_id,
            quantity,
          })),
          note: note ?? "",
          coupon: appliedCoupon,
          expected_total: t.total,
        },
      });
      setReceipt(result.reference);
      if (result.paymentUrl) {
        window.location.assign(result.paymentUrl);
        return;
      }
      setMsg(
        `Order request ${result.reference} received. Payment is not yet collected.${result.shipping === null ? " Delivery charges will be confirmed by VOIX." : ""} ${result.paymentMessage || "Our team will contact you to arrange payment and fulfilment."}`,
      );
    } catch (error) {
      setErrors([
        error instanceof Error ? error.message : "Your order could not be saved. Please try again.",
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AnnouncementBar message="✦ Award-winning perfumery" />
      <Navbar />
      <main className="checkout-page">
        <div className="ck-heading text-center">
          <p className="eyebrow !text-[10px] text-gold">VOIX</p>
          <h1 className="mt-3 text-[clamp(32px,3vw,44px)]">Secure checkout</h1>
          <span className="mx-auto mt-4 block h-10 w-px bg-gold" />
          <p className="mt-4 font-serif text-lg italic text-muted-foreground">
            Be felt before you are seen. Remembered after you're gone.
          </p>
        </div>
        <div className="ck-container">
          {!ready ? (
            <p className="py-20 text-center text-sm text-muted-foreground">Loading your cart…</p>
          ) : !lines.length ? (
            <div className="flex flex-col items-center gap-6 py-16 text-center">
              <p className="font-serif text-4xl">Your cart is empty.</p>
              <Link to="/shop" className="btn btn-outline-dark">
                Explore the collection
              </Link>
            </div>
          ) : (
            <>
              {errors.length > 0 && (
                <div
                  ref={alertRef}
                  role="alert"
                  className="ck-alert mb-10 flex gap-3 border border-destructive/40 bg-destructive/5 p-5 text-sm"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <div>
                    <p className="font-medium">Please fix the following error before continuing</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4">
                      {errors.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <button type="button" onClick={openBag} className="ck-return">
                ← Return to cart
              </button>
              <div className="ck-columns">
                <div className="ck-sections">
                  <Section n={1} title="Contact information">
                    <input
                      type="email"
                      aria-label="Email address"
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={field}
                    />
                    <p className="mt-3 text-[13px] text-muted-foreground">
                      You are currently checking out as a guest.
                    </p>
                  </Section>
                  <Section n={2} title="Delivery">
                    <div
                      role="radiogroup"
                      aria-label="Delivery method"
                      className="ck-delivery-options grid grid-cols-2 gap-1 p-1"
                    >
                      {(
                        [
                          ["ship", "Ship", Truck],
                          ["pickup", "Pickup", Store],
                        ] as const
                      ).map(([k, l, Icon]) => (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={mode === k}
                          onClick={() => setMode(k)}
                          className={`ck-delivery flex items-center justify-center gap-3 transition-colors ${mode === k ? "border-2 border-foreground bg-paper text-foreground" : "text-muted-foreground"}`}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.4} />
                          {l}
                        </button>
                      ))}
                    </div>
                  </Section>
                  {mode === "ship" ? (
                    <div key="ship" className="ck-sections">
                      <Section n={3} title="Shipping address">
                        <AddressFields v={ship} set={setShip} prefix="ship" />
                        <label className="mt-5 flex items-center gap-3 text-[13px]">
                          <input
                            type="checkbox"
                            checked={same}
                            onChange={(e) => setSame(e.target.checked)}
                            className="accent-[var(--ink)]"
                          />
                          Use same address for billing
                        </label>
                        {!same && (
                          <div className="mt-8">
                            <p className="eyebrow mb-4 !text-[11px]">Billing address</p>
                            <AddressFields v={bill} set={setBill} prefix="bill" />
                          </div>
                        )}
                      </Section>
                      <Section n={4} title="Shipping options">
                        <div role="radiogroup" aria-label="Shipping provider" className="mb-4 grid gap-3 sm:grid-cols-2">
                          {([['standard', 'Standard Delivery'], ['uber', 'Uber Direct Delivery']] as const).map(([value, label]) => (
                            <Button key={value} variant="outline" type="button" role="radio" aria-checked={delivery === value} onClick={() => setDelivery(value)} className={`h-auto min-h-12 whitespace-normal rounded-none px-3 py-3 ${delivery === value ? 'border-foreground bg-paper' : 'border-line'}`}>
                              <Truck aria-hidden="true" />{label}
                            </Button>
                          ))}
                        </div>
                        {delivery === "standard" ? <div className="flex min-h-[80px] items-center gap-4 border-2 border-foreground bg-paper px-5">
                          <span className="h-3.5 w-3.5 bg-foreground" />
                          <div className="flex-1">
                            <p className="text-[15px]">Local Shipping</p>
                            <p className="text-[13px] text-muted-foreground">
                              {ship.country === "Ghana"
                                ? "Delivery within Ghana"
                                : `Delivery to ${ship.country}`}
                            </p>
                          </div>
                          <span className="text-[13px] text-muted-foreground">
                            {store?.settings.shippingFee != null && ship.country === "Ghana"
                              ? ghs(store.settings.shippingFee)
                              : "Confirmed with your order"}
                          </span>
                        </div> : <div className="space-y-4 border border-line p-5 text-sm" aria-live="polite">
                          {uberQuote ? <div className="flex flex-wrap justify-between gap-3"><span>Uber Direct Delivery</span><span>{ghs(uberQuote.fee)}</span>{uberQuote.eta ? <p className="w-full text-muted-foreground">Estimated arrival: {new Date(uberQuote.eta).toLocaleString()}</p> : uberQuote.minutes != null ? <p className="w-full text-muted-foreground">Estimated delivery: {uberQuote.minutes} minutes</p> : null}</div> : <p className="text-muted-foreground">{quoteMessage || "Enter your shipping address to check Uber delivery availability."}</p>}
                          <Button variant="outline" type="button" disabled={quoteBusy} onClick={() => void checkUberDelivery()} className="rounded-none"><Truck aria-hidden="true" />{quoteBusy ? "Checking delivery…" : "Check Uber delivery"}</Button>
                          <p className="text-muted-foreground">Uber ordering is not available yet. Choose Standard Delivery or Pickup to place your order.</p>
                        </div>}
                      </Section>
                    </div>
                  ) : (
                    <div key="pickup" className="ck-sections">
                      <Section n={3} title="Pickup locations">
                        <div
                          role="radiogroup"
                          aria-label="Pickup location"
                          className="border border-line bg-paper"
                        >
                          {pickups.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              role="radio"
                              aria-checked={pickup === p.id}
                              onClick={() => setPickup(p.id)}
                              className={`flex w-full items-start gap-4 border-b border-line p-5 text-left last:border-b-0 ${pickup === p.id ? "outline outline-2 -outline-offset-2 outline-foreground" : ""}`}
                            >
                              <span
                                className={`mt-1 h-3.5 w-3.5 border border-foreground ${pickup === p.id ? "bg-foreground" : ""}`}
                              />
                              <span className="flex-1">
                                <span className="block text-[15px]">{p.name}</span>
                                <span className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.4} />
                                  {p.address}
                                </span>
                                <span className="mt-1 block text-[12px] text-muted-foreground">
                                  {p.phone}
                                </span>
                              </span>
                              <span className="eyebrow !text-[11px]">Free</span>
                            </button>
                          ))}
                        </div>
                      </Section>
                      <Section n={4} title="Billing address">
                        <AddressFields v={bill} set={setBill} prefix="pbill" />
                      </Section>
                    </div>
                  )}
                  <Section n={5} title="Payment options">
                    <div className="flex gap-4 border-2 border-foreground bg-paper p-5">
                      <span className="mt-1 h-3.5 w-3.5 shrink-0 bg-foreground" />
                      <div>
                        <p className="text-[15px]">Cards &amp; Mobile Money</p>
                        <p className="mt-2 text-[13px] text-muted-foreground">
                          {store?.paymentReady
                            ? "Paystack TEST MODE: use test payment details only. No real payment is collected; orders remain unpaid and are not fulfilled automatically. Delivery charges must be confirmed before testing."
                            : "Submit your order request. VOIX will contact you to arrange payment. No payment is collected on this page yet."}
                        </p>
                      </div>
                    </div>
                    <label className="mt-6 flex items-center gap-3 text-[13px]">
                      <input
                        type="checkbox"
                        checked={note !== null}
                        onChange={(e) => setNote(e.target.checked ? "" : null)}
                        className="accent-[var(--ink)]"
                      />
                      Add a note to your order
                    </label>
                    <div
                      inert={note === null}
                      className={`ck-acc ${note !== null ? "is-open" : ""}`}
                    >
                      <div>
                        <textarea
                          aria-label="Order note"
                          rows={4}
                          value={note ?? ""}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Notes about your order, e.g. special notes for delivery."
                          className="ck-field mt-4 !h-auto py-3"
                        />
                      </div>
                    </div>
                  </Section>
                  <div className="border-t border-line pt-8">
                    <p className="text-[13px] text-muted-foreground">
                      By proceeding with your purchase you agree to our{" "}
                      <Link to="/faqs" className="text-gold">
                        Terms and Conditions
                      </Link>{" "}
                      and{" "}
                      <Link to="/faqs" className="text-gold">
                        Privacy Policy
                      </Link>
                    </p>
                    {msg && (
                      <p role="status" className="mt-6 border border-line bg-paper p-4 text-sm">
                        {msg}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={busy || !!receipt || !store || (mode === "ship" && delivery === "uber")}
                      onClick={() => void submit()}
                      className="eyebrow mt-6 h-[62px] w-full bg-ink text-cream transition-colors duration-200 hover:bg-gold hover:text-ink disabled:opacity-60"
                    >
                      {busy
                        ? "Processing..."
                        : mode === "ship" && delivery === "uber"
                          ? "Uber ordering not yet available"
                        : receipt
                          ? "Order request received"
                          : store?.paymentReady
                            ? `Continue to payment · ${ghs(t.total)}`
                            : `Request order · ${ghs(t.total)}`}
                    </button>
                    <p className="eyebrow mt-4 flex items-center justify-center gap-2 !text-[9px] text-muted-foreground">
                      <Lock className="h-3 w-3" />
                      {store?.paymentReady
                        ? "Paystack test mode — no real payments"
                        : "No payment is collected until confirmed by VOIX"}
                    </p>
                  </div>
                </div>
                <aside className="ck-summary">
                  <h2 className="font-sans text-xl font-medium">Order summary</h2>
                  <ul className="mt-6 space-y-6">
                    {lines.map((i) => (
                      <li key={cartKey(i)} className="flex gap-4">
                        <div className="relative shrink-0">
                          {i.primary_image ? (
                            <img
                              src={i.primary_image}
                              alt=""
                              className="h-20 w-16 bg-porcelain object-contain"
                            />
                          ) : (
                            <div className="h-20 w-16 bg-porcelain" />
                          )}
                          <span className="absolute -left-2 -top-2 flex h-5 min-w-5 items-center justify-center bg-ink px-1 text-[10px] text-cream">
                            {i.quantity}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-sans text-sm font-medium leading-tight">{i.name}</p>
                          {i.shade_name && <p className="text-[12px]">Shade: {i.shade_name}</p>}{i.size_label && <p className="text-[12px]">Size: {i.size_label}</p>}
                          <p className="text-[12px] text-muted-foreground">{ghs(i.unit_price)}</p>
                          {!i.available && (
                            <p className="text-[12px] text-destructive">
                              Unavailable in this quantity
                            </p>
                          )}
                        </div>
                        <span className="text-[13px]">{ghs(i.quantity * i.unit_price)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="ck-coupon">
                    <button
                      type="button"
                      aria-expanded={couponOpen}
                      aria-controls="checkout-coupon"
                      onClick={() => setCouponOpen(!couponOpen)}
                    >
                      Add coupons
                      <ChevronDown size={16} className={couponOpen ? "rotate-180" : ""} />
                    </button>
                    <div
                      id="checkout-coupon"
                      inert={!couponOpen}
                      className={`ck-acc ${couponOpen ? "is-open" : ""}`}
                    >
                      <div>
                        <div className="ck-coupon-fields">
                          <input
                            aria-label="Coupon code"
                            placeholder="Coupon code"
                            className="ck-field"
                            value={coupon}
                            onChange={(e) => {
                              setCoupon(e.target.value);
                              setDiscount(0);
                              setAppliedCoupon("");
                              setCouponMessage("");
                            }}
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                if (!coupon.trim()) throw new Error("Enter a coupon code.");
                                const result = await checkStoreCoupon({
                                  data: {
                                    code: coupon,
                                    items: lines.map(({ product_id, variant_id, quantity }) => ({
                                      product_id,
                                      variant_id,
                                      quantity,
                                    })),
                                  },
                                });
                                setDiscount(result.discount);
                                setAppliedCoupon(result.code);
                                setCouponMessage(
                                  `${result.code} applied · ${ghs(result.discount)} off`,
                                );
                              } catch (e) {
                                setDiscount(0);
                                setAppliedCoupon("");
                                setCouponMessage(
                                  e instanceof Error ? e.message : "Coupon unavailable.",
                                );
                              }
                            }}
                          >
                            Apply
                          </button>
                        </div>
                        {couponMessage && (
                          <p role="status" className="px-5 pb-4 text-xs">
                            {couponMessage}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <dl className="ck-totals space-y-3 text-sm">
                    <div className="flex justify-between eyebrow !text-[11px]">
                      <dt>Subtotal</dt>
                      <dd>{ghs(t.subtotal)}</dd>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between">
                        <dt>Discount ({appliedCoupon})</dt>
                        <dd>−{ghs(discount)}</dd>
                      </div>
                    )}
                    {mode === "ship" ? (
                      <div>
                        <div className="flex justify-between eyebrow !text-[11px]">
                          <dt>{delivery === "uber" ? "Uber delivery" : "Local shipping"}</dt>
                          <dd className="normal-case tracking-normal text-muted-foreground">
                            {delivery === "uber" ? (uberQuote ? ghs(uberQuote.fee) : "Not quoted") : store?.settings.shippingFee != null && ship.country === "Ghana"
                              ? ghs(store.settings.shippingFee)
                              : "Confirmed with order"}
                          </dd>
                        </div>
                        <p className="eyebrow mt-1 flex items-center gap-1.5 !text-[9px] text-muted-foreground">
                          <Truck className="h-3 w-3" />
                          {ship.country === "Ghana"
                            ? "Delivery within Ghana"
                            : `Delivery to ${ship.country}`}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex justify-between eyebrow !text-[11px]">
                          <dt>Pickup</dt>
                          <dd>Free</dd>
                        </div>
                        {place && (
                          <p className="mt-1 text-[12px] text-muted-foreground">
                            Pickup ({place.name})
                          </p>
                        )}
                      </div>
                    )}
                    <div className="flex items-baseline justify-between border-t border-line pt-4">
                      <dt className="eyebrow !text-[13px] font-medium">Total</dt>
                      <dd className="font-serif text-[28px] text-gold">{ghs(t.total)}</dd>
                    </div>
                  </dl>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
      <Strip images={stripC} expandable />
      <Footer />
    </>
  );
}
