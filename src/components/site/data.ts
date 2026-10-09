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
  id: string;
  slug: string;
  has_sizes: boolean;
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

export const stripA = [e1, e2, e3, e4, p2, p1];
export const stripB = [e3, e1, p2, e4, p4, e2];
export const stripC = [e1, p1, e2, e4, man];
