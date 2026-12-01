'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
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
  type CatalogueWithCount,
  type DesignRow,
  type MaterialRow,
  type MerchTypeRow,
  type SelectionRow,
  type VariationRow,
} from '@/lib/queries';
import { cn } from 'cn';

interface CataloguesExplorerClientProps {
  catalogues: CatalogueWithCount[];
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
  materials: MaterialRow[];
  variations: VariationRow[];
  initialSchool?: string;
}

export function CataloguesExplorerClient({
  catalogues,
  selections,
  designs,
  merchTypes,
  materials,
  variations,
  initialSchool = 'ALL',
}: CataloguesExplorerClientProps) {
  const [selectedSchool, setSelectedSchool] = useState<string>(
    initialSchool.toUpperCase()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSelectionId, setActiveSelectionId] = useState<string | null>(
    null
  );
  const panelRef = useRef<HTMLDivElement>(null);

  const catalogueMap = useMemo(
    () => new Map(catalogues.map((c) => [c.catalogue_id, c])),
    [catalogues]
  );

  // Build unified SelectionGroup list (67 player sheets + virtual generic group per school that has generic designs)
  const selectionGroups = useMemo<SelectionGroup[]>(() => {
    const designsBySelection = new Map<number, DesignRow[]>();
    const genericByCatalogue = new Map<number, DesignRow[]>();

    for (const d of designs) {
      if (d.selection_id !== null) {
        const list = designsBySelection.get(d.selection_id) ?? [];
        list.push(d);
        designsBySelection.set(d.selection_id, list);
      } else {
        const list = genericByCatalogue.get(d.catalogue_id) ?? [];
        list.push(d);
        genericByCatalogue.set(d.catalogue_id, list);
      }
    }

    const groups: SelectionGroup[] = [];

    for (const sel of selections) {
      const cat = catalogueMap.get(sel.catalogue_id);
      const selDesigns = designsBySelection.get(sel.selection_id) ?? [];
      if (!cat || selDesigns.length === 0) continue;
      groups.push({
        id: `sel-${sel.selection_id}`,
        selectionCode: sel.selection_code,
        selectionName: sel.selection_name,
        selectionDescription: sel.selection_description,
        displayImage: sel.display_image,
        catalogue: cat,
        designs: selDesigns,
        isGeneric: false,
      });
    }

    for (const cat of catalogues) {
      const genDesigns = genericByCatalogue.get(cat.catalogue_id) ?? [];
      if (genDesigns.length === 0) continue;
      const shortTag = getSchoolShortTag(cat.catalogue_code);
      groups.push({
        id: `generic-${cat.catalogue_id}`,
        selectionCode: getGenericSelectionCode(cat.catalogue_code),
        selectionName: `${shortTag} School & Generic Graphics`,
        selectionDescription: `${genDesigns.length} school, mascot & chant designs`,
        displayImage: cat.banner_image,
        catalogue: cat,
        designs: genDesigns,
        isGeneric: true,
      });
    }

    return groups;
  }, [catalogues, selections, designs, catalogueMap]);

  const schoolTabs = useMemo(() => {
    const tags = catalogues.map((c) => ({
      tag: c.shortTag,
      label: c.shortTag,
      count: selectionGroups.filter(
        (g) => g.catalogue.catalogue_id === c.catalogue_id
      ).length,
    }));
    return [
      { tag: 'ALL', label: 'All Schools', count: selectionGroups.length },
      ...tags,
    ];
  }, [catalogues, selectionGroups]);

  const filteredGroups = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return selectionGroups.filter((group) => {
      const schoolTag = getSchoolShortTag(group.catalogue.catalogue_code);

      if (selectedSchool !== 'ALL' && schoolTag !== selectedSchool) {
        return false;
      }

      if (!query) return true;

      return (
        group.selectionName.toLowerCase().includes(query) ||
        group.selectionCode.toLowerCase().includes(query) ||
        (group.selectionDescription?.toLowerCase().includes(query) ?? false) ||
        group.catalogue.catalogue_name.toLowerCase().includes(query) ||
        group.designs.some(
          (d) =>
            d.design_code.toLowerCase().includes(query) ||
            formatShortDesignCode(d.design_code).toLowerCase().includes(query) ||
            d.design_name.toLowerCase().includes(query)
        )
      );
    });
  }, [selectionGroups, selectedSchool, searchQuery]);

  const activeSelection = useMemo(() => {
    if (!activeSelectionId) return null;
    return selectionGroups.find((g) => g.id === activeSelectionId) ?? null;
  }, [selectionGroups, activeSelectionId]);

  function handleSelectGroup(group: SelectionGroup) {
    if (activeSelectionId === group.id) {
      setActiveSelectionId(null);
      return;
    }

    setActiveSelectionId(group.id);
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }

  return (
    <div className="space-y-8">
      {/* School Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {catalogues.map((cat) => (
          <Link
            key={cat.catalogue_id}
            href={`/catalogues/${cat.catalogue_code}`}
            className="group flex items-center justify-between rounded-2xl border border-black bg-white p-4 transition-colors hover:bg-[#FFF9F3]"
          >
            <div className="min-w-0 pr-3">
              <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 font-heading text-[11px] font-bold text-black">
                {cat.shortTag}
              </span>
              <h2 className="mt-2 truncate font-heading text-base font-bold text-black">
                {cat.catalogue_name}
              </h2>
              <p className="mt-0.5 text-xs text-[#3F3F46]">
                {cat.selectionCount} players • {cat.designCount} designs
              </p>
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black bg-[#FFF9F3] font-bold text-black transition-colors group-hover:bg-[#FA98A5]">
              →
            </span>
          </Link>
        ))}
      </div>

      {/* Filter Bar & Search */}
      <div className="flex flex-col gap-4 rounded-2xl border border-black bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter by school"
        >
          {schoolTabs.map((tab) => {
            const active = selectedSchool === tab.tag;
            return (
              <button
                key={tab.tag}
                type="button"
                onClick={() => setSelectedSchool(tab.tag)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border border-black px-3.5 py-1.5 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
                  active
                    ? 'bg-[#FA98A5]'
                    : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
                )}
              >
                <span>{tab.label}</span>
                <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[11px] font-semibold text-black">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#3F3F46]"
            strokeWidth={2}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player, design name, or code (e.g. KC1)..."
            aria-label="Search selections by player, name, or design code"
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
            onClose={() => setActiveSelectionId(null)}
          />
        ) : null}
      </div>

      {/* Result Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#3F3F46]">
        <p>
          Showing{' '}
          <span className="font-bold text-black">{filteredGroups.length}</span>{' '}
          selections ({designs.length} total designs)
        </p>
        <p className="text-xs font-medium">
          Click any selection card to view its items &amp; order
        </p>
      </div>

      {/* Selections Grid with Preview Sheets */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-2xl border border-black bg-white p-12 text-center">
          <h3 className="font-heading text-xl font-bold text-black">
            No matching selections found
          </h3>
          <p className="mt-2 text-sm text-[#3F3F46]">
            Try clearing your search or switching back to All Schools.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSchool('ALL');
              setSearchQuery('');
            }}
            className="mt-5 inline-flex items-center rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-sm font-bold text-black"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredGroups.map((group) => {
            const schoolTag = getSchoolShortTag(group.catalogue.catalogue_code);
            const isSelected = activeSelectionId === group.id;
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
                      {group.isGeneric ? `${schoolTag} Generic` : schoolTag}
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
                        ? `${schoolTag} Generic Set`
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
  );
}
