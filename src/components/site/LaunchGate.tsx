import { Link } from "@tanstack/react-router";
import { useStorePublic } from "@/lib/commerce/queries";

export function LaunchGate({ children }: { children: React.ReactNode }) {
  const store = useStorePublic();
  if (store.isPending) return <div className="launch-gate launch-gate-loading" aria-label="Loading VOIX" />;
  if (store.data?.settings.siteLive !== false) return <>{children}</>;
  const settings = store.data.settings;
  return <main className="launch-gate" style={{ backgroundImage: `linear-gradient(90deg, rgba(18,13,9,.82), rgba(18,13,9,.28)), url(${settings.comingSoonImage})` }}>
    <div className="launch-gate-content"><p className="eyebrow">VOIX · Accra</p><h1>{settings.comingSoonTitle}</h1><p>{settings.comingSoonMessage}</p><Link to="/contact" className="btn btn-outline-light">Stay in touch</Link></div>
  </main>;
}
