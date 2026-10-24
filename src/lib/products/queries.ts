import { useQuery } from "@tanstack/react-query";
import { getProducts, getAdminProducts } from "./api";
import { productSearchText, type LiveProduct } from "./model";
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
    product_type: p.product_type,
    featured: p.featured,
    new_arrival: p.new_arrival || p.tags.includes("New"),
    sold_units: p.sold_units ?? 0,
    created: Date.parse(p.created_at) || 0,
    searchText: productSearchText(p),
    facets: {
      Category: [p.category],
      Subcategory: [p.subcategory],
      Collection: [p.collection],
      "Shade family": [
        p.cosmetic_details?.shade_family ?? "",
        ...p.variants.filter((v) => v.active).map((v) => v.shade_family ?? ""),
      ],
      Undertone: [
        p.cosmetic_details?.undertone ?? "",
        ...p.variants.filter((v) => v.active).map((v) => v.undertone ?? ""),
      ],
      Finish: [p.cosmetic_details?.finish ?? ""],
      Coverage: [p.cosmetic_details?.coverage ?? ""],
      "Skin type": (p.cosmetic_details?.skin_type ?? "").split(",").map((s) => s.trim()),
      "Skin concern": (p.cosmetic_details?.skin_concern ?? "").split(",").map((s) => s.trim()),
    },
    shadeCount: new Set(p.variants.filter((v) => v.active && v.shade_name).map((v) => v.shade_name))
      .size,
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
