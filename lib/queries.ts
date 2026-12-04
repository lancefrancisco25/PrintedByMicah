import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface CatalogueRow {
  catalogue_id: number;
  catalogue_code: string;
  catalogue_name: string;
  catalogue_description: string | null;
  banner_image: string | null;
}

export interface SelectionRow {
  selection_id: number;
  catalogue_id: number;
  selection_code: string;
  selection_name: string;
  selection_description: string | null;
  display_image: string | null;
}

export interface FeaturedDesignRow {
  design_id: number;
  design_code: string;
  design_name: string;
  catalogue_id: number;
}

export interface DesignRow {
  design_id: number;
  catalogue_id: number;
  selection_id: number | null;
  slot_id: number | null;
  design_code: string;
  design_name: string;
}

export interface MerchTypeRow {
  merch_type_id: number;
  merch_code: string;
  merch_name: string;
  category: Database['public']['Tables']['merch_types']['Row']['category'];
  base_price: number;
  requires_size_color: boolean;
  allows_back_design: boolean;
  back_design_fee: number;
}

export interface MaterialRow {
  material_id: number;
  merch_type_id: number;
  material_name: string;
  size: string;
  color: string;
  additional_price: number;
  stock: number;
}

export interface VariationRow {
  variation_id: number;
  design_id: number;
  merch_type_id: number;
  price_override: number | null;
  is_active: boolean;
}

export interface CatalogueWithCount extends CatalogueRow {
  shortTag: string;
}

export interface HomePageData {
  catalogues: CatalogueWithCount[];
  heroSelections: SelectionRow[];
  featuredSelections: SelectionRow[];
  merchTypes: MerchTypeRow[];
  featuredDesigns: FeaturedDesignRow[];
  dbError: string | null;
}

export interface CataloguesExplorerData {
  catalogues: CatalogueWithCount[];
  selections: SelectionRow[];
  merchTypes: MerchTypeRow[];
  genericCatalogueIds: number[];
  dbError: string | null;
}

export interface CatalogueDetailData {
  catalogue: CatalogueRow | null;
  selections: SelectionRow[];
  merchTypes: MerchTypeRow[];
  hasGenericDesigns: boolean;
  dbError: string | null;
}

export interface DesignRedirectTarget {
  catalogueCode: string | null;
  selectionCode: string | null;
  designCode: string;
  found: boolean;
}

export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
    );
  }

  return createSupabaseClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getSchoolShortTag(catalogueCode: string): string {
  const lower = catalogueCode.toLowerCase();
  if (lower.includes('admu')) return 'ADMU';
  if (lower.includes('dlsu')) return 'DLSU';
  if (lower.includes('up-')) return 'UP';
  if (lower.includes('ust')) return 'UST';
  return catalogueCode.toUpperCase();
}

export function formatPeso(amount: number): string {
  const numeric = Number(amount) || 0;
  return `₱${numeric.toLocaleString('en-PH', {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getGenericSelectionCode(catalogueCode: string): string {
  return `${getSchoolShortTag(catalogueCode).toLowerCase()}-generic`;
}
