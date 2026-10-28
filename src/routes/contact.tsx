import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "@/components/site/Chrome";
import { EditorialStrip } from "@/components/site/Collection";
import { img, stripC } from "@/components/site/data";
import {sendStoreForm} from "@/lib/commerce/api";
import hero from "@/assets/women-hero.jpg";
import "@/components/site/contact.css";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Contact — VOIX" },
    { name: "description", content: "Speak with VOIX for perfume and room diffuser guidance, orders, appointments and partnerships. Visit us on Ontario Street, Madina-Accra." },
  ] }),
  component: ContactPage,
});

function ContactPage() {
  const page = useRef<HTMLElement>(null);
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
    const nodes = page.current?.querySelectorAll<HTMLElement>("[data-contact-reveal]") ?? [];
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: .12 });
    nodes.forEach(node => { if (node.getBoundingClientRect().top >= innerHeight) { node.classList.add("contact-pending"); observer.observe(node); } });
    return () => observer.disconnect();
  }, []);
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const form=event.currentTarget;const f=new FormData(form);setBusy(true);setMessage("");try{await sendStoreForm({data:{kind:"contact",name:String(f.get("name")),email:String(f.get("email")),phone:String(f.get("phone")),topic:String(f.get("topic")),detail:String(f.get("message"))}});setMessage("Your message has been received. Our team will respond by email.");form.reset();}catch(e){setMessage(e instanceof Error?e.message:"Message could not be sent.");}finally{setBusy(false);}}
  return <>
    <AnnouncementBar /><Navbar activeParent="Contact" />
    <main ref={page} className="contact-page">
      <section className="contact-hero">
        <div className="contact-hero__copy">
          <h1>Speak with VOIX.</h1>
          <p>Choosing a perfume or room diffuser, finding a gift or exploring a partnership? We’d love to hear from you.</p>
          <a className="btn btn-gold" href="#contact-form">Send a message</a>
        </div>
        <img src={hero} alt="Warm fragrance still life" fetchPriority="high" />
      </section>
      <section id="contact-form" className="wrap contact-form-section">
        <div>
          <p className="eyebrow text-gold">Send a message</p>
          <h2 data-contact-reveal>Tell us how we can help.</h2>
          <form onSubmit={submit} className="contact-form">
            <label>Name<input name="name" autoComplete="name" required /></label>
            <label>Email Address<input name="email" type="email" autoComplete="email" required /></label>
            <label>Phone Number<input name="phone" type="tel" autoComplete="tel" /></label>
            <label>How can we help?<select name="topic" required defaultValue=""><option value="" disabled>Select an enquiry</option>{["Perfume guidance", "Room diffuser guidance", "Order support", "Private appointment", "Press & partnerships", "Wholesale", "Other"].map(topic => <option key={topic}>{topic}</option>)}</select></label>
            <label>Message<textarea name="message" rows={4} required /></label>
            <div className="contact-form__actions"><label className="contact-terms"><input type="checkbox" required />Accept our terms</label><button disabled={busy} className="btn btn-gold" type="submit">{busy?"Sending…":"Submit now"}</button></div>
            <p className="contact-form__note" role="status">{message || "Your message goes directly to VOIX client care."}</p>
          </form>
        </div>
        <aside className="contact-details" aria-label="Contact information">
          <div><h3>Client Care</h3><a href="mailto:customerservice@voixperfumes.com">customerservice@voixperfumes.com</a><p>Orders, delivery, perfumes and room diffusers.</p></div>
          <div><h3>Press &amp; Partnerships</h3><a href="mailto:shop@voixperfumes.com">shop@voixperfumes.com</a><p>Press, collaborations and wholesale enquiries.</p></div>
          <div><h3>Call</h3><a href="tel:+233544909011">+233 (0) 54 490 9011</a></div>
          <div><h3>Address</h3><p>Ontario Street, Madina-Accra</p></div>
          <div><h3>Phone</h3><a href="tel:+233544909011">+233 (0) 54 490 9011</a></div>
          <div className="contact-social"><h3>Follow</h3><div>{["Instagram", "Facebook", "X", "TikTok"].map(name => <span key={name} aria-label={`${name} — profile coming soon`}>{name}</span>)}</div></div>
        </aside>
      </section>
      <section className="contact-desks"><div className="wrap">
        <p className="eyebrow text-gold">Direct lines</p><h2 data-contact-reveal>Reach the right desk.</h2>
        <div className="contact-desks__grid">
          <article data-contact-reveal><h3>Track an Order</h3><p>See the latest updates on your VOIX delivery.</p><Link to="/track-order">Track your order ›</Link></article>
          <article data-contact-reveal style={{ transitionDelay: "75ms" }}><h3>Private Appointment</h3><p>Discover your signature scent with personal guidance.</p><a href="mailto:shop@voixperfumes.com?subject=Private%20appointment">Request an appointment ›</a></article>
          <article data-contact-reveal style={{ transitionDelay: "150ms" }}><h3>Become a Stockist</h3><p>Introduce VOIX to your boutique or retail space.</p><a href="mailto:shop@voixperfumes.com?subject=Wholesale%20enquiry">Enquire about wholesale ›</a></article>
        </div>
      </div></section>
      <section className="wrap contact-visit">
        <p className="eyebrow text-gold">Visit us</p><h2 data-contact-reveal>Stop By. Sniff Around.<br />Leave With VOIX.</h2>
        <article className="contact-location">
          <img src={img.e3} alt="VOIX fragrance discovery collection" loading="lazy" />
          <div><h3>Madina-Accra</h3><p>Ontario Street, Madina-Accra</p><a href="tel:+233544909011">+233 (0) 54 490 9011</a><a className="btn btn-gold" href="https://www.google.com/maps/search/?api=1&query=Ontario%20Street%2C%20Madina%2C%20Accra" target="_blank" rel="noreferrer">Get directions</a></div>
        </article>
      </section>
      <section className="contact-faq"><div className="wrap" data-contact-reveal>
        <p className="eyebrow text-gold">Still need help?</p><h2>Many answers are a<br />click away.</h2><p>Find guidance on perfumes, room diffusers, delivery and returns in our FAQs.</p><Link to="/faqs" className="btn btn-outline-light">Visit FAQs</Link>
      </div></section>
      <EditorialStrip images={stripC.map(image => ({ ...(typeof image === "string" ? { src: image } : image), grow: 1 }))} />
    </main>
    <Footer marqueeSeparator="·" /><ChatButton />
  </>;
}
