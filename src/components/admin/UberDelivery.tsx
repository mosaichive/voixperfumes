import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getUberConnection, testUberConnection, refreshUberDelivery } from "@/lib/commerce/api";
import { deliveryTrackingUrl } from "@/lib/commerce/delivery";
import type { StoreOrder } from "@/lib/commerce/model";

export function UberConnection() {
  const query = useQuery({ queryKey: ["uber-connection"], queryFn: () => getUberConnection(), retry: false });
  const test = useServerFn(testUberConnection);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return <div className="space-y-4">
    <h2>Uber Direct</h2>
    <p>{query.isPending ? "Checking configuration…" : query.isError ? "Connection status unavailable." : query.data?.configured ? "Credentials configured · Connection not yet tested" : "Not connected"}</p>
    {query.data?.mode && <p>Mode: {query.data.mode === "sandbox" ? "Sandbox" : "Production"} · Webhook: {query.data.webhookReady ? "Signing key configured" : "Signing key required"}</p>}
    <Button type="button" variant="outline" disabled={busy || !query.data?.configured} onClick={async () => {
      setBusy(true); setMessage("");
      try { const result = await test(); setMessage(result.message); }
      catch (e) { setMessage(e instanceof Error ? e.message : "Connection test failed."); }
      finally { setBusy(false); }
    }}><RefreshCw />{busy ? "Testing…" : "Test Connection"}</Button>
    {message && <p role="status">{message}</p>}
  </div>;
}

export function UberOrderDelivery({ order, refresh }: { order: StoreOrder; refresh: () => Promise<void> }) {
  const update = useServerFn(refreshUberDelivery);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const url = deliveryTrackingUrl(order.uber_tracking_url);
  return <section className="space-y-3 border-y border-border py-5">
    <h3>Delivery</h3>
    <dl className="grid grid-cols-2 gap-2 text-sm">
      <dt>Method</dt><dd>{order.mode === "pickup" ? "Pickup" : order.delivery_method === "uber" ? "Uber Direct Delivery" : "Standard Delivery"}</dd>
      {order.delivery_method === "uber" && <>
        <dt>Provider</dt><dd>Uber Direct</dd>
        <dt>Delivery ID</dt><dd className="break-all">{order.uber_delivery_id ?? "Not booked"}</dd>
        <dt>Fee</dt><dd>{order.uber_delivery_fee == null ? "Not quoted" : `GHS ${Number(order.uber_delivery_fee).toFixed(2)}`}</dd>
        <dt>Status</dt><dd>{order.uber_status ?? "Awaiting payment"}</dd>
        <dt>Estimated delivery</dt><dd>{order.uber_estimated_delivery ? new Date(order.uber_estimated_delivery).toLocaleString("en-GB", { timeZone: "Africa/Accra" }) : "Not available"}</dd>
      </>}
    </dl>
    {order.uber_error && <p role="alert" className="text-destructive">{order.uber_error}</p>}
    <div className="flex flex-wrap gap-3">
      {url && <Button variant="outline" asChild><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink />Track Delivery</a></Button>}
      {order.uber_delivery_id && <Button variant="outline" disabled={busy} onClick={async () => {
        setBusy(true); setMessage("");
        try { await update({ data: { reference: order.reference } }); await refresh(); setMessage("Delivery refreshed. Reopen this order to see the latest status."); }
        catch (e) { setMessage(e instanceof Error ? e.message : "Refresh failed."); }
        finally { setBusy(false); }
      }}><RefreshCw />Refresh delivery</Button>}
    </div>
    {message && <p role="status">{message}</p>}
  </section>;
}