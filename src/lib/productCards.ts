import type { ProductData } from "@/services/api";

interface VariantAttribute {
  id: number;
  attribute_type: {
    id: number;
    name: string;
  };
  value: string;
  meta: {
    color?: string;
  } | null;
}

interface ProductVariant {
  id: number;
  sku: string | null;
  price: number;
  has_discount: boolean;
  discount_type: string | null;
  discount_value: number | null;
  price_after_discount: number;
  quantity: number | null;
  is_active: boolean;
  is_most_selling:boolean;
  variant_image: string | null;
  attributes: VariantAttribute[];
}

// تعريف نوع المنتج المحول للبطاقة
interface TransformedProductCard {
  id: string;
  name: string;
  price: number;
  image: string;
  hoverImage: string;
  href: string;
  originalPrice?: number;
  discount?: number;
  colors?: Array<{ color: string; name: string }>;
  rating?: number;
  reviewsCount?: number;
  isBestSeller?: boolean;
  hasVariants?: boolean;
  variants?: ProductVariant[];
  variantId?: number | null;
  quantity?: number | null; // ✅ إضافة الكمية
}

const extractColorsFromVariants = (
  variants: ProductVariant[],
): Array<{ color: string; name: string }> => {
  const colorMap = new Map<string, string>();

  if (!variants || variants.length === 0) return [];

  variants.forEach((variant) => {
    if (variant.attributes && Array.isArray(variant.attributes)) {
      variant.attributes.forEach((attr: VariantAttribute) => {
        if (
          attr.attribute_type?.name === "اللون" &&
          attr.value &&
          attr.meta?.color
        ) {
          if (!colorMap.has(attr.value)) {
            colorMap.set(attr.value, attr.meta.color);
          }
        }
      });
    }
  });

  return Array.from(colorMap.entries()).map(([name, color]) => ({
    name: name,
    color: color,
  }));
};

export const transformProductForCard = (product: ProductData): TransformedProductCard => {
  let colors: Array<{ color: string; name: string }> = [];

  if (
    product.has_variants &&
    product.variants &&
    product.variants.length > 0
  ) {
    colors = extractColorsFromVariants(product.variants as ProductVariant[]);
  }

  const cleanImageUrl = (url: string) => {
    if (!url) return "/placeholder-image.jpg";
    if (url.startsWith("/storage")) {
      return `https://admin.ekhtarktabak.com${url}`;
    }
    return `https://admin.ekhtarktabak.com/storage${url}`;
  };

  // ✅ استخراج الكمية من المنتج
  // إذا كان المنتج له متغيرات، نأخذ الكمية من أول متغير
  let quantity: number | null = null;
  if (product.has_variants && product.variants && product.variants.length > 0) {
    quantity = (product.variants[0] as ProductVariant)?.quantity ?? null;
  } else {
    // إذا لم يكن له متغيرات، نأخذ الكمية من المنتج نفسه
    quantity = product.quantity ?? null;
  }

  return {
    id: product.id.toString(),
    name: product.name,
    price: product.pricing.final_price,
    image: cleanImageUrl(product.images?.[0]),
    hoverImage: product.images?.[1]
      ? cleanImageUrl(product.images[1])
      : cleanImageUrl(product.images?.[0]),
    href: `/product/${product.id}`,
    originalPrice: product.pricing.has_discount
      ? product.pricing.price
      : undefined,
    discount: product.pricing.has_discount
      ? Math.round(
          ((product.pricing.price -
            (product.pricing.price_after_discount || 0)) /
            product.pricing.price) *
            100,
        )
      : undefined,
    colors: colors,
    rating: product.avg_rating || 0,
    reviewsCount: product.total_reviews || 0,
    isBestSeller: product.is_most_selling,
    hasVariants: product.has_variants || false,
    variants: product.variants || [],
    // ✅ إضافة الكمية للمنتج المحول
    quantity: quantity,
  };
};
