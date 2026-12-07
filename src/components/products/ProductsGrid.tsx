"use client";

import { memo, useMemo } from "react";
import { ProductCard } from "./ProductCard";
import { transformProductForCard } from "@/lib/productCards";
import type { ProductData } from "@/services/api";

export const ProductsGrid = memo(function ProductsGrid({ products }: { products: ProductData[] }) {
  const cards = useMemo(() => products.map(transformProductForCard), [products]);
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-6">
      {cards.map((card) => (
        <div key={card.id} className="flex justify-center w-full">
          <ProductCard {...card} variants={card.variants || []} variantId={card.variantId || null} />
        </div>
      ))}
    </div>
  );
});
