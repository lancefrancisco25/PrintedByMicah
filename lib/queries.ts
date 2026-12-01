import { createPublicClient } from '@/lib/supabase/public';
import type { Database } from '@/types/database';

export type CatalogueRow = Database['public']['Tables']['catalogues']['Row'];
export type SelectionRow = Database['public']['Tables']['selections']['Row'];
export type DesignRow = Database['public']['Tables']['designs']['Row'];
export type MerchTypeRow = Database['public']['Tables']['merch_types']['Row'];
export type MaterialRow = Database['public']['Tables']['materials']['Row'];
export type VariationRow = Database['public']['Tables']['variations']['Row'];
export type DesignSlotRow = Database['public']['Tables']['design_slots']['Row'];

export interface CatalogueWithCount extends CatalogueRow {
  designCount: number;
  selectionCount: number;
  shortTag: string;
}

export interface HomePageData {
  catalogues: CatalogueWithCount[];
  selections: SelectionRow[];
  heroSelections: SelectionRow[];
  featuredSelections: SelectionRow[];
  merchTypes: MerchTypeRow[];
  totalDesigns: number;
  totalSelections: number;
  dbError: string | null;
}

export interface CataloguesExplorerData {
  catalogues: CatalogueWithCount[];
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
  materials: MaterialRow[];
  variations: VariationRow[];
  designSlots: DesignSlotRow[];
  dbError: string | null;
}

export interface CatalogueDetailData {
  catalogue: CatalogueRow | null;
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
  materials: MaterialRow[];
  variations: VariationRow[];
  designSlots: DesignSlotRow[];
  dbError: string | null;
}

export interface DesignRedirectTarget {
  catalogueCode: string | null;
  selectionCode: string | null;
  designCode: string;
  found: boolean;
}

export function getSchoolShortTag(code: string): string {
  const lower = code.toLowerCase();
  if (lower.includes('admu')) return 'ADMU';
  if (lower.includes('dlsu')) return 'DLSU';
  if (lower.includes('up')) return 'UP';
  if (lower.includes('ust')) return 'UST';
  return code.toUpperCase();
}

