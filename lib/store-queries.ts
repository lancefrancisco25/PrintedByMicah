import { cacheLife } from 'next/cache';
import {
  createPublicClient,
  getGenericSelectionCode,
  getSchoolShortTag,
  type CatalogueDetailData,
  type CataloguesExplorerData,
  type CatalogueWithCount,
  type DesignRedirectTarget,
  type HomePageData,
  type SelectionRow,
} from '@/lib/queries';

function pickBalancedSelections(
  catalogues: { catalogue_id: number }[],
  selections: SelectionRow[],
  maxCount: number,
  excludeIds: Set<number> = new Set()
): SelectionRow[] {
  const byCat = new Map<number, SelectionRow[]>();
  for (const sel of selections) {
    if (excludeIds.has(sel.selection_id)) continue;
    const list = byCat.get(sel.catalogue_id) ?? [];
    list.push(sel);
    byCat.set(sel.catalogue_id, list);
  }

  const picked: SelectionRow[] = [];
  let round = 0;

  while (picked.length < maxCount) {
    let addedInRound = false;
    for (const cat of catalogues) {
      const list = byCat.get(cat.catalogue_id);
      if (list && list[round]) {
        picked.push(list[round]);
        addedInRound = true;
        if (picked.length >= maxCount) break;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }

  return picked;
}

export async function getHomePageData(): Promise<HomePageData> {
  'use cache';
  cacheLife('hours');

  const supabase = createPublicClient();

  const [catRes, selRes, merchRes, desRes] = await Promise.all([
    supabase
      .from('catalogues')
      .select(
        'catalogue_id, catalogue_code, catalogue_name, catalogue_description, banner_image'
      )
      .eq('is_active', true)
      .order('catalogue_id', { ascending: true }),
    supabase
      .from('selections')
      .select(
        'selection_id, catalogue_id, selection_code, selection_name, selection_description, display_image'
      )
      .eq('is_active', true)
      .order('selection_id', { ascending: true })
      .limit(100),
    supabase
      .from('merch_types')
      .select(
        'merch_type_id, merch_code, merch_name, category, base_price, requires_size_color, allows_back_design, back_design_fee'
      )
      .eq('is_active', true)
      .order('merch_type_id', { ascending: true }),
    supabase
      .from('designs')
      .select('design_id, design_code, design_name, catalogue_id')
      .eq('is_active', true)
      .order('design_id', { ascending: true })
      .limit(8),
  ]);

  const firstError =
    catRes.error?.message ||
    selRes.error?.message ||
    merchRes.error?.message ||
    desRes.error?.message ||
    null;

  const catalogues: CatalogueWithCount[] = (catRes.data ?? []).map((cat) => ({
    ...cat,
    shortTag: getSchoolShortTag(cat.catalogue_code),
  }));

  const selections = selRes.data ?? [];
  const heroSelections = pickBalancedSelections(catalogues, selections, 4);
  const heroIds = new Set(heroSelections.map((s) => s.selection_id));
  const featuredSelections = pickBalancedSelections(
    catalogues,
    selections,
    8,
    heroIds
  );

  return {
    catalogues,
    heroSelections,
    featuredSelections,
    merchTypes: merchRes.data ?? [],
    featuredDesigns: desRes.data ?? [],
    dbError: firstError,
  };
}

export async function getCataloguesExplorerData(): Promise<CataloguesExplorerData> {
  'use cache';
  cacheLife('hours');

  const supabase = createPublicClient();

  const [catRes, selRes, merchRes, genericRes] = await Promise.all([
    supabase
      .from('catalogues')
      .select(
        'catalogue_id, catalogue_code, catalogue_name, catalogue_description, banner_image'
      )
      .eq('is_active', true)
      .order('catalogue_id', { ascending: true }),
    supabase
      .from('selections')
      .select(
        'selection_id, catalogue_id, selection_code, selection_name, selection_description, display_image'
      )
      .eq('is_active', true)
      .order('selection_id', { ascending: true })
      .limit(200),
    supabase
      .from('merch_types')
      .select(
        'merch_type_id, merch_code, merch_name, category, base_price, requires_size_color, allows_back_design, back_design_fee'
      )
      .eq('is_active', true)
      .order('merch_type_id', { ascending: true }),
    supabase
      .from('designs')
      .select('catalogue_id')
      .is('selection_id', null)
      .eq('is_active', true)
      .limit(100),
  ]);

  const firstError =
    catRes.error?.message ||
    selRes.error?.message ||
    merchRes.error?.message ||
    genericRes.error?.message ||
    null;

  const catalogues: CatalogueWithCount[] = (catRes.data ?? []).map((cat) => ({
    ...cat,
    shortTag: getSchoolShortTag(cat.catalogue_code),
  }));

  const genericCatalogueIds = [
    ...new Set((genericRes.data ?? []).map((row) => row.catalogue_id)),
  ];

  return {
    catalogues,
    selections: selRes.data ?? [],
    merchTypes: merchRes.data ?? [],
    genericCatalogueIds,
    dbError: firstError,
  };
}

export async function getCatalogueDetailByCode(
  catalogueCode: string
): Promise<CatalogueDetailData> {
  'use cache';
  cacheLife('hours');

  const supabase = createPublicClient();

  const catRes = await supabase
    .from('catalogues')
    .select(
      'catalogue_id, catalogue_code, catalogue_name, catalogue_description, banner_image'
    )
    .eq('catalogue_code', catalogueCode)
    .eq('is_active', true)
    .maybeSingle();

  if (catRes.error || !catRes.data) {
    return {
      catalogue: null,
      selections: [],
      merchTypes: [],
      hasGenericDesigns: false,
      dbError: catRes.error?.message ?? null,
    };
  }

  const catalogue = catRes.data;

  const [selRes, merchRes, genericRes] = await Promise.all([
    supabase
      .from('selections')
      .select(
        'selection_id, catalogue_id, selection_code, selection_name, selection_description, display_image'
      )
      .eq('catalogue_id', catalogue.catalogue_id)
      .eq('is_active', true)
      .order('selection_id', { ascending: true })
      .limit(200),
    supabase
      .from('merch_types')
      .select(
        'merch_type_id, merch_code, merch_name, category, base_price, requires_size_color, allows_back_design, back_design_fee'
      )
      .eq('is_active', true)
      .order('merch_type_id', { ascending: true }),
    supabase
      .from('designs')
      .select('design_id')
      .eq('catalogue_id', catalogue.catalogue_id)
      .is('selection_id', null)
      .eq('is_active', true)
      .limit(1),
  ]);

  const firstError =
    selRes.error?.message ||
    merchRes.error?.message ||
    genericRes.error?.message ||
    null;

  return {
    catalogue,
    selections: selRes.data ?? [],
    merchTypes: merchRes.data ?? [],
    hasGenericDesigns: (genericRes.data ?? []).length > 0,
    dbError: firstError,
  };
}

export async function getDesignRedirectTarget(
  designCode: string
): Promise<DesignRedirectTarget> {
  'use cache';
  cacheLife('hours');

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
