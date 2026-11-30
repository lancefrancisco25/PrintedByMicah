'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  formatPeso,
  getSchoolShortTag,
  type CatalogueWithCount,
  type DesignRow,
  type MerchTypeRow,
  type SelectionRow,
} from '@/lib/queries';
import { cn } from 'cn';

interface CataloguesExplorerClientProps {
  catalogues: CatalogueWithCount[];
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
  initialSchool?: string;
}

const PAGE_SIZE = 24;

export function CataloguesExplorerClient({
  catalogues,
  selections,
  designs,
  merchTypes,
  initialSchool = 'ALL',
}: CataloguesExplorerClientProps) {
  const [selectedSchool, setSelectedSchool] = useState<string>(
    initialSchool.toUpperCase()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const catalogueMap = useMemo(
    () => new Map(catalogues.map((c) => [c.catalogue_id, c])),
    [catalogues]
  );

  const selectionMap = useMemo(
    () => new Map(selections.map((s) => [s.selection_id, s])),
    [selections]
  );

  const startingPrice = useMemo(() => {
    if (merchTypes.length === 0) return 25;
    return Math.min(...merchTypes.map((m) => Number(m.base_price)));
  }, [merchTypes]);

  const schoolTabs = useMemo(() => {
    const tags = catalogues.map((c) => ({
      tag: c.shortTag,
      label: c.shortTag,
      count: c.designCount,
    }));
    return [
      { tag: 'ALL', label: 'All Schools', count: designs.length },
      ...tags,
    ];
  }, [catalogues, designs.length]);

  const filteredDesigns = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return designs.filter((design) => {
      const cat = catalogueMap.get(design.catalogue_id);
      const schoolTag = cat ? getSchoolShortTag(cat.catalogue_code) : '';

      if (selectedSchool !== 'ALL' && schoolTag !== selectedSchool) {
        return false;
      }

      if (!query) return true;

      const selection = design.selection_id
        ? selectionMap.get(design.selection_id)
        : undefined;

      return (
        design.design_code.toLowerCase().includes(query) ||
        design.design_name.toLowerCase().includes(query) ||
        (selection?.selection_name.toLowerCase().includes(query) ?? false) ||
        (selection?.selection_description?.toLowerCase().includes(query) ??
          false) ||
        (cat?.catalogue_name.toLowerCase().includes(query) ?? false)
      );
    });
  }, [designs, selectedSchool, searchQuery, catalogueMap, selectionMap]);

  const visibleDesigns = filteredDesigns.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredDesigns.length - visibleCount);

  return (
    <div className="space-y-10">
      {/* School Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {catalogues.map((cat) => (
          <Link
            key={cat.catalogue_id}
            href={`/catalogues/${cat.catalogue_code}`}
            className="group flex items-center justify-between rounded-2xl border border-black bg-white p-4 sticker-card-hover"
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
                onClick={() => {
                  setSelectedSchool(tab.tag);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border border-black px-3.5 py-1.5 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
                  active
                    ? 'bg-[#FA98A5] sticker-shadow'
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
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search player, design name, or code (e.g. kc1)..."
            aria-label="Search designs by player, name, or design code"
            className="h-10 w-full rounded-full border border-black bg-[#FFF9F3] pr-9 pl-10 text-sm text-black placeholder:text-[#3F3F46]/70 focus:bg-white focus:outline-2 focus:outline-black"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-black hover:bg-black/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Result Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#3F3F46]">
        <p>
          Showing{' '}
          <span className="font-bold text-black">{visibleDesigns.length}</span>{' '}
          of{' '}
          <span className="font-bold text-black">{filteredDesigns.length}</span>{' '}
          matching designs
        </p>
        <p className="text-xs font-medium">
          Click any design to preview formats &amp; pricing
        </p>
      </div>

      {/* Product Grid */}
      {visibleDesigns.length === 0 ? (
        <div className="rounded-2xl border border-black bg-white p-12 text-center">
          <h3 className="font-heading text-xl font-bold text-black">
            No matching designs found
          </h3>
          <p className="mt-2 text-sm text-[#3F3F46]">
            Try clearing your search or switching back to All Schools.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSchool('ALL');
              setSearchQuery('');
              setVisibleCount(PAGE_SIZE);
            }}
            className="mt-5 inline-flex items-center rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-sm font-bold text-black sticker-shadow"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {visibleDesigns.map((design) => {
            const cat = catalogueMap.get(design.catalogue_id);
            const schoolTag = cat
              ? getSchoolShortTag(cat.catalogue_code)
              : 'UAAP';
            const player = design.selection_id
              ? selectionMap.get(design.selection_id)
              : undefined;

            return (
              <article
                key={design.design_id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black bg-white sticker-card-hover"
              >
                <div className="flex items-center justify-between border-b border-black bg-[#FFF9F3] px-3.5 py-2.5">
                  <span className="rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                    {design.design_code}
                  </span>
                  <span className="font-heading text-xs font-bold text-[#3F3F46]">
                    {schoolTag}
                  </span>
                </div>

                <Link
                  href={`/customize/${design.design_code}`}
                  className="block"
                >
                  <SafeBrandImage
                    src={design.display_image}
                    alt={design.design_name}
                    label={design.design_code.toUpperCase()}
                    sublabel={design.design_name}
                    className="aspect-square w-full"
                    imgClassName="p-4 transition-transform duration-200 group-hover:scale-105"
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 32vw, 24vw"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between border-t border-black p-4">
                  <div>
                    <h3 className="font-heading text-base font-bold text-black">
                      {design.design_name}
                    </h3>
                    {player ? (
                      <p className="mt-0.5 text-xs font-medium text-[#3F3F46]">
                        {player.selection_name}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs font-medium text-[#3F3F46]">
                        School &amp; Generic Graphic
                      </p>
                    )}
                    <p className="mt-2 inline-block rounded-md border border-black/20 bg-[#FFF9F3] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46]">
                      Available as Sticker, Magnet, Keyring &amp; Shirts
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-black/15 pt-3">
                    <span className="font-heading text-sm font-bold text-black">
                      From {formatPeso(startingPrice)}
                    </span>
                    <Link
                      href={`/customize/${design.design_code}`}
                      className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FA98A5] px-3.5 py-1.5 font-heading text-xs font-bold text-black transition-colors hover:bg-[#FA98A5]/80"
                    >
                      <span>View Details</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Load More Pagination */}
      {remainingCount > 0 ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="inline-flex items-center gap-2 rounded-full border border-black bg-[#ADD0E4] px-7 py-3 font-heading text-sm font-bold text-black sticker-shadow sticker-card-hover"
          >
            <span>
              Load More Designs ({remainingCount} remaining)
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
