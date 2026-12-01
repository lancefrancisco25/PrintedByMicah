'use client';

import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  formatShortDesignCode,
  SelectionConfiguratorPanel,
  type SelectionGroup,
} from '@/components/SelectionConfiguratorPanel';
import {
  getGenericSelectionCode,
  getSchoolShortTag,
  type CatalogueRow,
  type DesignRow,
  type MaterialRow,
  type MerchTypeRow,
  type SelectionRow,
  type VariationRow,
} from '@/lib/queries';
import { cn } from 'cn';

interface CatalogueDetailClientProps {
  catalogue: CatalogueRow;
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
  materials: MaterialRow[];
  variations: VariationRow[];
  initialSelectionCode?: string | null;
  initialDesignCode?: string | null;
}

export function CatalogueDetailClient({
  catalogue,
  selections,
  designs,
  merchTypes,
  materials,
  variations,
  initialSelectionCode = null,
  initialDesignCode = null,
}: CatalogueDetailClientProps) {
  const shortTag = getSchoolShortTag(catalogue.catalogue_code);

  const selectionGroups = useMemo<SelectionGroup[]>(() => {
    const designsBySelection = new Map<number, DesignRow[]>();
    const genericDesigns: DesignRow[] = [];

    for (const d of designs) {
      if (d.selection_id !== null) {
        const list = designsBySelection.get(d.selection_id) ?? [];
        list.push(d);
        designsBySelection.set(d.selection_id, list);
      } else {
        genericDesigns.push(d);
      }
    }

    const groups: SelectionGroup[] = selections
      .map((sel) => ({
        id: `sel-${sel.selection_id}`,
        selectionCode: sel.selection_code,
        selectionName: sel.selection_name,
        selectionDescription: sel.selection_description,
        displayImage: sel.display_image,
        catalogue,
        designs: designsBySelection.get(sel.selection_id) ?? [],
        isGeneric: false,
      }))
      .filter((g) => g.designs.length > 0);

    if (genericDesigns.length > 0) {
      groups.push({
        id: `generic-${catalogue.catalogue_id}`,
        selectionCode: getGenericSelectionCode(catalogue.catalogue_code),
        selectionName: `${shortTag} School & Generic Graphics`,
        selectionDescription: `${genericDesigns.length} school, mascot & chant designs`,
        displayImage: catalogue.banner_image,
        catalogue,
        designs: genericDesigns,
        isGeneric: true,
      });
    }

    return groups;
  }, [catalogue, selections, designs, shortTag]);

  const initialTab = useMemo<'all' | 'players' | 'graphics'>(() => {
    if (
      initialSelectionCode &&
      initialSelectionCode.toLowerCase() ===
        getGenericSelectionCode(catalogue.catalogue_code).toLowerCase()
    ) {
      return 'graphics';
    }
    return 'all';
  }, [initialSelectionCode, catalogue.catalogue_code]);

  const [activeTab, setActiveTab] = useState<'all' | 'players' | 'graphics'>(
    initialTab
  );
  const [activeSelectionCode, setActiveSelectionCode] = useState<string | null>(
    initialSelectionCode
  );
  const [searchQuery, setSearchQuery] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);

  const genericCount = useMemo(
    () => selectionGroups.filter((g) => g.isGeneric).length,
    [selectionGroups]
  );
  const playerCount = useMemo(
    () => selectionGroups.filter((g) => !g.isGeneric).length,
    [selectionGroups]
  );

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return selectionGroups.filter((group) => {
      if (activeTab === 'players' && group.isGeneric) return false;
      if (activeTab === 'graphics' && !group.isGeneric) return false;

      if (!q) return true;

      return (
        group.selectionName.toLowerCase().includes(q) ||
        group.selectionCode.toLowerCase().includes(q) ||
        (group.selectionDescription?.toLowerCase().includes(q) ?? false) ||
        group.designs.some(
          (d) =>
            d.design_code.toLowerCase().includes(q) ||
            formatShortDesignCode(d.design_code).toLowerCase().includes(q) ||
            d.design_name.toLowerCase().includes(q)
        )
      );
    });
  }, [selectionGroups, activeTab, searchQuery]);

  const activeSelection = useMemo(() => {
    if (!activeSelectionCode) return null;
    return (
      selectionGroups.find(
        (g) => g.selectionCode.toLowerCase() === activeSelectionCode.toLowerCase()
      ) ?? null
    );
  }, [selectionGroups, activeSelectionCode]);

  function handleSelectGroup(group: SelectionGroup) {
    if (
      activeSelection?.selectionCode.toLowerCase() ===
      group.selectionCode.toLowerCase()
    ) {
      setActiveSelectionCode(null);
      return;
    }

    setActiveSelectionCode(group.selectionCode);
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }

  return (
    <div className="space-y-8">
      {/* Filter Tabs + Search Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
              activeTab === 'all'
                ? 'bg-[#FA98A5]'
                : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
            )}
          >
            <span>All</span>
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px]">
              {selectionGroups.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'players'}
            onClick={() => setActiveTab('players')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
              activeTab === 'players'
                ? 'bg-[#FA98A5]'
                : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
            )}
          >
            <span>Players</span>
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px]">
              {playerCount}
            </span>
          </button>

          {genericCount > 0 ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'graphics'}
              onClick={() => setActiveTab('graphics')}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
                activeTab === 'graphics'
                  ? 'bg-[#FA98A5]'
                  : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
              )}
            >
              <span>School &amp; Generic Graphics</span>
              <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px]">
                {genericCount}
              </span>
            </button>
          ) : null}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#3F3F46]"
            strokeWidth={2}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player or code (e.g. KC1)..."
            aria-label="Search selections and design codes"
            className="h-10 w-full rounded-full border border-black bg-[#FFF9F3] pr-9 pl-10 text-sm text-black placeholder:text-[#3F3F46]/70 focus:bg-white focus:outline-2 focus:outline-black"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-black hover:bg-black/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Inline Selection Detail & Order Panel (Directly ABOVE Selections Grid) */}
      <div ref={panelRef} className="scroll-mt-24">
        {activeSelection ? (
          <SelectionConfiguratorPanel
            key={activeSelection.id}
            selection={activeSelection}
            merchTypes={merchTypes}
            materials={materials}
            variations={variations}
            initialDesignCode={initialDesignCode}
            onClose={() => setActiveSelectionCode(null)}
          />
        ) : null}
      </div>

      {/* Selections Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-bold text-black">
            {activeSelection
              ? 'More Players & Graphics'
              : 'Choose a Player or Graphic Group'}
          </h2>
          <p className="text-xs font-medium text-[#3F3F46]">
            Click any card to view designs &amp; order
          </p>
        </div>

        {filteredGroups.length === 0 ? (
          <div className="rounded-2xl border border-black bg-white p-10 text-center">
            <p className="font-heading text-lg font-bold text-black">
              No matching selections found
            </p>
            <p className="mt-1 text-sm text-[#3F3F46]">
              Clear your search query to view all players and graphics.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredGroups.map((group) => {
              const isSelected = activeSelection?.id === group.id;
              const firstCode = group.designs[0]
                ? formatShortDesignCode(group.designs[0].design_code)
                : '';
              const lastCode = group.designs[group.designs.length - 1]
                ? formatShortDesignCode(
                    group.designs[group.designs.length - 1].design_code
                  )
                : '';

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => handleSelectGroup(group)}
                  aria-pressed={isSelected}
                  className={cn(
                    'group flex flex-col justify-between overflow-hidden rounded-2xl border border-black p-4 text-left transition-colors',
                    isSelected
                      ? 'bg-[#FA98A5]'
                      : 'bg-white hover:bg-[#FFF9F3]'
                  )}
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded-full border border-black px-2.5 py-0.5 font-heading text-[11px] font-bold text-black uppercase',
                          group.isGeneric ? 'bg-[#FA98A5]' : 'bg-[#ADD0E4]'
                        )}
                      >
                        {group.isGeneric ? 'Generic Set' : shortTag}
                      </span>
                      <span className="text-xs font-bold text-[#3F3F46]">
                        {group.designs.length} designs
                      </span>
                    </div>

                    <SafeBrandImage
                      src={group.displayImage}
                      alt={`${group.selectionName} preview sheet`}
                      label={
                        group.isGeneric
                          ? `${shortTag} Generic Set`
                          : group.selectionName
                      }
                      className="mb-3 aspect-square w-full rounded-xl border border-black/15"
                      imgClassName="p-1.5"
                      sizes="(max-width: 640px) 88vw, (max-width: 1024px) 30vw, 22vw"
                    />

                    <h3 className="font-heading text-lg font-bold text-black">
                      {group.selectionName}
                    </h3>
                    {group.selectionDescription ? (
                      <p className="mt-1 text-xs font-medium text-[#3F3F46]">
                        {group.selectionDescription}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-black/15 pt-3">
                    <span className="font-mono text-xs font-semibold text-black">
                      {firstCode && lastCode && firstCode !== lastCode
                        ? `${firstCode} – ${lastCode}`
                        : firstCode}
                    </span>
                    <span className="font-heading text-xs font-bold text-black">
                      {isSelected ? 'Selected ✓' : 'View & Order →'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
