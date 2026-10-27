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

export const diffuserEditorial = { src: "/voix-diffuser-editorial.jpg", alt: "Amber reed diffuser on a sunlit stone console", objectPosition: "85% center" };
export const diffuserSetEditorial = { src: "/voix-diffuser-sets-hero.jpg", alt: "Room diffuser and refill on a warm gold tray", objectPosition: "87% center" };

export const stripA = [e1, diffuserEditorial, e3, e4, diffuserSetEditorial, p1];
export const stripB = [e3, e1, diffuserEditorial, e4, diffuserSetEditorial, e2];
export const stripC = [e1, diffuserEditorial, e2, diffuserSetEditorial, man];
