"use client";

import { memo } from "react";
import { ProductsGrid } from "./ProductsGrid";
import Pagination from "./Pagination";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useTranslation } from "@/hooks/useTranslation";
import type { ProductData } from "@/services/api";

interface ProductsResultsProps {
  products?: ProductData[];
  loading: boolean;
  currentPage: number;
  lastPage: number;
  total: number;
  onPageChange: (page: number) => void;
}

export const ProductsResults = memo(function ProductsResults({
  products, loading, currentPage, lastPage, total, onPageChange,
}: ProductsResultsProps) {
  const { t } = useTranslation();
  if (loading) return <LoadingSpinner size="lg" text={t("products.loading")} />;
  if (!products?.length) return (
    <div className="text-center py-16">
      <p className="text-xl text-gray-600">{t("products.noProducts")}</p>
      <p className="text-gray-500 mt-2">{t("products.tryChangingFilters")}</p>
    </div>
  );
  return <>
    <ProductsGrid products={products} />
    <div className="mt-12">
      <Pagination currentPage={currentPage} lastPage={lastPage} onPageChange={onPageChange} total={total} />
    </div>
  </>;
});
