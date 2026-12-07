"use client";

import Link from "next/link";
import { VscSettings } from "react-icons/vsc";
import { useTranslation } from "@/hooks/useTranslation";

interface ProductsToolbarProps {
  categoryName?: string;
  onOpenFilters: () => void;
}

export function ProductsToolbar({ categoryName, onOpenFilters }: ProductsToolbarProps) {
  const { t } = useTranslation();
  return (
    <div className="rounded-[8px] mb-6">
      <div className="flex justify-between items-start sm:items-center gap-4">
        <div className="flex items-end gap-1">
          <Link href="/" className="text-[#726C6C] text-xl">{t("products.home")}</Link>
          <span>/</span>
          <h1 className="text-base md:text-xl font-bold text-[#180100] line-clamp-1">
            {categoryName ? ` ${categoryName}` : t("products.allProducts")}
          </h1>
        </div>
        <button type="button" onClick={onOpenFilters}
          aria-label={t("products.filterProducts")}
          className="md:hidden flex items-center gap-2 px-4 py-2 bg-main rounded-[8px] hover:bg-gray-200 transition-colors">
          <VscSettings className="w-6 h-6 text-white" />
        </button>
      </div>
    </div>
  );
}
