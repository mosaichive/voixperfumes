import p1 from "@/assets/p1.jpg";
import p2 from "@/assets/p2.jpg";
import p4 from "@/assets/p4.jpg";
import e1 from "@/assets/e1.jpg";
import e2 from "@/assets/e2.jpg";
import e3 from "@/assets/e3.jpg";
import e4 from "@/assets/e4.jpg";
import man from "@/assets/man.jpg";
import founder from "@/assets/founder.jpg";
import hero from "@/assets/hero.jpg";

export const img = { p1, p2, p4, e1, e2, e3, e4, man, founder, hero };

export type Product = {
  name: string;
  label: string;
  price: string;
  rating: number;
  reviews: number;
  image: string;
  alternate: string;
  campaign?: boolean;
  soldOut?: boolean;
};

export const products: Product[] = [
  { name: "Deeper Than Words", label: "Deeper Than Words", price: "$165 – $240", rating: 5, reviews: 48, image: p1, alternate: e1 },
  { name: "The Vatican", label: "The Vatican", price: "$185 – $260", rating: 5, reviews: 36, image: p2, alternate: e3 },
  { name: "The Apex", label: "Award-Winning Niche", price: "$195", rating: 5, reviews: 52, image: e2, alternate: p2, campaign: true },
  { name: "A Discovery Of Self", label: "Discovery", price: "$145 – $210", rating: 5, reviews: 29, image: p4, alternate: e3 },
  { name: "Scent Of A Queen", label: "For Her", price: "$175", rating: 4.8, reviews: 41, image: e1, alternate: e2 },
  { name: "Bad Influence", label: "Unisex", price: "$170", rating: 5, reviews: 33, image: e4, alternate: e1, soldOut: true },
];

export const stripA = [e1, e2, e3, e4, p2, p1];
export const stripB = [e3, e1, p2, e4, p4, e2];
export const stripC = [e1, p1, e2, e4, man];
