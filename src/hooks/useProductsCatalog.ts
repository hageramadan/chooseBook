"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getAllProducts, type ProductData, type ProductFilters } from "@/services/api";
import type { AppliedFilters } from "@/components/products/FilterSidebar";

export function parseCategoryIds(value: string | null): number[] {
  try {
    const parsed: unknown = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0))];
  } catch {
    return [];
  }
}

export function buildCatalogFilters(filters: AppliedFilters, page: number): ProductFilters {
  const query: ProductFilters = { page, per_page: 12 };
  if (filters.categoryIds?.length) query.categories = filters.categoryIds;
  if (filters.colors?.length) query.colors = filters.colors;
  if (filters.attribute_values?.length) query.attribute_values = filters.attribute_values;
  if (filters.brands?.length) query.brands = filters.brands;
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.price_range = [filters.minPrice ?? 0, filters.maxPrice ?? 1000000];
  }
  return query;
}

interface Selection {
  categoryKey: string | null;
  filters: AppliedFilters;
  page: number;
}

interface CatalogResult {
  key: string;
  products: ProductData[];
  lastPage: number;
  total: number;
}

export function useProductsCatalog(categoryKey: string | null, language: string) {
  const categoryIds = useMemo(() => parseCategoryIds(categoryKey), [categoryKey]);
  const [selection, setSelection] = useState<Selection>(() => ({
    categoryKey,
    filters: { categoryIds },
    page: 1,
  }));
  // URL changes apply immediately, without a request using the previous category/page.
  const activeSelection = useMemo(() => selection.categoryKey === categoryKey
    ? selection
    : { categoryKey, filters: { ...selection.filters, categoryIds }, page: 1 },
  [selection, categoryKey, categoryIds]);
  const requestKey = JSON.stringify({
    filters: buildCatalogFilters(activeSelection.filters, activeSelection.page),
    language,
  });
  const [result, setResult] = useState<CatalogResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const request = JSON.parse(requestKey) as { filters: ProductFilters; language: string };
    getAllProducts(request.filters, { signal: controller.signal, language: request.language })
      .then(({ products, pagination }) => {
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          products,
          lastPage: pagination?.last_page || 1,
          total: pagination?.total || 0,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Error loading products:", error);
        setResult({ key: requestKey, products: [], lastPage: 1, total: 0 });
      });
    return () => controller.abort();
  }, [requestKey]);

  const onFilterChange = useCallback((filters: AppliedFilters) => {
    setSelection((previous) => {
      if (previous.categoryKey === categoryKey && previous.page === 1 &&
        JSON.stringify(buildCatalogFilters(previous.filters, 1)) ===
        JSON.stringify(buildCatalogFilters(filters, 1))) return previous;
      return { categoryKey, filters, page: 1 };
    });
  }, [categoryKey]);

  const lastPage = result?.key === requestKey ? result.lastPage : 1;
  const onPageChange = useCallback((page: number) => {
    if (page < 1 || page > lastPage) return;
    setSelection({ ...activeSelection, page });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeSelection, lastPage]);

  return {
    filters: activeSelection.filters,
    currentPage: activeSelection.page,
    products: result?.products,
    total: result?.total || 0,
    lastPage,
    loading: result?.key !== requestKey,
    onFilterChange,
    onPageChange,
    categoryIds,
  };
}
