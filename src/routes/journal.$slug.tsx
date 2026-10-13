import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Footer } from "@/components/site/Chrome";
import { PublishedPage } from "@/components/site/StoreContent";
export const Route = createFileRoute("/journal/$slug")({ component: Page });
function Page() {
  const { slug } = Route.useParams();
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <PublishedPage section="blog" slug={slug} />
      <Footer />
    </>
  );
}
