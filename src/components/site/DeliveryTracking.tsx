import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deliveryTrackingUrl } from "@/lib/commerce/delivery";

export type CustomerDelivery = {
  delivery_method?: string | null;
  uber_status?: string | null;
  uber_estimated_delivery?: string | null;
  uber_tracking_url?: string | null;
};
export function DeliveryTracking({ delivery }: { delivery: CustomerDelivery }) {
  if (delivery.delivery_method !== "uber") return null;
  const url = deliveryTrackingUrl(delivery.uber_tracking_url);
  return <div className="space-y-3 border-t border-line-dark pt-4 text-sm text-gold-soft">
    <h2 className="text-xl text-cream">Uber Delivery</h2>
    <p>{delivery.uber_status ?? "Awaiting payment"}</p>
    {delivery.uber_estimated_delivery && <p>Estimated delivery: {new Date(delivery.uber_estimated_delivery).toLocaleString("en-GB", { timeZone: "Africa/Accra" })}</p>}
    {url && <Button variant="outline" asChild><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink />Track Delivery</a></Button>}
  </div>;
}