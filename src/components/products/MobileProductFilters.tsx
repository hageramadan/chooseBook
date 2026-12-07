"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import ProductFilters, { type AppliedFilters } from "./FilterSidebar";
import type { FilterOptionsState } from "@/hooks/useProductFilterOptions";
import { useTranslation } from "@/hooks/useTranslation";

interface MobileProductFiltersProps {
  filters: AppliedFilters;
  options: FilterOptionsState;
  onClose: () => void;
  onFilterChange: (filters: AppliedFilters) => void;
}

export function MobileProductFilters({ filters, options, onClose, onFilterChange }: MobileProductFiltersProps) {
  const { t } = useTranslation();
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black bg-opacity-50 transition-opacity duration-300" onClick={onClose} />
      <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl transition-transform duration-300 ease-out translate-y-0"
        style={{ maxHeight: "85vh", height: "auto" }}>
        <div className="flex justify-center pt-3 pb-2"><div className="w-12 h-1.5 bg-gray-300 rounded-full" /></div>
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center z-10 rounded-t-3xl">
          <h2 className="text-lg font-bold">{t("products.filterProducts")}</h2>
          <button onClick={onClose} aria-label={t("products.closeFilters")} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto pb-8" style={{ maxHeight: "calc(85vh - 120px)" }}>
          <ProductFilters options={options} initialFilters={filters} onFilterChange={onFilterChange} isMobile onClose={onClose} />
        </div>
      </div>
    </div>
  );
}
