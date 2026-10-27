import { useCatalog } from "@/lib/products/queries";
import { CollectionGrid } from "./Collection";
export function LiveCollectionGrid({
  category,
  showCategoryFilter,
}: {
  category?: string | undefined;
  showCategoryFilter?: boolean | undefined;
}) {
  const query = useCatalog();
  const products = query.data.filter(
    (p) =>
      !["room_diffuser", "diffuser_set"].includes(p.product_type) &&
      (!category || p.tags.includes(category as (typeof p.tags)[number])),
  );
  if (query.isPending)
    return (
      <div className="wrap py-24 text-center" role="status">
        Loading fragrances…
      </div>
    );
  if (query.isError)
    return (
      <div className="wrap py-24 text-center" role="alert">
        Fragrances could not be loaded.{" "}
        <button className="underline" onClick={() => void query.refetch()}>
          Try again
        </button>
      </div>
    );
  return (
    <CollectionGrid
      products={products}
      floor={Math.min(300, ...products.map((p) => p.min))}
      ceil={Math.max(6550, ...products.map((p) => p.max ?? p.min))}
      showCategoryFilter={Boolean(showCategoryFilter)}
    />
  );
}
