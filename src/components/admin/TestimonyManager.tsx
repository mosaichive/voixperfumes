import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getAdminTestimonies, saveAdminTestimonies } from "@/lib/testimonials/api";
import { testimonialSchema, testimonySectionSchema, type Testimonial, type TestimonySection } from "@/lib/testimonials/model";

export function TestimonyManager() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin-testimonies"], queryFn: () => getAdminTestimonies() });
  const [editor, setEditor] = useState<Testimonial | null>(null);
  const [deleting, setDeleting] = useState<Testimonial | "section" | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function persist(value: TestimonySection) {
    if (!query.data || busy) return;
    setBusy(true); setNotice(""); setError("");
    try {
      await saveAdminTestimonies({ data: { value: testimonySectionSchema.parse(value), version: query.data.version } });
      await Promise.all([client.invalidateQueries({ queryKey: ["admin-testimonies"] }), client.invalidateQueries({ queryKey: ["public-testimonies"] }), client.invalidateQueries({ queryKey: ["store-admin"] })]);
      setEditor(null); setDeleting(null); setNotice("Testimony section saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Changes could not be saved."); }
    finally { setBusy(false); }
  }
  function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !query.data) return;
    const form = new FormData(event.currentTarget);
    const parsed = testimonialSchema.safeParse({ id: editor.id, author: form.get("author"), country: form.get("country"), quote: form.get("quote"), rating: Number(form.get("rating")) });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the testimony details."); return; }
    const items = query.data.value.items;
    void persist({ ...query.data.value, items: items.some(i => i.id === editor.id) ? items.map(i => i.id === editor.id ? parsed.data : i) : [...items, parsed.data] });
  }
  if (query.isPending) return <p role="status">Loading testimonies…</p>;
  if (query.isError) return <div role="alert"><p>{query.error.message}</p><Button onClick={() => void query.refetch()}>Try again</Button></div>;
  const value = query.data.value;
  return <>
    <section className="admin-page-heading"><div><h1>Testimonies</h1><p>Homepage</p></div><Button className="admin-primary" disabled={busy || value.items.length >= 100} onClick={() => { setError(""); setEditor({ id: crypto.randomUUID(), author: "", country: "", quote: "", rating: 5 }); }}><Plus />Add testimony</Button></section>
    {notice && <p className="admin-notice" role="status">{notice}</p>}{error && <p className="admin-error" role="alert">{error}</p>}
    <form key={`${query.data.version}-${value.enabled}`} className="admin-edit-form mb-8" onSubmit={event => {
      event.preventDefault(); const form = new FormData(event.currentTarget);
      void persist({ ...value, eyebrow: String(form.get("eyebrow")), heading: String(form.get("heading")), enabled: form.get("enabled") === "on" });
    }}>
      <div className="grid gap-4 md:grid-cols-2"><label>Section label<input name="eyebrow" defaultValue={value.eyebrow} maxLength={100} required /></label><label>Heading<input name="heading" defaultValue={value.heading} maxLength={180} required /></label></div>
      <label className="!flex-row items-center"><input className="!w-auto" type="checkbox" name="enabled" defaultChecked={value.enabled} />Show section on homepage</label>
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={busy} className="admin-primary"><Save />Save section</Button><Button type="button" variant="outline" disabled={busy || !value.enabled} onClick={() => setDeleting("section")}><Trash2 />Remove section</Button></div>
    </form>
    <div className="admin-table-scroll"><table><thead><tr><th>Author</th><th>Country</th><th>Testimony</th><th>Rating</th><th>Actions</th></tr></thead><tbody>{value.items.map(item => <tr key={item.id}><td>{item.author}</td><td>{item.country}</td><td className="max-w-sm whitespace-normal">{item.quote}</td><td>{item.rating}/5</td><td><div className="flex gap-2"><Button size="icon" variant="ghost" disabled={busy} title="Edit testimony" aria-label={`Edit ${item.author}`} onClick={() => { setError(""); setEditor(item); }}><Pencil /></Button><Button size="icon" variant="ghost" disabled={busy} title="Delete testimony" aria-label={`Delete ${item.author}`} onClick={() => setDeleting(item)}><Trash2 /></Button></div></td></tr>)}</tbody></table>{!value.items.length && <p className="admin-empty">No testimonies.</p>}</div>
    <Dialog open={!!editor} onOpenChange={open => { if (!open && !busy) setEditor(null); }}><DialogContent className="voix-admin admin-modal"><DialogHeader><DialogTitle>{value.items.some(i => i.id === editor?.id) ? "Edit testimony" : "Add testimony"}</DialogTitle><DialogDescription>Homepage testimony</DialogDescription></DialogHeader>
      {editor && <form className="admin-edit-form" onSubmit={saveItem}><label>Author<input name="author" defaultValue={editor.author} maxLength={100} required /></label><label>Country<input name="country" defaultValue={editor.country} maxLength={80} required /></label><label>Testimony<textarea name="quote" defaultValue={editor.quote} maxLength={2000} rows={4} required /></label><label>Star rating<input type="number" name="rating" defaultValue={editor.rating} min={1} max={5} step={1} required /></label>{error && <p role="alert">{error}</p>}<Button type="submit" className="admin-primary" disabled={busy}><Save />{busy ? "Saving…" : "Save testimony"}</Button></form>}
    </DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={open => { if (!open && !busy) setDeleting(null); }}><DialogContent className="voix-admin admin-modal"><DialogHeader><DialogTitle>{deleting === "section" ? "Remove testimony section?" : "Delete testimony?"}</DialogTitle><DialogDescription>{deleting === "section" ? "The section will be hidden from the homepage. Your testimonies will remain available here." : "This testimony will be permanently removed."}</DialogDescription></DialogHeader>{error && <p role="alert">{error}</p>}<div className="flex gap-3"><Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void persist(deleting === "section" ? { ...value, enabled: false } : { ...value, items: value.items.filter(i => i.id !== (typeof deleting === "object" ? deleting?.id : null)) })}>{busy ? "Saving…" : "Confirm removal"}</Button></div></DialogContent></Dialog>
  </>;
}