export function formatPeso(amount: number): string {
  return `₱${Number(amount).toLocaleString('en-PH', {
    minimumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getGenericSelectionCode(catalogueCode: string): string {
  return `${catalogueCode}-generic`;
}

/**
 * Fetch all active variations in deterministic 1,000-row pages so PostgREST's
 * default max_rows=1000 cap never silently truncates the 2,592-row table.
 */
async function fetchAllActiveVariations(
  designIds?: number[]
): Promise<{ data: VariationRow[]; error: string | null }> {
  const supabase = createPublicClient();
  const pageSize = 1000;
  const allRows: VariationRow[] = [];

  if (designIds && designIds.length === 0) {
    return { data: [], error: null };
  }

  // When scoped to one catalogue (<=132 designs -> <=792 variations), chunk designIds
  if (designIds && designIds.length <= 160) {
    const { data, error } = await supabase
      .from('variations')
      .select('*')
      .eq('is_active', true)
      .in('design_id', designIds)
      .order('variation_id', { ascending: true })
      .limit(1000);

    if (error) return { data: [], error: error.message };
    return { data: data ?? [], error: null };
  }

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('variations')
      .select('*')
      .eq('is_active', true)
      .order('variation_id', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) return { data: [], error: error.message };
    const batch = data ?? [];
    allRows.push(...batch);
    if (batch.length < pageSize) break;
  }

  return { data: allRows, error: null };
}

export async function getHomePageData(): Promise<HomePageData> {
  const supabase = createPublicClient();

  const [catRes, selRes, desRes, merchRes] = await Promise.all([
    supabase
      .from('catalogues')
      .select('*')
      .eq('is_active', true)
      .order('catalogue_id', { ascending: true }),
    supabase
      .from('selections')
      .select('*')
      .eq('is_active', true)
      .order('selection_id', { ascending: true })
      .limit(1000),
    supabase
      .from('designs')
      .select('*')
      .eq('is_active', true)
      .order('design_id', { ascending: true })
      .limit(1000),
    supabase
      .from('merch_types')
      .select('*')
      .eq('is_active', true)
      .order('merch_type_id', { ascending: true }),
  ]);

  const firstError =
    catRes.error || selRes.error || desRes.error || merchRes.error;

  if (firstError) {
    return {
      catalogues: [],
      selections: [],
      heroSelections: [],
      featuredSelections: [],
      merchTypes: [],
      totalDesigns: 0,
      totalSelections: 0,
      dbError: firstError.message,
    };
  }

  const cataloguesRaw = catRes.data ?? [];
  const selectionsRaw = selRes.data ?? [];
  const designsRaw = desRes.data ?? [];
  const merchTypes = merchRes.data ?? [];

  const designCounts = new Map<number, number>();
  for (const d of designsRaw) {
    designCounts.set(d.catalogue_id, (designCounts.get(d.catalogue_id) ?? 0) + 1);
  }

  const selectionCounts = new Map<number, number>();
  for (const s of selectionsRaw) {
    selectionCounts.set(
      s.catalogue_id,
      (selectionCounts.get(s.catalogue_id) ?? 0) + 1
    );
  }

  const catalogues: CatalogueWithCount[] = cataloguesRaw.map((cat) => ({
    ...cat,
    designCount: designCounts.get(cat.catalogue_id) ?? 0,
    selectionCount: selectionCounts.get(cat.catalogue_id) ?? 0,
    shortTag: getSchoolShortTag(cat.catalogue_code),
  }));

  // Pick 1 representative player sheet per active school for the hero collage
  const heroSelections: SelectionRow[] = [];
  for (const cat of cataloguesRaw) {
    const match = selectionsRaw.find(
      (s) => s.catalogue_id === cat.catalogue_id
    );
    if (match) heroSelections.push(match);
  }

  // Pick 8 curated player sheets across schools (distinct from heroSelections)
  const featuredSelections: SelectionRow[] = [];
  for (const cat of cataloguesRaw) {
    const catSelections = selectionsRaw.filter(
      (s) =>
        s.catalogue_id === cat.catalogue_id &&
        !heroSelections.some((h) => h.selection_id === s.selection_id)
    );
    featuredSelections.push(...catSelections.slice(0, 2));
  }

  return {
    catalogues,
    selections: selectionsRaw,
    heroSelections: heroSelections.slice(0, 4),
    featuredSelections: featuredSelections.slice(0, 8),
    merchTypes,
    totalDesigns: designsRaw.length,
    totalSelections: selectionsRaw.length,
    dbError: null,
  };
}

export async function getCataloguesExplorerData(): Promise<CataloguesExplorerData> {
  const supabase = createPublicClient();

  const [catRes, selRes, desRes, merchRes, matRes, slotRes, varRes] =
    await Promise.all([
      supabase
        .from('catalogues')
        .select('*')
        .eq('is_active', true)
        .order('catalogue_id', { ascending: true }),
      supabase
        .from('selections')
        .select('*')
        .eq('is_active', true)
        .order('selection_id', { ascending: true })
        .limit(1000),
      supabase
        .from('designs')
        .select('*')
        .eq('is_active', true)
        .order('design_id', { ascending: true })
        .limit(1000),
      supabase
        .from('merch_types')
        .select('*')
        .eq('is_active', true)
        .order('merch_type_id', { ascending: true }),
      supabase
        .from('materials')
        .select('*')
        .eq('is_active', true)
        .order('material_id', { ascending: true })
        .limit(1000),
      supabase
        .from('design_slots')
        .select('*')
        .order('slot_id', { ascending: true }),
      fetchAllActiveVariations(),
    ]);

  const firstError =
    catRes.error?.message ||
    selRes.error?.message ||
    desRes.error?.message ||
    merchRes.error?.message ||
    matRes.error?.message ||
    slotRes.error?.message ||
    varRes.error;

  if (firstError) {
    return {
      catalogues: [],
      selections: [],
      designs: [],
      merchTypes: [],
      materials: [],
      variations: [],
      designSlots: [],
      dbError: firstError,
    };
  }

  const cataloguesRaw = catRes.data ?? [];
  const selections = selRes.data ?? [];
  const designs = desRes.data ?? [];

  const designCounts = new Map<number, number>();
  for (const d of designs) {
    designCounts.set(d.catalogue_id, (designCounts.get(d.catalogue_id) ?? 0) + 1);
  }

  const selectionCounts = new Map<number, number>();
  for (const s of selections) {
    selectionCounts.set(
      s.catalogue_id,
      (selectionCounts.get(s.catalogue_id) ?? 0) + 1
    );
  }

  const catalogues: CatalogueWithCount[] = cataloguesRaw.map((cat) => ({
    ...cat,
    designCount: designCounts.get(cat.catalogue_id) ?? 0,
    selectionCount: selectionCounts.get(cat.catalogue_id) ?? 0,
    shortTag: getSchoolShortTag(cat.catalogue_code),
  }));

  return {
    catalogues,
    selections,
    designs,
    merchTypes: merchRes.data ?? [],
    materials: matRes.data ?? [],
    variations: varRes.data,
    designSlots: slotRes.data ?? [],
    dbError: null,
  };
}

export async function getCatalogueDetailByCode(
  code: string
): Promise<CatalogueDetailData> {
  const supabase = createPublicClient();

  const catRes = await supabase
    .from('catalogues')
    .select('*')
    .eq('catalogue_code', code)
    .eq('is_active', true)
    .maybeSingle();

  if (catRes.error) {
    return {
      catalogue: null,
      selections: [],
      designs: [],
      merchTypes: [],
      materials: [],
      variations: [],
      designSlots: [],
      dbError: catRes.error.message,
    };
  }

  if (!catRes.data) {
    return {
      catalogue: null,
      selections: [],
      designs: [],
      merchTypes: [],
      materials: [],
      variations: [],
      designSlots: [],
      dbError: null,
    };
  }

  const catalogue = catRes.data;

  const [selRes, desRes, merchRes, matRes, slotRes] = await Promise.all([
    supabase
      .from('selections')
      .select('*')
      .eq('catalogue_id', catalogue.catalogue_id)
      .eq('is_active', true)
      .order('selection_id', { ascending: true })
      .limit(500),
    supabase
      .from('designs')
      .select('*')
      .eq('catalogue_id', catalogue.catalogue_id)
      .eq('is_active', true)
      .order('design_id', { ascending: true })
      .limit(500),
    supabase
      .from('merch_types')
      .select('*')
      .eq('is_active', true)
      .order('merch_type_id', { ascending: true }),
    supabase
      .from('materials')
      .select('*')
      .eq('is_active', true)
      .order('material_id', { ascending: true })
      .limit(1000),
    supabase
      .from('design_slots')
      .select('*')
      .order('slot_id', { ascending: true }),
  ]);

  const designs = desRes.data ?? [];
  const varRes = await fetchAllActiveVariations(designs.map((d) => d.design_id));

  const firstError =
    selRes.error?.message ||
    desRes.error?.message ||
    merchRes.error?.message ||
    matRes.error?.message ||
    slotRes.error?.message ||
    varRes.error;

  return {
    catalogue,
    selections: selRes.data ?? [],
    designs,
    merchTypes: merchRes.data ?? [],
    materials: matRes.data ?? [],
    variations: varRes.data,
    designSlots: slotRes.data ?? [],
    dbError: firstError ?? null,
  };
}

export async function getDesignRedirectTarget(
  designCode: string
): Promise<DesignRedirectTarget> {
  const supabase = createPublicClient();

  const desRes = await supabase
    .from('designs')
    .select('design_code, catalogue_id, selection_id')
    .eq('design_code', designCode)
    .eq('is_active', true)
    .maybeSingle();

  if (desRes.error || !desRes.data) {
    return {
      catalogueCode: null,
      selectionCode: null,
      designCode,
      found: false,
    };
  }

  const design = desRes.data;
  const [catRes, selRes] = await Promise.all([
    supabase
      .from('catalogues')
      .select('catalogue_code')
      .eq('catalogue_id', design.catalogue_id)
      .maybeSingle(),
    design.selection_id
      ? supabase
          .from('selections')
          .select('selection_code')
          .eq('selection_id', design.selection_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const catalogueCode = catRes.data?.catalogue_code ?? null;
  const selectionCode =
    selRes.data?.selection_code ??
    (catalogueCode ? getGenericSelectionCode(catalogueCode) : null);

  return {
    catalogueCode,
    selectionCode,
    designCode: design.design_code,
    found: Boolean(catalogueCode),
  };
}
