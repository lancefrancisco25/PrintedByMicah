import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/queries';

/**
 * Lazy selection options endpoint:
 * - Default mode: returns fresh designs (without display_image), live materials stock,
 *   and custom variation overrides for a single clicked Selection card.
 * - Search mode (`?mode=search&q=...`): returns matching selection IDs / generic catalogue IDs
 *   without downloading all 432 design rows during initial page SSR.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode');

  try {
    const supabase = createPublicClient();

    if (mode === 'search') {
      const q = (searchParams.get('q') ?? '').trim();
      if (q.length < 2) {
        return NextResponse.json(
          { ok: true, selectionIds: [], genericCatalogueIds: [] },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const safeTerm = q.replace(/[%_,]/g, '');
      const catalogueIdParam = searchParams.get('catalogueId');

      let query = supabase
        .from('designs')
        .select('catalogue_id, selection_id')
        .eq('is_active', true)
        .or(`design_code.ilike.%${safeTerm}%,design_name.ilike.%${safeTerm}%`)
        .limit(80);

      if (catalogueIdParam && Number.isFinite(Number(catalogueIdParam))) {
        query = query.eq('catalogue_id', Number(catalogueIdParam));
      }

      const { data, error } = await query;
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 400 }
        );
      }

      const selectionIds = [
        ...new Set(
          (data ?? [])
            .map((row) => row.selection_id)
            .filter((id): id is number => id !== null)
        ),
      ];
      const genericCatalogueIds = [
        ...new Set(
          (data ?? [])
            .filter((row) => row.selection_id === null)
            .map((row) => row.catalogue_id)
        ),
      ];

      return NextResponse.json(
        { ok: true, selectionIds, genericCatalogueIds },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const catalogueId = Number(searchParams.get('catalogueId'));
    const selectionIdRaw = searchParams.get('selectionId');
    const isGeneric = searchParams.get('generic') === 'true';

    if (!Number.isInteger(catalogueId) || catalogueId <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Valid catalogueId is required.' },
        { status: 400 }
      );
    }

    let designsQuery = supabase
      .from('designs')
      .select('design_id, catalogue_id, selection_id, slot_id, design_code, design_name')
      .eq('catalogue_id', catalogueId)
      .eq('is_active', true)
      .order('design_id', { ascending: true })
      .limit(60);

    if (isGeneric) {
      designsQuery = designsQuery.is('selection_id', null);
    } else {
      const selectionId = Number(selectionIdRaw);
      if (!Number.isInteger(selectionId) || selectionId <= 0) {
        return NextResponse.json(
          { ok: false, error: 'Valid selectionId or generic=true is required.' },
          { status: 400 }
        );
      }
      designsQuery = designsQuery.eq('selection_id', selectionId);
    }

    const [desRes, matRes] = await Promise.all([
      designsQuery,
      supabase
        .from('materials')
        .select(
          'material_id, merch_type_id, material_name, size, color, additional_price, stock'
        )
        .eq('is_active', true)
        .order('material_id', { ascending: true })
        .limit(250),
    ]);

    if (desRes.error || matRes.error) {
      return NextResponse.json(
        {
          ok: false,
          error: desRes.error?.message || matRes.error?.message || 'Query failed.',
        },
        { status: 400 }
      );
    }

    const designs = desRes.data ?? [];
    const designIds = designs.map((d) => d.design_id);

    // Only fetch rows with custom price overrides or disabled status
    let variations: {
      variation_id: number;
      design_id: number;
      merch_type_id: number;
      price_override: number | null;
      is_active: boolean;
    }[] = [];

    if (designIds.length > 0) {
      const { data: varData, error: varError } = await supabase
        .from('variations')
        .select('variation_id, design_id, merch_type_id, price_override, is_active')
        .in('design_id', designIds)
        .or('price_override.not.is.null,is_active.eq.false');

      if (varError) {
        return NextResponse.json(
          { ok: false, error: varError.message },
          { status: 400 }
        );
      }
      variations = varData ?? [];
    }

    return NextResponse.json(
      {
        ok: true,
        designs,
        materials: matRes.data ?? [],
        variations,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Could not load selection options.',
      },
      { status: 500 }
    );
  }
}
