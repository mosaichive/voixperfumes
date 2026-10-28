import "./discover.css";
import {sendStoreForm,trackStoreOrder} from "@/lib/commerce/api";
import {useStorePublic} from "@/lib/commerce/queries";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Search, Star, User, Venus, Mars, X, Loader2 } from "lucide-react";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "./Chrome";
import { CollectionCard, EditorialStrip } from "./Collection";
type Tag = "Body Care" | "Collections" | "Limited Editions" | "Men" | "New" | "Unisex" | "Women";
import { useCatalog } from "@/lib/products/queries";
import { img } from "./data";
import heroImg from "@/assets/men-hero.jpg";

const strip = [{ src: img.e1, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.man, grow: 1 }];

function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <AnnouncementBar message="✦ Award-winning perfumery" />
      <Navbar activeParent="Discover" />
      <main>{children}</main>
      <EditorialStrip images={strip} />
      <Footer />
      <ChatButton />
    </>
  );
}

function DarkHero({ eyebrow, title, text, children }: { eyebrow?: string; title: ReactNode; text: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-ink">
      <img src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
      <div className="relative wrap py-[clamp(80px,10vw,140px)]">
        {eyebrow && <p className="eyebrow text-gold">{eyebrow}</p>}
        <h1 className="d-rise mt-4 max-w-2xl text-[clamp(44px,5vw,72px)] font-light leading-none text-cream">{title}</h1>
        <p className="mt-6 max-w-md text-sm font-light leading-relaxed text-gold-soft">{text}</p>
        {children}
      </div>
    </section>
  );
}

/* ---------------- Scent Finder ---------------- */
const steps: { q: string; key: string; opts: { l: string; icon?: ReactNode; v: string }[] }[] = [
  { q: "Who is this for?", key: "who", opts: [{ l: "For Me", v: "Unisex", icon: <User className="h-5 w-5" strokeWidth={1.2} /> }, { l: "For Her", v: "Women", icon: <Venus className="h-5 w-5" strokeWidth={1.2} /> }, { l: "For Him", v: "Men", icon: <Mars className="h-5 w-5" strokeWidth={1.2} /> }] },
  { q: "When will you wear it?", key: "when", opts: [{ l: "Every day", v: "day" }, { l: "Evenings out", v: "night" }, { l: "Special occasions", v: "special" }] },
  { q: "Which mood draws you in?", key: "mood", opts: [{ l: "Warm & woody", v: "wood" }, { l: "Fresh & bright", v: "fresh" }, { l: "Sweet & sensual", v: "sweet" }] },
];

export function ScentFinderPage() {
  const { data: catalog } = useCatalog();
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<Record<string, string>>({});
  const done = step >= steps.length;
  const picks = useMemo(() => {
    const t = (ans["who"] ?? "Unisex") as Tag;
    const list = catalog.filter((p) => p.tags.includes(t) && !p.tags.includes("Body Care"));
    return (ans["when"] === "special" ? [...list].sort((a, b) => b.min - a.min) : list).slice(0, 3);
  }, [ans, catalog]);
  const cur = steps[step];
  return (
    <Shell>
      <DarkHero eyebrow="Scent Finder" title={<>Find your<br />signature</>} text="Answer three quick questions and we’ll point you to the VOIX fragrances made for you.">
        <a href="#quiz" className="btn btn-gold mt-8">Begin</a>
      </DarkHero>
      <section id="quiz" className="scroll-mt-16 bg-porcelain">
        <div className="wrap py-24 text-center">
          {!done && cur ? (
            <div key={step} className="d-step">
              <p className="eyebrow text-gold">Step {step + 1} of {steps.length}</p>
              <h2 className="mt-4 text-[clamp(32px,3.4vw,48px)]">{cur.q}</h2>
              <div className="mx-auto mt-12 grid max-w-3xl gap-4 sm:grid-cols-3">
                {cur.opts.map((o) => (
                  <button key={o.l} type="button" aria-pressed={ans[cur.key] === o.v} onClick={() => { setAns({ ...ans, [cur.key]: o.v }); setStep(step + 1); }} className={`flex h-36 flex-col items-center justify-center gap-3 border bg-paper transition-colors hover:border-gold hover:text-gold ${ans[cur.key] === o.v ? "border-gold text-gold" : "border-line"}`}>
                    {o.icon}<span className="eyebrow !text-[11px]">{o.l}</span>
                  </button>
                ))}
              </div>
              {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="eyebrow mt-10 !text-[10px] text-gold hover:text-foreground">Back</button>}
            </div>
          ) : (
            <div className="d-step">
              <p className="eyebrow text-gold">Your matches</p>
              <h2 className="mt-4 text-[clamp(32px,3.4vw,48px)]">Made for you</h2>
              <div className="mt-12 grid gap-x-7 gap-y-14 text-left sm:grid-cols-2 lg:grid-cols-3">
                {picks.map((p) => <CollectionCard key={p.name} p={p} onAdd={() => {}} />)}
              </div>
              <button type="button" onClick={() => { setAns({}); setStep(0); }} className="btn btn-outline-dark mt-14">Start again</button>
            </div>
          )}
        </div>
      </section>
    </Shell>
  );
}

