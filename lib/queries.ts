import { createPublicClient } from '@/lib/supabase/public';
import type { Database } from '@/types/database';

export type CatalogueRow = Database['public']['Tables']['catalogues']['Row'];
export type SelectionRow = Database['public']['Tables']['selections']['Row'];
export type DesignRow = Database['public']['Tables']['designs']['Row'];
export type MerchTypeRow = Database['public']['Tables']['merch_types']['Row'];
export type DesignSlotRow = Database['public']['Tables']['design_slots']['Row'];

export interface CatalogueWithCount extends CatalogueRow {
  designCount: number;
  selectionCount: number;
  shortTag: string;
}

export interface HomePageData {
  catalogues: CatalogueWithCount[];
  heroDesigns: DesignRow[];
  featuredDesigns: DesignRow[];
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
  designSlots: DesignSlotRow[];
  dbError: string | null;
}

export interface CatalogueDetailData {
  catalogue: CatalogueRow | null;
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
  designSlots: DesignSlotRow[];
  dbError: string | null;
}

export interface DesignPreviewData {
  design: DesignRow | null;
  catalogue: CatalogueRow | null;
  selection: SelectionRow | null;
  merchTypes: MerchTypeRow[];
  dbError: string | null;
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
      .select('selection_id, catalogue_id')
      .eq('is_active', true)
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
      heroDesigns: [],
      featuredDesigns: [],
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

  // Pick 1 representative design per active school for the hero collage
  const heroDesigns: DesignRow[] = [];
  for (const cat of cataloguesRaw) {
    const match = designsRaw.find(
      (d) => d.catalogue_id === cat.catalogue_id && d.selection_id !== null
    );
    if (match) heroDesigns.push(match);
  }

  // Pick 8 curated designs across schools (1 player + 1 school/slot variety per school)
  const featuredDesigns: DesignRow[] = [];
  for (const cat of cataloguesRaw) {
    const catDesigns = designsRaw.filter(
      (d) => d.catalogue_id === cat.catalogue_id
    );
    const playerDesign = catDesigns.find(
      (d) => d.selection_id !== null && !heroDesigns.some((h) => h.design_id === d.design_id)
    ) ?? catDesigns.find((d) => d.selection_id !== null);
    const schoolGraphic = catDesigns.find((d) => d.selection_id === null);
    if (playerDesign) featuredDesigns.push(playerDesign);
    if (schoolGraphic) featuredDesigns.push(schoolGraphic);
  }

  return {
    catalogues,
    heroDesigns: heroDesigns.slice(0, 4),
    featuredDesigns: featuredDesigns.slice(0, 8),
    merchTypes,
    totalDesigns: designsRaw.length,
    totalSelections: selectionsRaw.length,
    dbError: null,
  };
}

export async function getCataloguesExplorerData(): Promise<CataloguesExplorerData> {
  const supabase = createPublicClient();

  const [catRes, selRes, desRes, merchRes, slotRes] = await Promise.all([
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
      .from('design_slots')
      .select('*')
      .order('slot_id', { ascending: true }),
  ]);

  const firstError =
    catRes.error ||
    selRes.error ||
    desRes.error ||
    merchRes.error ||
    slotRes.error;

  if (firstError) {
    return {
      catalogues: [],
      selections: [],
      designs: [],
      merchTypes: [],
      designSlots: [],
      dbError: firstError.message,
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
      designSlots: [],
      dbError: null,
    };
  }

  const catalogue = catRes.data;

  const [selRes, desRes, merchRes, slotRes] = await Promise.all([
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
      .from('design_slots')
      .select('*')
      .order('slot_id', { ascending: true }),
  ]);

  const firstError =
    selRes.error || desRes.error || merchRes.error || slotRes.error;

  return {
    catalogue,
    selections: selRes.data ?? [],
    designs: desRes.data ?? [],
    merchTypes: merchRes.data ?? [],
    designSlots: slotRes.data ?? [],
    dbError: firstError ? firstError.message : null,
  };
}

export async function getDesignByCode(
  designCode: string
): Promise<DesignPreviewData> {
  const supabase = createPublicClient();

  const desRes = await supabase
    .from('designs')
    .select('*')
    .eq('design_code', designCode)
    .eq('is_active', true)
    .maybeSingle();

  if (desRes.error || !desRes.data) {
    return {
      design: null,
      catalogue: null,
      selection: null,
      merchTypes: [],
      dbError: desRes.error ? desRes.error.message : null,
    };
  }

  const design = desRes.data;

  const [catRes, selRes, merchRes] = await Promise.all([
    supabase
      .from('catalogues')
      .select('*')
      .eq('catalogue_id', design.catalogue_id)
      .maybeSingle(),
    design.selection_id
      ? supabase
          .from('selections')
          .select('*')
          .eq('selection_id', design.selection_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from('merch_types')
      .select('*')
      .eq('is_active', true)
      .order('merch_type_id', { ascending: true }),
  ]);

  return {
    design,
    catalogue: catRes.data ?? null,
    selection: selRes.data ?? null,
    merchTypes: merchRes.data ?? [],
    dbError: null,
  };
}
