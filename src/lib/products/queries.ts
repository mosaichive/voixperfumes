import { useQuery } from "@tanstack/react-query";
import { getProducts, getAdminProducts } from "./api";
import type { LiveProduct } from "./model";
export const productsKey = ["live-products"] as const;
export function useProducts(admin = false) {
  return useQuery({
    queryKey: [...productsKey, admin ? "admin" : "public"],
    queryFn: () => (admin ? getAdminProducts() : getProducts()),
    staleTime: 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
export function toCollectionProduct(p: LiveProduct) {
  return {
    id: p.id,
    slug: p.slug,
    has_sizes: p.has_sizes,
    name: p.name,
    category: p.tags.join(" · "),
    tags: p.tags,
    badge: p.badge,
    min: p.price,
    ...(p.max_price === null ? {} : { max: p.max_price }),
    rating: p.rating,
    reviews: p.reviews,
    image: p.primary_image_url,
    alt: p.hover_image_url ?? "",
    soldOut: p.stock === 0,
    added: p.sort_order,
  };
}
export function useCatalog() {
  const query = useProducts();
  return { ...query, data: (query.data ?? []).map(toCollectionProduct) };
}