/* ---------------- Perfumer ---------------- */
function Split({ dark, image, eyebrow, title, children, flip }: { dark?: boolean; image?: string; eyebrow?: string; title: string; children: ReactNode; flip?: boolean }) {
  return (
    <section className={dark ? "bg-ink text-cream" : "bg-porcelain"}>
      <div className={`wrap grid items-center gap-12 py-24 ${image ? "lg:grid-cols-2" : ""}`}>
        {image && <img src={image} alt="" loading="lazy" className={`aspect-[4/5] w-full object-cover ${flip ? "lg:order-2" : ""}`} />}
        <div className="max-w-xl">
          {eyebrow && <p className="eyebrow text-gold">{eyebrow}</p>}
          <h2 className="mt-4 text-[clamp(32px,3.4vw,50px)] leading-tight">{title}</h2>
          <div className={`mt-6 space-y-4 text-sm font-light leading-relaxed ${dark ? "text-gold-soft" : "text-muted-foreground"}`}>{children}</div>
        </div>
      </div>
    </section>
  );
}

export function PerfumerPage() {
  return (
    <Shell>
      <section className="bg-porcelain">
        <div className="wrap py-24 text-center">
          <p className="eyebrow text-gold">Meet the Perfumer</p>
          <h1 className="d-rise mt-4 text-[clamp(44px,5vw,76px)] leading-none">The Heart Behind VOIX</h1>
          <p className="mt-5 font-serif text-2xl text-gold">Maxwell Arthur Jr.</p>
          <p className="mx-auto mt-6 max-w-xl text-sm font-light leading-relaxed text-muted-foreground">Founder and in-house perfumer, Maxwell composes every VOIX fragrance himself, blending in small batches in Accra.</p>
        </div>
      </section>
      <Split image={img.founder} eyebrow="Biography" title="From the road to the atelier">
        <p>Before perfume, there was the road. Maxwell’s fascination with scent grew into a craft he pursued with relentless discipline, studying the art from first principles.</p>
        <p>Today every VOIX composition passes through his hands, from first accord to final bottle.</p>
      </Split>
      <section className="bg-ink"><blockquote className="wrap py-24 text-center font-serif text-[clamp(28px,3.2vw,46px)] font-light italic leading-snug text-cream">“The dream was always larger than the road I was driving.”</blockquote></section>
      <Split image={img.e3} flip eyebrow="Purpose" title="Driven to redefine luxury through scent.">
        <p>VOIX exists to prove that world-class niche perfumery can be conceived, blended and bottled in Africa.</p>
      </Split>
      <section className="bg-ink text-cream">
        <div className="wrap py-24">
          <h2 className="text-center text-[clamp(32px,3.4vw,50px)]">A first, several times over.</h2>
          <div className="mt-14 grid gap-px bg-line-dark md:grid-cols-3">
            {[["IPF Certified", "Professionally certified in fine perfumery."], ["Founder of a First", "Built a homegrown niche fragrance house."], ["Record-Setter", "Recognised for innovation and brand excellence."]].map(([t, d], i) => (
              <div key={t} style={{ animationDelay: `${i * 70}ms` }} className="d-rise bg-ink p-10">
                <p className="font-serif text-3xl text-gold">0{i + 1}</p>
                <h3 className="mt-4 text-2xl">{t}</h3>
                <p className="mt-3 text-sm font-light text-gold-soft">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-porcelain">
        <div className="wrap py-24 text-center">
          <p className="eyebrow text-gold">Training</p>
          <h2 className="mt-4 text-[clamp(32px,3.4vw,50px)]">An education without borders.</h2>
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 border-l border-t border-line sm:grid-cols-5">
            {["Dubai", "Turkey", "France", "Nigeria", "South Africa"].map((c) => <div key={c} className="border-b border-r border-line py-8 font-serif text-xl">{c}</div>)}
          </div>
        </div>
      </section>
      <Split dark image={img.e1} eyebrow="Mentors & Influences" title="Learning from the masters">
        <p>Maxwell credits master perfumers across three continents for shaping his eye for structure, balance and restraint.</p>
      </Split>
      <Split image={img.e2} flip eyebrow="Philosophy" title="Intention in every drop">
        <p>Fewer, finer ingredients. Small batches. No shortcuts. Each fragrance is built to be remembered.</p>
      </Split>
      <Split dark eyebrow="Foundation" title="Giving back to the community">
        <p>A portion of every VOIX purchase supports education and creative opportunity for young people in Ghana.</p>
      </Split>
      <Split eyebrow="A Word from the Founder" title="Thank you for wearing our story.">
        <p>“Every bottle carries a piece of Accra. When you wear VOIX, you carry it with you.” — Maxwell Arthur Jr.</p>
      </Split>
      <section className="bg-ink"><div className="wrap py-20 text-center"><h2 className="text-[clamp(32px,3.4vw,50px)] text-cream">Explore the collection</h2><Link to="/shop" className="btn btn-gold mt-8">Shop all fragrance</Link></div></section>
    </Shell>
  );
}

/* ---------------- Reviews ---------------- */
const field = "h-12 w-full border border-line bg-paper px-4 text-sm outline-none focus:border-gold";

export function ReviewPage() {
  const { data: catalog } = useCatalog();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [sent, setSent] = useState(false);
  const [reviewMessage,setReviewMessage]=useState(""); const [reviewBusy,setReviewBusy]=useState(false);
  const {data:store}=useStorePublic();
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const list = catalog.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Shell>
      <section className="bg-porcelain">
        <div className="wrap py-24">
          <div className="text-center">
            <p className="eyebrow text-gold">Share your experience</p>
            <h1 className="d-rise mt-4 text-[clamp(44px,5vw,72px)] leading-none">Your words, remembered</h1>
            <p className="mx-auto mt-6 max-w-md text-sm font-light text-muted-foreground">Tell us how your VOIX fragrance wears on you. Every review helps another person find their signature.</p>
          </div>
          <label className="mx-auto mt-12 flex h-14 max-w-xl items-center gap-3 border border-line bg-paper px-5">
            <Search className="h-4 w-4 text-muted-foreground" strokeWidth={1.2} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a fragrance..." aria-label="Search a fragrance" className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </label>
          <div className="mt-14 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((p) => (
              <article key={p.name} className="border border-line bg-paper">
                <img src={p.image} alt={p.name} loading="lazy" className="aspect-[4/5] w-full object-contain p-6 mix-blend-multiply" />
                <div className="border-t border-line p-5">
                  <h3 className="text-2xl leading-tight">{p.name}</h3>
                  <p className="mt-1 text-[12px] text-muted-foreground">{store?.entries.filter(e=>e.section==="reviews"&&e.data.product_id===p.id).length??0} reviews</p>
                  <button type="button" onClick={() => { setOpen(p.name); setSent(false); setRating(5); }} className="btn btn-outline-dark mt-4 w-full">Write a review</button>
                </div>
              </article>
            ))}
          </div>
          {store?.entries.filter(e=>e.section==="reviews").map(e=><article key={e.id} className="mt-6 border border-line p-6"><h3 className="text-xl">{e.name} · {e.data.rating}/5</h3><p className="mt-2 whitespace-pre-wrap">{e.detail}</p><small>{e.data.reviewer}</small></article>)}
          {!list.length && <p className="py-16 text-center text-sm text-muted-foreground">No fragrances match your search.</p>}
        </div>
      </section>
      {open && (
        <div className="d-overlay fixed inset-0 z-[100] flex items-center justify-center bg-overlay p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="rv-title" onClick={(e) => e.stopPropagation()} className="d-modal relative w-full max-w-[560px] bg-cream px-8 py-12 sm:px-14">
            <button aria-label="Close" onClick={() => setOpen(null)} className="absolute right-4 top-4"><X className="h-5 w-5" strokeWidth={1.2} /></button>
            <p className="eyebrow text-gold">{open}</p>
            <h2 id="rv-title" className="mt-3 text-4xl">Write a review</h2>
            {sent ? (
              <p className="mt-8 text-sm text-muted-foreground">Thank you — your review has been received and is awaiting approval.</p>
            ) : (
              <form className="mt-8 flex flex-col gap-3" onSubmit={async(e)=>{e.preventDefault();const f=new FormData(e.currentTarget);setReviewBusy(true);setReviewMessage("");try{await sendStoreForm({data:{kind:"review",product_id:catalog.find(p=>p.name===open)!.id,name:String(f.get("name")),email:String(f.get("email")),detail:String(f.get("review")),rating}});setSent(true);}catch(err){setReviewMessage(err instanceof Error?err.message:"Unable to save review.");}finally{setReviewBusy(false);}}}>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className={n <= rating ? "text-gold" : "text-line"}><Star className="h-5 w-5" fill="currentColor" strokeWidth={0} /></button>
                  ))}
                </div>
                <textarea name="review" required placeholder="Your review" rows={4} className="w-full border border-line bg-paper p-4 text-sm outline-none focus:border-gold" />
                <input name="name" required placeholder="Name" className={field} />
                <input name="email" required type="email" placeholder="Email" className={field} />
                <button disabled={reviewBusy} className="btn btn-gold mt-2 h-12 w-full">{reviewBusy?"Sending…":"Send review"}</button>{reviewMessage&&<p role="status">{reviewMessage}</p>}
              </form>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

/* ---------------- Track Order ---------------- */
export function TrackOrderPage() {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [trackingMessage,setTrackingMessage]=useState("");
  const dark = "h-12 w-full border border-line-dark bg-transparent px-4 text-sm text-cream outline-none placeholder:text-gold-soft/50 focus:border-gold";
  return (
    <Shell>
      <section className="pattern">
        <div className="wrap flex justify-center py-24">
          <div className="d-rise w-full max-w-[560px] bg-ink px-8 py-14 text-cream sm:px-14">
            <p className="eyebrow text-gold">Order status</p>
            <h1 className="mt-4 text-[clamp(36px,4vw,52px)] leading-none">Track your order.</h1>
            <p className="mt-5 text-sm font-light text-gold-soft">Enter your order number and billing email. We'll pull everything up.</p>
            <form className="mt-8 flex flex-col gap-4" onSubmit={async(e)=>{e.preventDefault();const f=new FormData(e.currentTarget);setState("loading");try{const result=await trackStoreOrder({data:{reference:String(f.get("reference")),email:String(f.get("email"))}});setTrackingMessage(result?`${result.reference}: ${result.status} · Payment: ${result.payment_status}`:"No order matches those details.");}catch(err){setTrackingMessage(err instanceof Error?err.message:"Unable to track order.");}finally{setState("done");}}}>
              <label className="eyebrow !text-[10px] text-gold-soft">Order Number<input name="reference" required placeholder="e.g. VX1188" className={`${dark} mt-2`} /></label>
              <label className="eyebrow !text-[10px] text-gold-soft">Billing Email<input name="email" required type="email" placeholder="you@example.com" className={`${dark} mt-2`} /></label>
              <button disabled={state === "loading"} className="btn btn-gold mt-2 h-12 w-full">{state === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Track order"}</button>
              {state === "done" && <p role="status" className="text-sm text-gold-soft">{trackingMessage}</p>}
            </form>
          </div>
        </div>
      </section>
    </Shell>
  );
}

/* ---------------- FAQs ---------------- */
const faqs: [string, [string, string][]][] = [
  ["About VOIX", [["Who is behind VOIX?", "VOIX was founded by perfumer Maxwell Arthur Jr., who composes every fragrance in-house."], ["Where are your perfumes made?", "Every VOIX fragrance is hand-blended in small batches in Accra, Ghana."]]],
  ["Room Diffusers", [["What can I find in the room diffuser collection?", "Explore reed diffusers, refills and diffuser sets in our Room Diffusers section. Current availability is shown on each collection page."], ["How do I choose a diffuser for my space?", "Check the scent description and size on the product page. For help choosing a fragrance for a particular room or a gift, contact our client care team."], ["How do I use and refill my diffuser?", "Follow the care and refill instructions supplied with your specific diffuser. Check the product details for refill compatibility, or ask client care before choosing a refill."], ["Are perfume samples also diffuser samples?", "Our perfume sample collections are for personal fragrance. Room diffusers are a separate home-fragrance collection."]]],
  ["Orders & Payments", [["Which payment methods do you accept?", "Card and mobile-money payments will be available through Flutterwave once activated. You can currently submit an order request for our team to confirm."], ["Can I change my order?", "Contact us as soon as possible and we’ll do our best before it ships."]]],
  ["Shipping & Delivery", [["Do you ship worldwide?", "Yes, we ship to most countries. Delivery times vary by destination."], ["How long does delivery take?", "Orders within Accra usually arrive in 1–3 days; international orders take longer."]]],
  ["Returns & Refunds", [["Can I return a fragrance?", "Unopened items can be returned within 14 days. Contact us to arrange it."]]],
  ["Fragrance Information", [["How long does the scent last?", "Our extraits are concentrated and typically last 8–12 hours on skin."], ["How should I store my perfume?", "Keep it away from heat and direct sunlight, with the cap on."]]],
  ["Gifting & Wholesale", [["Do you offer gift wrapping?", "Yes, every order can be gift wrapped."], ["Do you work with retailers?", "For wholesale enquiries, please reach out through our contact page."]]],
];

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-line">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-6 py-5 text-left">
        <span className="text-[15px]">{q}</span>
        <Plus className={`h-4 w-4 shrink-0 text-gold transition-transform duration-200 ${open ? "rotate-45" : ""}`} strokeWidth={1.2} />
      </button>
      <div className={`d-acc ${open ? "is-open" : ""}`} inert={!open}><div><p className="pb-5 text-sm font-light leading-relaxed text-muted-foreground">{a}</p></div></div>
    </div>
  );
}

export function FaqPage() {
  return (
    <Shell>
      <DarkHero title="Frequently Asked Questions" text="Everything you need to know about VOIX, your order and our fragrances." />
      <section className="bg-porcelain">
        <div className="wrap max-w-3xl py-24">
          {faqs.map(([g, items]) => (
            <div key={g} className="mb-14">
              <h2 className="font-serif text-3xl">{g}</h2>
              <div className="mt-4 border-t border-line">{items.map(([q, a]) => <Faq key={q} q={q} a={a} />)}</div>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}
