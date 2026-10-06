import { Link } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "./Chrome";

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="pattern">
        <div className="wrap flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
          <p className="eyebrow text-gold">VOIX</p>
          <h1 className="mt-4 text-5xl md:text-6xl">{title}</h1>
          <p className="mt-5 max-w-md text-sm text-muted-foreground">This page is coming soon.</p>
          <Link to="/" className="btn btn-outline-dark mt-8">Back to home</Link>
        </div>
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
