import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { confirmStorePayment } from "@/lib/commerce/api";
import { AnnouncementBar, Navbar, Footer } from "@/components/site/Chrome";
export const Route = createFileRoute("/payment-return")({
  validateSearch: (s: Record<string, unknown>) => ({
    transaction_id: String(s["transaction_id"] ?? (s["reference"] ? "0" : "")),
    tx_ref: String(s["reference"] ?? s["tx_ref"] ?? ""),
  }),
  component: PaymentReturn,
});
function PaymentReturn() {
  const params = Route.useSearch();
  const [message, setMessage] = useState("Verifying your payment…");
  useEffect(() => {
    let active = true;
    if (!params["transaction_id"]) {
      setMessage(
        "Payment was not completed. Your order remains unpaid. Contact VOIX with your order reference to continue.",
      );
      return;
    }
    void confirmStorePayment({
      data: { id: params["transaction_id"], reference: params["tx_ref"] },
    })
      .then((r) => {
        if (active) setMessage(r.message);
      })
      .catch((e) => {
        if (active) setMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [params["transaction_id"], params["tx_ref"]]);
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="wrap py-24 text-center">
        <h1 className="text-5xl">Your VOIX order</h1>
        <p className="mt-6" role="status">
          {message}
        </p>
        <p className="mt-4">{params["tx_ref"]}</p>
        <Link to="/track-order" className="btn btn-gold mt-8">
          Track order
        </Link>
      </main>
      <Footer />
    </>
  );
}
