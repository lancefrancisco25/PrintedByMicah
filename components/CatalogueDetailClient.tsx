'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  SelectionConfiguratorPanel,
  type SelectionGroup,
} from '@/components/SelectionConfiguratorPanel';
import {
  getGenericSelectionCode,
  getSchoolShortTag,
  type CatalogueRow,
  type MerchTypeRow,
  type SelectionRow,
} from '@/lib/queries';
import styles from './Catalogues.module.css';

interface CatalogueDetailClientProps {
  catalogue: CatalogueRow;
  selections: SelectionRow[];
  merchTypes: MerchTypeRow[];
  hasGenericDesigns: boolean;
  initialSelectionCode?: string | null;
  initialDesignCode?: string | null;
}

export function CatalogueDetailClient({
  catalogue,
  selections,
  merchTypes,
  hasGenericDesigns,
  initialSelectionCode = null,
  initialDesignCode = null,
}: CatalogueDetailClientProps) {
  const shortTag = getSchoolShortTag(catalogue.catalogue_code);
  const genericCode = getGenericSelectionCode(catalogue.catalogue_code);

  const defaultTab: 'all' | 'players' | 'graphics' =
    initialSelectionCode &&
    initialSelectionCode.toLowerCase() === genericCode.toLowerCase()
      ? 'graphics'
      : 'all';

  // Stores active sheet filter tab ('all', 'players', or 'graphics')
  const [activeTab, setActiveTab] = useState<'all' | 'players' | 'graphics'>(
    defaultTab
  );
  // Stores which selection code is currently open in the configurator panel
  const [activeSelectionCode, setActiveSelectionCode] = useState<string | null>(
    initialSelectionCode
  );
  // Stores search input text
  const [searchQuery, setSearchQuery] = useState('');
  // Stores matching selection IDs when searching by design code
  const [remoteMatches, setRemoteMatches] = useState<{
    query: string;
    selectionIds: number[];
    genericCatalogueIds: number[];
  } | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  // Search design codes for this school when typing 2 or more characters
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return;

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/selection-options?mode=search&catalogueId=${catalogue.catalogue_id}&q=${encodeURIComponent(q)}`,
          { cache: 'no-store' }
        );
        const json = (await res.json()) as {
          ok?: boolean;
          selectionIds?: number[];
          genericCatalogueIds?: number[];
        };
        if (res.ok && json.ok) {
          setRemoteMatches({
            query: q.toLowerCase(),
            selectionIds: json.selectionIds ?? [],
            genericCatalogueIds: json.genericCatalogueIds ?? [],
          });
        }
      } catch (err) {
        console.error('Catalogue search failed:', err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, catalogue.catalogue_id]);

  // Build player sheet cards + optional School Spirit card
  const selectionGroups: SelectionGroup[] = selections.map((sel) => ({
    id: `sel-${sel.selection_id}`,
    selectionId: sel.selection_id,
    selectionCode: sel.selection_code,
    selectionName: sel.selection_name,
    selectionDescription: sel.selection_description,
    displayImage: sel.display_image,
    catalogue,
    isGeneric: false,
  }));

  if (hasGenericDesigns) {
    selectionGroups.push({
      id: `generic-${catalogue.catalogue_id}`,
      selectionId: null,
      selectionCode: genericCode,
      selectionName: `${shortTag} School Spirit Designs`,
      selectionDescription: `${shortTag} school, mascot & chant designs`,
      displayImage: catalogue.banner_image,
      catalogue,
      isGeneric: true,
    });
  }

  // Filter sheets by tab and search text
  const q = searchQuery.trim().toLowerCase();
  const activeRemote =
    remoteMatches && remoteMatches.query === q ? remoteMatches : null;

  const filteredGroups = selectionGroups.filter((group) => {
    if (activeTab === 'players' && group.isGeneric) return false;
    if (activeTab === 'graphics' && !group.isGeneric) return false;

    if (!q) return true;

    const localMatch =
      group.selectionName.toLowerCase().includes(q) ||
      group.selectionCode.toLowerCase().includes(q) ||
      (group.selectionDescription?.toLowerCase().includes(q) ?? false);

    if (localMatch) return true;

    if (group.isGeneric && activeRemote) {
      return activeRemote.genericCatalogueIds.includes(catalogue.catalogue_id);
    }
    if (!group.isGeneric && group.selectionId !== null && activeRemote) {
      return activeRemote.selectionIds.includes(group.selectionId);
    }

    return false;
  });

  const activeSelection = activeSelectionCode
    ? selectionGroups.find(
        (g) =>
          g.selectionCode.toLowerCase() === activeSelectionCode.toLowerCase()
      ) ?? null
    : null;

  // Toggles the selected player/school sheet open or closed
  function handleSelectGroup(group: SelectionGroup) {
    if (
      activeSelection?.selectionCode.toLowerCase() ===
      group.selectionCode.toLowerCase()
    ) {
      setActiveSelectionCode(null);
      return;
    }

    setActiveSelectionCode(group.selectionCode);
    setTimeout(() => {
      panelRef.current?.scrollIntoView({ block: 'start' });
    }, 0);
  }

  return (
    <div className={styles.spaceStack}>
      {/* Filter Tabs + Search */}
      <div className={styles.filterBar}>
        <div
          className={styles.tabRow}
          role="group"
          aria-label="Filter sheet type"
        >
          <button
            type="button"
            aria-pressed={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={
              activeTab === 'all' ? 'pill-tab pill-tab-active' : 'pill-tab'
            }
          >
            All
          </button>

          <button
            type="button"
            aria-pressed={activeTab === 'players'}
            onClick={() => setActiveTab('players')}
            className={
              activeTab === 'players' ? 'pill-tab pill-tab-active' : 'pill-tab'
            }
          >
            Players
          </button>

          {hasGenericDesigns ? (
            <button
              type="button"
              aria-pressed={activeTab === 'graphics'}
              onClick={() => setActiveTab('graphics')}
              className={
                activeTab === 'graphics'
                  ? 'pill-tab pill-tab-active'
                  : 'pill-tab'
              }
            >
              School Spirit
            </button>
          ) : null}
        </div>

        <div className={`search-box ${styles.searchWrap}`}>
          <Search className="search-icon" strokeWidth={2} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player or code (e.g. KC1)..."
            aria-label="Search selections and design codes"
            className="search-input"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="search-clear"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Inline Selection Detail Panel */}
      <div ref={panelRef} style={{ scrollMarginTop: 96 }}>
        {activeSelection ? (
          <SelectionConfiguratorPanel
            key={activeSelection.id}
            selection={activeSelection}
            merchTypes={merchTypes}
            initialDesignCode={initialDesignCode}
            onClose={() => setActiveSelectionCode(null)}
          />
        ) : null}
      </div>

      {/* Selections Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>
          {activeSelection
            ? 'More Player Sheets'
            : 'Pick a Player or School Sheet'}
        </h2>

        {filteredGroups.length === 0 ? (
          <div className="card card-center">
            <p
              style={{
                fontFamily: 'var(--font-title)',
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              No matching sheets found
            </p>
            <p className="muted-text" style={{ marginTop: 4 }}>
              Clear your search to see every player and school design.
            </p>
          </div>
        ) : (
          <div className={styles.selectionGrid}>
            {filteredGroups.map((group) => {
              const isSelected = activeSelection?.id === group.id;

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => handleSelectGroup(group)}
                  aria-pressed={isSelected}
                  className={
                    isSelected
                      ? `${styles.selectionCard} ${styles.selectionCardActive}`
                      : styles.selectionCard
                  }
                >
                  <div>
                    <span
                      className={
                        group.isGeneric ? 'badge badge-pink' : 'badge badge-blue'
                      }
                    >
                      {group.isGeneric ? 'School Spirit' : shortTag}
                    </span>

                    <SafeBrandImage
                      src={group.displayImage}
                      alt={`${group.selectionName} preview sheet`}
                      label={
                        group.isGeneric
                          ? `${shortTag} Spirit Set`
                          : group.selectionName
                      }
                      className={styles.selectionSquare}
                      sizes="(max-width: 640px) 68vw, (max-width: 1024px) 30vw, 240px"
                    />

                    <h3 className={styles.selectionName}>
                      {group.selectionName}
                    </h3>
                    {group.selectionDescription ? (
                      <p className={styles.selectionDesc}>
                        {group.selectionDescription}
                      </p>
                    ) : null}
                  </div>

                  <div className={styles.selectionFooter}>
                    <span>{isSelected ? 'Selected ✓' : 'View & Order →'}</span>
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
