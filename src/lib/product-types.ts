export type ProductOption = { name: string; type: string; values: { id: number; title: string }[] };
export type ProductVariant = { id: number; title: string; price: number; available: boolean; options: number[] };
export type Product = {
  id: string;
  title: string;
  description: string;
  url: string;
  images: { src: string; variantIds: number[] }[];
  options: ProductOption[];
  variants: ProductVariant[];
  minPrice: number;
  tags: string[];
};
export type CatalogResult = { products: Product[]; error?: string };
