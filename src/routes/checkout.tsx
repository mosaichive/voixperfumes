import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Navbar, Footer } from "@/components/site/Chrome";
import { useCommerce, ghs } from "@/components/site/StorefrontCommerce";
import { cartKey } from "@/lib/products/cart";
import { quoteCart } from "@/lib/products/api";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — VOIX" },
      { name: "description", content: "Complete your VOIX fragrance order." },
      { property: "og:title", content: "Checkout — VOIX" },
      { property: "og:description", content: "Complete your VOIX fragrance order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const countries = ["Ghana", "Nigeria", "Côte d'Ivoire", "Togo", "South Africa", "United Kingdom", "United States", "Canada", "United Arab Emirates", "Other"];
const input = "mt-2 h-12 w-full border border-line bg-paper px-4 text-sm outline-none focus:border-gold";

function Field({ name, label, type = "text", optional, errors }: { name: string; label: string; type?: string; optional?: boolean; errors: Record<string, string> }) {
  return (
    <label className="block text-[12px]">
      <span className="eyebrow !text-[10px]">{label}{optional && " (optional)"}</span>
      <input name={name} type={type} aria-invalid={!!errors[name]} className={input} />
      {errors[name] && <span className="mt-1 block text-[12px] text-destructive">{errors[name]}</span>}
    </label>
  );
}

function CheckoutPage() {
  const { lines, ready, openBag } = useCommerce();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => window.scrollTo(0, 0), []);
  const subtotal = lines.reduce((n, i) => n + i.quantity * i.unit_price, 0);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const req = ["email", "phone", "first", "last", "street", "city", "region"];
    const next: Record<string, string> = {};
    req.forEach((k) => { if (!String(f.get(k) ?? "").trim()) next[k] = "Required"; });
    const email = String(f.get("email") ?? "");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) next["email"] = "Enter a valid email";
    setErrors(next);
    setMsg("");
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const checked = await quoteCart({ data: lines.map(({ product_id, variant_id, quantity }) => ({ product_id, variant_id, quantity })) });
      const bad = checked.filter((i) => !i.available);
      setMsg(bad.length ? `Not enough stock for: ${bad.map((b) => `${b.name} ${b.size_label}`.trim()).join(", ")}. Please adjust your cart.` : "Online payment is not connected yet. Please contact us to complete your order.");
    } catch {
      setMsg("We couldn't check your order. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="bg-porcelain">
        <div className="wrap py-16">
          {!ready ? (
            <p className="py-20 text-center text-sm text-muted-foreground">Loading your cart…</p>
          ) : !lines.length ? (
            <div className="flex flex-col items-center gap-6 py-24 text-center">
              <p className="font-serif text-4xl">Your cart is empty.</p>
              <Link to="/shop" className="btn btn-outline-dark">Explore the collection</Link>
            </div>
          ) : (
            <>
              <button type="button" onClick={openBag} className="eyebrow !text-[10px] text-gold hover:text-foreground">← Return to cart</button>
              <h1 className="mt-4 text-[clamp(40px,4.5vw,60px)] leading-none">Checkout</h1>
              <div className="mt-12 grid gap-12 lg:grid-cols-[3fr_2fr]">
                <form noValidate onSubmit={submit} className="space-y-10">
                  <fieldset className="space-y-5">
                    <legend className="eyebrow mb-5 text-gold">Contact</legend>
                    <Field name="email" label="Email Address" type="email" errors={errors} />
                    <Field name="phone" label="Phone Number" type="tel" errors={errors} />
                  </fieldset>
                  <fieldset className="space-y-5">
                    <legend className="eyebrow mb-5 text-gold">Delivery Address</legend>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field name="first" label="First Name" errors={errors} />
                      <Field name="last" label="Last Name" errors={errors} />
                    </div>
                    <label className="block">
                      <span className="eyebrow !text-[10px]">Country / Region</span>
                      <select name="country" defaultValue="Ghana" className={input}>{countries.map((c) => <option key={c}>{c}</option>)}</select>
                    </label>
                    <Field name="street" label="Street Address" errors={errors} />
                    <Field name="apt" label="Apartment / Suite" optional errors={errors} />
                    <div className="grid gap-5 sm:grid-cols-3">
                      <Field name="city" label="City" errors={errors} />
                      <Field name="region" label="Region / State" errors={errors} />
                      <Field name="postal" label="Postal Code" optional errors={errors} />
                    </div>
                  </fieldset>
                  {msg && <p role="status" className="border border-line bg-paper p-4 text-sm">{msg}</p>}
                  <button disabled={busy} className="btn btn-gold h-12 w-full">{busy ? "Checking…" : "Continue to payment"}</button>
                </form>
                <aside className="h-fit border border-line bg-paper p-7">
                  <h2 className="eyebrow text-gold">Order Summary</h2>
                  <ul className="mt-6">
                    {lines.map((i) => (
                      <li key={cartKey(i)} className="flex gap-4 border-b border-line py-4">
                        {i.primary_image && <img src={i.primary_image} alt="" className="h-16 w-12 bg-porcelain object-contain" />}
                        <div className="flex-1">
                          <p className="font-serif text-lg leading-tight">{i.name}</p>
                          {i.size_label && <p className="text-[12px]">{i.size_label}</p>}
                          <p className="text-[12px] text-muted-foreground">Qty {i.quantity}</p>
                          {!i.available && <p className="text-[12px] text-destructive">Unavailable in this quantity</p>}
                        </div>
                        <span className="text-[13px]">{ghs(i.quantity * i.unit_price)}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-6 space-y-3 text-sm">
                    <div className="flex justify-between"><dt>Subtotal</dt><dd>{ghs(subtotal)}</dd></div>
                    <div className="flex justify-between text-muted-foreground"><dt>Shipping</dt><dd>Calculated from delivery details</dd></div>
                    <div className="flex justify-between border-t border-line pt-3 eyebrow"><dt>Total</dt><dd>{ghs(subtotal)}</dd></div>
                  </dl>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
