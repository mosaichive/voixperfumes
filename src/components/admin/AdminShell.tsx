import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, ShoppingCart, Package, Layers, Users, Star, Megaphone, Tag, BarChart3, FileText, BookOpen, PanelsTopLeft, Settings, ShieldCheck, Activity, ArrowLeft, ArrowRight, Search, Bell, ChevronDown, LogOut, ExternalLink, X } from "lucide-react";
import { getAdminSession, loginAdmin, logoutAdmin, requestAdminPasswordReset } from "@/lib/admin/auth";
import { labels, sections, money } from "./data";
import { AdminState, useAdminData } from "./AdminState";
import "./admin.css";
const icons = [LayoutDashboard, ShoppingCart, Package, Layers, Users, Star, Megaphone, Tag, BarChart3, FileText, BookOpen, PanelsTopLeft, Settings, ShieldCheck, Activity, Star];
type Session = Awaited<ReturnType<typeof getAdminSession>>;
export function AdminGate({ session, children }: { session: Session; children: ReactNode }) {
  return <div className="voix-admin">{session.user ? <AdminState><AdminShell email={session.user.email!}>{children}</AdminShell></AdminState> : <AdminLogin configured={session.configured} />}</div>;
}
function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try { const result = await loginAdmin({ data: { email: String(form.get("email")), password: String(form.get("password")) } }); if (result.ok) await router.invalidate(); else setError(result.error); }
    catch { setError("Sign-in could not be completed. Please try again."); }
    finally { setBusy(false); }
  }
  async function forgotPassword() {
    const email = window.prompt("Enter your Super Admin email address");
    if (!email) return;
    const result = await requestAdminPasswordReset({ data: { email } });
    setResetMessage(result.message);
  }
  return <div className="admin-login"><Link to="/" className="admin-wordmark">VOIX</Link><form onSubmit={submit}>
    <div className="admin-login-icon"><ShieldCheck size={24} /></div><p className="admin-overline">THE HOUSE, BEHIND THE SCENES</p><h1>Welcome back.</h1><p>Sign in to your Super Admin workspace.</p>
    <label>Email address<input name="email" type="email" autoComplete="username" required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    <button type="button" className="admin-forgot" onClick={() => void forgotPassword()}>Forgot password?</button>
    {!configured && <p role="alert">Admin access is not configured on this deployment.</p>}{error && <p role="alert" className="admin-error">{error}</p>}
    <button className="admin-primary" disabled={busy || !configured}>{busy ? "Signing in…" : "Sign in"}<ArrowRight size={16} /></button>
    <Link to="/">Return to the storefront</Link>{resetMessage && <p role="status" className="admin-reset-message">{resetMessage}</p>}
  </form><small>VOIX · Private administration</small></div>;
}
function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const { data } = useAdminData();
  const router = useRouter();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<"notifications" | "profile" | null>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => { const key = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key === "k") { event.preventDefault(); search.current?.focus(); } if (event.key === "Escape") { setQuery(""); setPanel(null); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, []);
  useEffect(() => { setQuery(""); setPanel(null); }, [pathname]);
  const results = query.trim() ? [
    ...data.orders.filter(o => `${o.reference} ${o.customer}`.toLowerCase().includes(query.toLowerCase())).map(o => ({ label: `${o.reference} · ${o.customer}`, detail: money(o.total), section: "orders" })),
    ...data.products.filter(p => p.name.toLowerCase().includes(query.toLowerCase())).map(p => ({ label: p.name, detail: p.category, section: "products" })),
    ...data.orders.filter(o => `${o.customer} ${o.email}`.toLowerCase().includes(query.toLowerCase())).map(o => ({ label: o.customer, detail: o.email, section: "customers" })),
  ].slice(0, 7) : [];
  return <div className={`admin-workspace ${expanded ? "is-expanded" : ""}`}>
    <Link to="/admin" className="admin-brand admin-wordmark">VOIX<span>ADMIN</span></Link>
    <button className="admin-toggle" aria-label={expanded ? "Collapse navigation" : "Expand navigation"} aria-expanded={expanded} aria-controls="admin-navigation" onClick={() => setExpanded(!expanded)}>{expanded ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}</button>
    <TooltipProvider delayDuration={150}><nav id="admin-navigation" className="admin-rail" aria-label="Super Admin"><div className="admin-rail-scroll">{sections.map((section, i) => {
      const Icon = icons[i] ?? FileText; const active = section === "dashboard" ? pathname === "/admin" || pathname === "/admin/" : pathname === `/admin/${section}`;
      return <Tooltip key={section}><TooltipTrigger asChild><Link to={section === "dashboard" ? "/admin" : "/admin/$section"} params={{ section }} className={`admin-nav-item ${active ? "active" : ""}`} aria-label={labels[i]} aria-current={active ? "page" : undefined} title={!expanded ? labels[i] : undefined}><span className="admin-nav-icon"><Icon size={18} strokeWidth={1.55} /></span><span className="admin-nav-label">{labels[i]}</span></Link></TooltipTrigger>{!expanded && <TooltipContent side="right" className="!bg-[#171512] !text-[#f5f2eb] !text-xs">{labels[i]}</TooltipContent>}</Tooltip>;
    })}</div></nav></TooltipProvider>
    <div className="admin-main"><header className="admin-topbar">
      <div className="admin-search-wrap"><Search size={16} /><input ref={search} aria-label="Search orders, products, customers" placeholder="Search orders, products, customers..." value={query} onChange={e => setQuery(e.target.value)} /><kbd>⌘ K</kbd>
        {query && <div className="admin-search-results"><div className="admin-popover-heading">Search results<button aria-label="Close search" onClick={() => setQuery("")}><X size={14} /></button></div>{results.length ? results.map((r, i) => <Link key={`${r.section}-${i}`} to="/admin/$section" params={{ section: r.section }} search={{ q: query }} onClick={() => setQuery("")}><span>{r.label}<small>{r.detail}</small></span><ArrowRight size={14} /></Link>) : <p>No results for “{query}”.</p>}</div>}
      </div>
      <div className="admin-top-actions"><button className="admin-bell" aria-label="Notifications" aria-expanded={panel === "notifications"} onClick={() => setPanel(panel === "notifications" ? null : "notifications")}><Bell size={19} />{data.activity.length > 0 && <i />}</button><button className="admin-profile" onClick={() => setPanel(panel === "profile" ? null : "profile")} aria-expanded={panel === "profile"}><span className="admin-avatar">SA</span><span>Super Admin</span><ChevronDown size={13} /></button>
        {panel && <div className="admin-header-popover">{panel === "profile" ? <><strong>Super Admin</strong><small>{email}</small><Link to="/admin/$section" params={{ section: "settings" }}><Settings size={15} />Settings</Link><Link to="/"><ExternalLink size={15} />View website</Link><button onClick={async () => { await logoutAdmin(); await router.invalidate(); }}><LogOut size={15} />Sign out</button></> : <><strong>Recent activity</strong>{data.activity.length === 0 && <small>No notifications yet.</small>}{data.activity.slice(0, 4).map((text, i) => <p key={i}>{text}</p>)}</>}</div>}
      </div>
    </header>
    <div className="admin-demo"><span />Live store <span className="admin-demo-note">Orders, content and catalog synced with storefront</span></div>
    {children}<footer className="admin-bottom">VOIX administration<span>Considered in every detail.</span></footer>
    </div>
  </div>;
}
