import type { CollectionProduct } from "./Collection";
import { img } from "./data";
import queen from "@/assets/queen.jpg";
import empress from "@/assets/empress.jpg";
import paris from "@/assets/paris.jpg";
import black from "@/assets/m-black.jpg";
import apex from "@/assets/m-apex.jpg";
import beast from "@/assets/m-beast.jpg";
import strong from "@/assets/m-strong.jpg";
import oud from "@/assets/m-oud.jpg";
import leather from "@/assets/m-leather.jpg";
import voyager from "@/assets/m-voyager.jpg";

export type Tag = "Body Care" | "Collections" | "Limited Editions" | "Men" | "New" | "Unisex" | "Women";
export type CatalogProduct = CollectionProduct & { tags: Tag[] };

const p = (x: Omit<CatalogProduct, "category">): CatalogProduct => ({ ...x, category: x.tags.join(" · ") });

/** Single source of truth for every collection page. Photos are placeholders reused from existing assets. */
export const catalog: CatalogProduct[] = [
  p({ name: "Scent of A Queen", tags: ["Women"], badge: "Pour Femme Icon", min: 650, max: 1450, rating: 5, reviews: 21, image: queen, alt: img.e1, soldOut: true, added: 1 }),
  p({ name: "The Empress", tags: ["Women"], badge: "Pour Femme", min: 1650, rating: 5, reviews: 5, image: empress, alt: img.e2, added: 3 }),
  p({ name: "Take Me To Paris", tags: ["Women"], badge: "Gourmand Favourite", min: 1650, rating: 5, reviews: 7, image: paris, alt: img.e4, added: 2 }),
  p({ name: "Black Excellence", tags: ["Limited Editions", "Men"], badge: "Limited Edition", min: 6550, rating: 5, reviews: 17, image: black, alt: img.man, added: 5 }),
  p({ name: "The Apex", tags: ["Men"], badge: "The Pinnacle", min: 2900, rating: 5, reviews: 15, image: apex, alt: img.e2, added: 4 }),
  p({ name: "The Beast", tags: ["New", "Limited Editions", "Men"], badge: "New", min: 3000, rating: 5, reviews: 6, image: beast, alt: img.e4, added: 9 }),
  p({ name: "Eau De Strong", tags: ["Limited Editions", "Men"], badge: "Limited Edition", min: 1300, rating: 5, reviews: 8, image: strong, alt: img.e3, added: 6 }),
  p({ name: "Deeper Than Words", tags: ["Men"], badge: "Oriental Woody", min: 550, max: 1550, rating: 5, reviews: 12, image: img.p1, alt: img.e1, added: 1 }),
  p({ name: "Another Face of OUD Elixir", tags: ["Men"], badge: "Signature Oud", min: 900, max: 1450, rating: 5, reviews: 4, image: oud, alt: img.e4, added: 3 }),
  p({ name: "El Patron", tags: ["Men"], badge: "Nightlife", min: 2050, rating: 5, reviews: 5, image: img.p2, alt: img.man, added: 7 }),
  p({ name: "Leather To Excellence", tags: ["Men"], badge: "Leather Signature", min: 1550, rating: 5, reviews: 13, image: leather, alt: img.e3, added: 2 }),
  p({ name: "The Voyager", tags: ["Limited Editions", "Men"], badge: "Limited Edition", min: 2050, rating: 5, reviews: 5, image: voyager, alt: img.e2, added: 8 }),
  p({ name: "Bad Influence", tags: ["Unisex"], badge: "Unisex", min: 1700, rating: 5, reviews: 33, image: img.e4, alt: img.e1, soldOut: true, added: 10 }),
  p({ name: "The Vatican", tags: ["Unisex"], badge: "Sacred Woods", min: 1850, max: 2600, rating: 5, reviews: 36, image: img.p2, alt: img.e3, added: 11 }),
  p({ name: "Supernova", tags: ["New", "Unisex"], badge: "New", min: 1650, rating: 5, reviews: 3, image: img.e2, alt: img.e4, added: 20 }),
  p({ name: "Fountain of Youth", tags: ["Limited Editions", "Unisex"], badge: "Limited Edition", min: 2400, rating: 5, reviews: 9, image: img.e3, alt: img.e1, added: 12 }),
  p({ name: "If Sex Was A Perfume", tags: ["Unisex"], badge: "Sensual", min: 1500, rating: 5, reviews: 14, image: img.e1, alt: img.e2, added: 13 }),
  p({ name: "Déjà Vu", tags: ["Limited Editions", "Unisex"], badge: "Limited Edition", min: 2200, rating: 5, reviews: 6, image: img.p4, alt: img.e3, added: 14 }),
  p({ name: "Soo Much Fun", tags: ["Unisex"], badge: "Playful", min: 1200, rating: 5, reviews: 8, image: img.p1, alt: img.e4, added: 15 }),
  p({ name: "Tulaale", tags: ["Limited Editions", "Unisex"], badge: "Limited Edition", min: 2500, rating: 5, reviews: 4, image: img.e4, alt: img.man, added: 16 }),
  p({ name: "KENTE Collection", tags: ["Collections"], badge: "Gift Set", min: 3200, rating: 5, reviews: 7, image: img.p4, alt: img.e1, added: 17 }),
  p({ name: "Petit Atelier", tags: ["Collections"], badge: "Miniatures", min: 950, rating: 5, reviews: 11, image: img.e2, alt: img.e3, added: 18 }),
  p({ name: "A Discovery Of Self", tags: ["Collections"], badge: "Discovery", min: 1450, max: 2100, rating: 5, reviews: 29, image: img.p4, alt: img.e3, added: 19 }),
  p({ name: "Discovery Collection", tags: ["Collections"], badge: "Sample Set", min: 600, rating: 5, reviews: 18, image: img.e3, alt: img.e2, added: 21 }),
  p({ name: "Parfum Shea Butter", tags: ["Body Care"], badge: "Body Care", min: 450, rating: 5, reviews: 10, image: img.e1, alt: img.e4, added: 22 }),
];

export const byTag = (t: Tag) => catalog.filter((x) => x.tags.includes(t));
