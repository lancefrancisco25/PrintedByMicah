'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  formatPeso,
  type CatalogueRow,
  type DesignRow,
  type MerchTypeRow,
  type SelectionRow,
} from '@/lib/queries';
import { cn } from 'cn';

interface CatalogueDetailClientProps {
  catalogue: CatalogueRow;
  selections: SelectionRow[];
  designs: DesignRow[];
  merchTypes: MerchTypeRow[];
}

export function CatalogueDetailClient({
  catalogue,
  selections,
  designs,
  merchTypes,
}: CatalogueDetailClientProps) {
  const [activeTab, setActiveTab] = useState<'players' | 'graphics'>('players');
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const startingPrice = useMemo(() => {
    if (merchTypes.length === 0) return 25;
    return Math.min(...merchTypes.map((m) => Number(m.base_price)));
  }, [merchTypes]);

  const designCountBySelection = useMemo(() => {
    const counts = new Map<number, number>();
    for (const d of designs) {
      if (d.selection_id !== null) {
        counts.set(d.selection_id, (counts.get(d.selection_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [designs]);

  const schoolGraphics = useMemo(
    () => designs.filter((d) => d.selection_id === null),
    [designs]
  );

  const playerDesigns = useMemo(
    () => designs.filter((d) => d.selection_id !== null),
    [designs]
  );

  const selectionMap = useMemo(
    () => new Map(selections.map((s) => [s.selection_id, s])),
    [selections]
  );

  const filteredSelections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return selections;
    return selections.filter(
      (s) =>
        s.selection_name.toLowerCase().includes(q) ||
        s.selection_code.toLowerCase().includes(q) ||
        (s.selection_description?.toLowerCase().includes(q) ?? false)
    );
  }, [selections, searchQuery]);

  const filteredPlayerDesigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return playerDesigns.filter((d) => {
      if (selectedPlayerId !== null && d.selection_id !== selectedPlayerId) {
        return false;
      }
      if (!q) return true;
      const player = d.selection_id ? selectionMap.get(d.selection_id) : undefined;
      return (
        d.design_name.toLowerCase().includes(q) ||
        d.design_code.toLowerCase().includes(q) ||
        (player?.selection_name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [playerDesigns, selectedPlayerId, searchQuery, selectionMap]);

  const filteredSchoolGraphics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schoolGraphics;
    return schoolGraphics.filter(
      (d) =>
        d.design_name.toLowerCase().includes(q) ||
        d.design_code.toLowerCase().includes(q)
    );
  }, [schoolGraphics, searchQuery]);

  const activePlayer =
    selectedPlayerId !== null ? selectionMap.get(selectedPlayerId) : null;

  const displayedDesigns =
    activeTab === 'players' ? filteredPlayerDesigns : filteredSchoolGraphics;

  return (
    <div className="space-y-8">
      {/* Tabs + Search Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'players'}
            onClick={() => setActiveTab('players')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
              activeTab === 'players'
                ? 'bg-[#FA98A5] sticker-shadow'
                : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
            )}
          >
            <span>Players</span>
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px]">
              {selections.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'graphics'}
            onClick={() => {
              setActiveTab('graphics');
              setSelectedPlayerId(null);
            }}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
              activeTab === 'graphics'
                ? 'bg-[#FA98A5] sticker-shadow'
                : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
            )}
          >
            <span>School &amp; Generic Graphics</span>
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px]">
              {schoolGraphics.length}
            </span>
          </button>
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
            placeholder={`Search ${catalogue.catalogue_code}...`}
            aria-label="Search within this school catalogue"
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

      {/* Players Selection Cards (when on Players tab) */}
      {activeTab === 'players' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-bold text-black">
              {activePlayer
                ? `Filtered by: ${activePlayer.selection_name}`
                : 'Select a Player to Filter Designs'}
            </h2>
            {selectedPlayerId !== null ? (
              <button
                type="button"
                onClick={() => setSelectedPlayerId(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1 font-heading text-xs font-bold text-black"
              >
                <span>Show All Players</span>
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredSelections.map((sel) => {
              const isSelected = selectedPlayerId === sel.selection_id;
              const count = designCountBySelection.get(sel.selection_id) ?? 0;
              return (
                <button
                  key={sel.selection_id}
                  type="button"
                  onClick={() =>
                    setSelectedPlayerId(isSelected ? null : sel.selection_id)
                  }
                  className={cn(
                    'flex flex-col overflow-hidden rounded-xl border border-black text-left transition-all',
                    isSelected
                      ? 'bg-[#FA98A5] sticker-shadow'
                      : 'bg-white hover:-translate-y-0.5 hover:bg-[#FFF9F3]'
                  )}
                >
                  <SafeBrandImage
                    src={sel.display_image}
                    alt={sel.selection_name}
                    label={sel.selection_name}
                    className="aspect-square w-full border-b border-black"
                    imgClassName="p-2"
                    sizes="(max-width: 640px) 45vw, 16vw"
                  />
                  <div className="p-2.5">
                    <p className="line-clamp-1 font-heading text-xs font-bold text-black">
                      {sel.selection_name}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[#3F3F46]">
                      {sel.selection_description || `${count} designs`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Designs Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-t border-black pt-6">
          <h2 className="font-heading text-xl font-bold text-black">
            {activeTab === 'players'
              ? activePlayer
                ? `${activePlayer.selection_name} Designs (${displayedDesigns.length})`
                : `All Player Designs (${displayedDesigns.length})`
              : `School & Generic Graphics (${displayedDesigns.length})`}
          </h2>
        </div>

        {displayedDesigns.length === 0 ? (
          <div className="rounded-2xl border border-black bg-white p-10 text-center">
            <p className="font-heading text-lg font-bold text-black">
              No matching designs found
            </p>
            <p className="mt-1 text-sm text-[#3F3F46]">
              Clear your filter or search query to view all designs in this
              catalogue.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {displayedDesigns.map((design) => {
              const player = design.selection_id
                ? selectionMap.get(design.selection_id)
                : undefined;

              return (
                <article
                  key={design.design_id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-black bg-white sticker-card-hover"
                >
                  <div className="flex items-center justify-between border-b border-black bg-[#FFF9F3] px-3.5 py-2">
                    <span className="rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                      {design.design_code}
                    </span>
                    <span className="text-[11px] font-semibold text-[#3F3F46]">
                      {player ? player.selection_name : 'School Graphic'}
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
                      <p className="mt-1.5 inline-block rounded-md border border-black/20 bg-[#FFF9F3] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46]">
                        Available as Sticker, Magnet, Keyring &amp; Shirts
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-black/15 pt-3">
                      <span className="font-heading text-sm font-bold text-black">
                        From {formatPeso(startingPrice)}
                      </span>
                      <Link
                        href={`/customize/${design.design_code}`}
                        className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FA98A5] px-3.5 py-1.5 font-heading text-xs font-bold text-black"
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
      </div>
    </div>
  );
}
