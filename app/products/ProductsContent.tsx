"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProductFilters from "@/components/products/FilterSidebar";
import { ProductsToolbar } from "@/components/products/ProductsToolbar";
import { ProductsResults } from "@/components/products/ProductsResults";
import { MobileProductFilters } from "@/components/products/MobileProductFilters";
import { useProductsCatalog } from "@/hooks/useProductsCatalog";
import { useProductFilterOptions } from "@/hooks/useProductFilterOptions";
import type { FilterOptionsState } from "@/hooks/useProductFilterOptions";
import { useLanguage } from "@/contexts/LanguageContext";
import type { AppliedFilters } from "@/components/products/FilterSidebar";

export default function ProductsContent() {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const categoryKey = searchParams.get("categories");
  const options = useProductFilterOptions(true, language);
  return <ProductsCatalog key={categoryKey} categoryKey={categoryKey} language={language} options={options} />;
}

function ProductsCatalog({ categoryKey, language, options }: {
  categoryKey: string | null;
  language: string;
  options: FilterOptionsState;
}) {
  const catalog = useProductsCatalog(categoryKey, language);
  const updateFilters = catalog.onFilterChange;
  const [desktopFiltersVersion, setDesktopFiltersVersion] = useState(0);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const openFilters = useCallback(() => setIsMobileFilterOpen(true), []);
  const closeFilters = useCallback(() => setIsMobileFilterOpen(false), []);
  const onFilterChange = useCallback((filters: AppliedFilters) => {
    updateFilters(filters);
    closeFilters();
  }, [updateFilters, closeFilters]);
  const onMobileFilterChange = useCallback((filters: AppliedFilters) => {
    onFilterChange(filters);
    setDesktopFiltersVersion((version) => version + 1);
  }, [onFilterChange]);
  const categoryName = options.categories.find((category) => category.id === catalog.categoryIds[0])?.name;

  return (
    <div className="min-h-screen page-with-padding">
      <div className="container mx-auto px-4 pb-16">
        <div className="flex gap-4">
          <div className="flex-1">
            <ProductsToolbar categoryName={categoryName} onOpenFilters={openFilters} />
            <ProductsResults products={catalog.products} loading={catalog.loading}
              currentPage={catalog.currentPage} lastPage={catalog.lastPage}
              total={catalog.total} onPageChange={catalog.onPageChange} />
          </div>
          <div className="hidden md:block">
            <ProductFilters key={desktopFiltersVersion} options={options} initialFilters={catalog.filters} onFilterChange={onFilterChange} />
          </div>
        </div>
      </div>
      {isMobileFilterOpen && (
        <MobileProductFilters filters={catalog.filters} options={options}
          onClose={closeFilters} onFilterChange={onMobileFilterChange} />
      )}
    </div>
  );
}
