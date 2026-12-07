"use client";

import { useEffect, useState } from "react";
import { getCategories, getColors, getSizes, getBrands } from "@/services/api";
import type { CategoryOption, ColorOption, SizeOption, BrandOption } from "@/components/products/FilterSidebar";

export interface FilterOptionsState {
  categories: CategoryOption[];
  colors: ColorOption[];
  sizes: SizeOption[];
  brands: BrandOption[];
}

const EMPTY_FILTER_OPTIONS: FilterOptionsState = {
  categories: [],
  colors: [],
  sizes: [],
  brands: [],
};

// Share concurrent loads (including development Strict Mode), without keeping stale options.
const pendingOptions = new Map<string, Promise<FilterOptionsState>>();

function loadFilterOptions(language?: string): Promise<FilterOptionsState> {
  const key = language || "";
  const existing = pendingOptions.get(key);
  if (existing) return existing;
  const request = Promise.all([
    getCategories(language), getColors(), getSizes(), getBrands(),
  ]).then(([categories, colors, sizes, brands]) => ({ categories, colors, sizes, brands }))
    .finally(() => { pendingOptions.delete(key); });
  pendingOptions.set(key, request);
  return request;
}

export function useProductFilterOptions(enabled = true, language?: string): FilterOptionsState {
  const [options, setOptions] = useState<FilterOptionsState>(EMPTY_FILTER_OPTIONS);

  useEffect(() => {
    if (!enabled) return;
    let isMounted = true;

    (async () => {
      try {
        const loadedOptions = await loadFilterOptions(language);

        if (isMounted) {
          setOptions(loadedOptions);
        }
      } catch (error) {
        console.error('Error loading filters data:', error);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [enabled, language]);

  return options;
}

