import { Link } from "@tanstack/react-router";
import { useStorePublic } from "@/lib/commerce/queries";
import { defaultSettings } from "@/lib/commerce/model";
import { sendStoreForm } from "@/lib/commerce/api";
import { useEffect, useState, type FormEvent } from "react";
import { Instagram, Music2 } from "lucide-react";

export function LaunchGate({ children }: { children: React.ReactNode }) {
  const store = useStorePublic();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  const settings = store.data?.settings ?? defaultSettings;
  const images = (settings.comingSoonImages?.length ? settings.comingSoonImages : [settings.comingSoonImage]).filter(Boolean);
  const imageKey = images.join("|");
  const [slide, setSlide] = useState(0);
  useEffect(() => { if (images.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const timer = window.setInterval(() => { if (!document.hidden) setSlide((value) => (value + 1) % images.length); }, 5000); return () => window.clearInterval(timer); }, [imageKey]);
  useEffect(() => { if (images.length > 1) { const next = new Image(); next.src = images[(slide + 1) % images.length]; } }, [slide, imageKey]);
  useEffect(() => {
    if (!store.isPending) {
      setLoadingTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setLoadingTimedOut(true), 5000);
    return () => window.clearTimeout(timer);
  }, [store.isPending]);
  if (store.isPending && !loadingTimedOut) return <div className="launch-gate launch-gate-loading" aria-label="Loading VOIX" />;
  if (!store.isError && store.data?.settings.siteLive !== false) return <>{children}</>;
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { await sendStoreForm({ data: { kind: "subscribe", email, name: "" } }); setMessage("You’re on the list. We’ll be in touch soon."); setEmail(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to subscribe. Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="launch-gate">
    <div className="launch-gate-image" style={{ backgroundImage: `url(${images[slide] ?? settings.comingSoonImage})` }} aria-hidden="true" />
    <section className="launch-gate-panel"><div className="launch-gate-content">
      <p className="launch-logo">VOIX</p><h1>Coming soon.</h1><p className="launch-description">We'll let you know the moment we launch. Join the list for early access, first access to new collections and exclusive launch-day offers.</p>
      <form className="launch-subscribe" onSubmit={submit}><label htmlFor="launch-email">Your email</label><div><input id="launch-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /><button disabled={busy}>{busy ? "Joining…" : "Notify me"}</button></div><small>By joining, you agree to receive VOIX launch news. Unsubscribe anytime.</small></form>
      {message && <p className="launch-message" role="status">{message}</p>}
      <nav className="launch-links" aria-label="Social media"><a href="https://instagram.com/voixperfumes" target="_blank" rel="noreferrer"><Instagram size={20} /> Instagram</a><a href="https://tiktok.com/@voixperfumes" target="_blank" rel="noreferrer"><Music2 size={20} /> TikTok</a></nav>
    </div></section>
  </main>;
}
