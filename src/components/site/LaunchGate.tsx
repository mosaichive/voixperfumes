import { Link } from "@tanstack/react-router";
import { useStorePublic } from "@/lib/commerce/queries";
import { defaultSettings } from "@/lib/commerce/model";
import { sendStoreForm } from "@/lib/commerce/api";
import { useState, type FormEvent } from "react";
import { Instagram, Music2 } from "lucide-react";

export function LaunchGate({ children }: { children: React.ReactNode }) {
  const store = useStorePublic();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (store.isPending) return <div className="launch-gate launch-gate-loading" aria-label="Loading VOIX" />;
  if (!store.isError && store.data?.settings.siteLive !== false) return <>{children}</>;
  const settings = store.data?.settings ?? defaultSettings;
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { await sendStoreForm({ data: { kind: "subscribe", email, name: "" } }); setMessage("You’re on the list. We’ll be in touch soon."); setEmail(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to subscribe. Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="launch-gate">
    <div className="launch-gate-image" style={{ backgroundImage: `url(${settings.comingSoonImage})` }} aria-hidden="true" />
    <section className="launch-gate-panel"><div className="launch-gate-content">
      <p className="launch-logo">VOIX</p><h1>Coming soon.</h1><p className="launch-description">We'll let you know the moment we launch. Join the list for early access, first access to new collections and exclusive launch-day offers.</p>
      <form className="launch-subscribe" onSubmit={submit}><label htmlFor="launch-email">Your email</label><div><input id="launch-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /><button disabled={busy}>{busy ? "Joining…" : "Notify me"}</button></div><small>By joining, you agree to receive VOIX launch news. Unsubscribe anytime.</small></form>
      {message && <p className="launch-message" role="status">{message}</p>}
      <nav className="launch-links" aria-label="Social media"><a href="https://instagram.com/voixperfumes" target="_blank" rel="noreferrer"><Instagram size={20} /> Instagram</a><a href="https://tiktok.com/@voixperfumes" target="_blank" rel="noreferrer"><Music2 size={20} /> TikTok</a></nav>
    </div></section>
  </main>;
}
