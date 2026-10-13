import { useEffect, useState, type FormEvent } from "react";
import { useStorePublic } from "@/lib/commerce/queries";
import { sendStoreForm, recordStoreVisit } from "@/lib/commerce/api";
export function NewsletterForm({ popup = false }: { popup?: boolean }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      await sendStoreForm({
        data: {
          kind: "subscribe",
          email: String(f.get("email")),
          name: String(f.get("name") ?? ""),
        },
      });
      setMessage("You’re subscribed. Thank you for joining VOIX.");
      form.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to subscribe. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="mt-6 max-w-sm" onSubmit={submit}>
      {popup && (
        <input name="name" placeholder="First name" className="ck-field mb-3" maxLength={100} />
      )}
      <input
        required
        name="email"
        type="email"
        placeholder="Email"
        aria-label="Newsletter email"
        className={
          popup
            ? "ck-field"
            : "h-11 w-full border-b border-line-dark bg-transparent text-sm text-cream outline-none placeholder:text-gold-soft/60 focus:border-gold"
        }
      />
      <button disabled={busy} className="btn btn-gold mt-5">
        {busy ? "Subscribing…" : "Subscribe"}
      </button>
      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      )}
    </form>
  );
}
export function StoreNotices() {
  const { data } = useStorePublic();
  return (
    <>
      {data?.entries
        .filter((e) => e.section === "content")
        .map((e) => (
          <section key={e.id} className="wrap py-10">
            <h2 className="text-3xl">{e.name}</h2>
            <p className="mt-4 whitespace-pre-wrap">{e.detail}</p>
          </section>
        ))}
    </>
  );
}
export function StoreTraffic() {
  useEffect(() => {
    void recordStoreVisit().catch(() => {});
  }, []);
  return null;
}
export function PublishedPage({ section, slug }: { section: "pages" | "blog"; slug: string }) {
  const query = useStorePublic();
  const entry = query.data?.entries.find((e) => e.section === section && e.data.slug === slug);
  return (
    <main className="wrap py-20">
      {query.isPending ? (
        <p>Loading…</p>
      ) : query.isError ? (
        <p role="alert">This page could not be loaded. Please try again.</p>
      ) : entry ? (
        <article className="mx-auto max-w-3xl">
          <p className="eyebrow text-gold">{section === "blog" ? "VOIX Journal" : "VOIX"}</p>
          <h1 className="mt-6 text-5xl">{entry.name}</h1>
          <div className="mt-8 whitespace-pre-wrap leading-relaxed">{entry.detail}</div>
        </article>
      ) : (
        <>
          <h1 className="text-4xl">Page not found</h1>
          <p>This page is not published.</p>
        </>
      )}
    </main>
  );
}
