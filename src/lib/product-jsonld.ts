import { effectivePrice, isSoldOut } from "@/lib/storefront";

export interface JsonLdImage {
  url: string;
  width: number;
  height: number;
}

export interface JsonLdProductInput {
  name: string;
  slug: string;
  description: string;
  categoryName: string;
  price: number;
  salePrice: number | null;
  stock: number;
  images: JsonLdImage[];
  siteUrl: string;
  /** Address of the page in its language; defaults to the English one. */
  path?: string;
}

function schemaPrice(piasters: number): string {
  return (piasters / 100).toFixed(2);
}

/** Product structured data for the product page (schema.org Product + Offer). */
export function buildProductJsonLd(input: JsonLdProductInput): string {
  const url = `${input.siteUrl}${input.path ?? `/product/${input.slug}`}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    category: input.categoryName,
    brand: { "@type": "Brand", name: "KUKO ALMA" },
    image: input.images.map((image) => image.url),
    url,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "EGP",
      price: schemaPrice(effectivePrice(input)),
      availability: isSoldOut(input) ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "KUKO ALMA" },
    },
  };
  // Escape "<" so user/admin text can never close the script tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
