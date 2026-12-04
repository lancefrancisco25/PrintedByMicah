'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  SelectionConfiguratorPanel,
  type SelectionGroup,
} from '@/components/SelectionConfiguratorPanel';
import {
  getGenericSelectionCode,
  getSchoolShortTag,
  type CatalogueWithCount,
  type MerchTypeRow,
  type SelectionRow,
} from '@/lib/queries';
import { joinClasses } from '@/lib/utils';
import styles from './Catalogues.module.css';

interface CataloguesExplorerClientProps {
  catalogues: CatalogueWithCount[];
  selections: SelectionRow[];
  merchTypes: MerchTypeRow[];
  genericCatalogueIds: number[];
  initialSchool?: string;
}

export function CataloguesExplorerClient({
  catalogues,
  selections,
  merchTypes,
  genericCatalogueIds,
  initialSchool = 'ALL',
}: CataloguesExplorerClientProps) {
  const [selectedSchool, setSelectedSchool] = useState<string>(
    initialSchool.toUpperCase()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSelectionId, setActiveSelectionId] = useState<string | null>(
    null
  );
  const [remoteMatches, setRemoteMatches] = useState<{
    query: string;
    selectionIds: number[];
    genericCatalogueIds: number[];
  } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const catalogueMap = useMemo(
    () => new Map(catalogues.map((c) => [c.catalogue_id, c])),
    [catalogues]
  );

  const genericSet = useMemo(
    () => new Set(genericCatalogueIds),
    [genericCatalogueIds]
  );

  // Build lightweight selection card groups without loading 432 designs upfront
  const selectionGroups = useMemo<SelectionGroup[]>(() => {
    const groups: SelectionGroup[] = [];

    for (const sel of selections) {
      const cat = catalogueMap.get(sel.catalogue_id);
      if (!cat) continue;
      groups.push({
        id: `sel-${sel.selection_id}`,
        selectionId: sel.selection_id,
        selectionCode: sel.selection_code,
        selectionName: sel.selection_name,
        selectionDescription: sel.selection_description,
        displayImage: sel.display_image,
        catalogue: cat,
        isGeneric: false,
      });
    }

    for (const cat of catalogues) {
      if (!genericSet.has(cat.catalogue_id)) continue;
      const shortTag = getSchoolShortTag(cat.catalogue_code);
      groups.push({
        id: `generic-${cat.catalogue_id}`,
        selectionId: null,
        selectionCode: getGenericSelectionCode(cat.catalogue_code),
        selectionName: `${shortTag} School Spirit Designs`,
        selectionDescription: `${shortTag} school, mascot & chant designs`,
        displayImage: cat.banner_image,
        catalogue: cat,
        isGeneric: true,
      });
    }

    return groups;
  }, [catalogues, selections, catalogueMap, genericSet]);

  // Debounced lazy design-code lookup only when typing a query >= 2 chars
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/selection-options?mode=search&q=${encodeURIComponent(q)}`,
          { signal: controller.signal, cache: 'no-store' }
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
      } catch {
        // Abort or offline lookup silently falls back to local selection matching
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const schoolTabs = useMemo(() => {
    const tags = catalogues.map((c) => ({
      tag: c.shortTag,
      label: c.shortTag,
    }));
    return [{ tag: 'ALL', label: 'All Schools' }, ...tags];
  }, [catalogues]);

  const filteredGroups = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const remoteSelSet =
      remoteMatches && remoteMatches.query === query
        ? new Set(remoteMatches.selectionIds)
        : null;
    const remoteGenSet =
      remoteMatches && remoteMatches.query === query
        ? new Set(remoteMatches.genericCatalogueIds)
        : null;

    return selectionGroups.filter((group) => {
      const schoolTag = getSchoolShortTag(group.catalogue.catalogue_code);

      if (selectedSchool !== 'ALL' && schoolTag !== selectedSchool) {
        return false;
      }

      if (!query) return true;

      const localMatch =
        group.selectionName.toLowerCase().includes(query) ||
        group.selectionCode.toLowerCase().includes(query) ||
        (group.selectionDescription?.toLowerCase().includes(query) ?? false) ||
        group.catalogue.catalogue_name.toLowerCase().includes(query);

      if (localMatch) return true;

      if (group.isGeneric && remoteGenSet) {
        return remoteGenSet.has(group.catalogue.catalogue_id);
      }
      if (!group.isGeneric && group.selectionId !== null && remoteSelSet) {
        return remoteSelSet.has(group.selectionId);
      }

      return false;
    });
  }, [selectionGroups, selectedSchool, searchQuery, remoteMatches]);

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
    <div className={styles.spaceStack}>
      {/* School Summary Cards */}
      <div className={styles.schoolStrip}>
        {catalogues.map((cat, idx) => (
          <Link
            key={cat.catalogue_id}
            href={`/catalogues/${cat.catalogue_code}`}
            className={styles.schoolStripCard}
          >
            {cat.banner_image ? (
              <SafeBrandImage
                src={cat.banner_image}
                alt={`${cat.catalogue_name} banner`}
                label={cat.shortTag}
                fit="cover"
                priority={idx === 0}
                className={styles.schoolBanner}
                sizes="(max-width: 640px) 88vw, (max-width: 1024px) 44vw, 280px"
              />
            ) : null}
            <div className={styles.schoolStripRow}>
              <div style={{ minWidth: 0, paddingRight: 10 }}>
                <span className="badge badge-blue">{cat.shortTag}</span>
                <h2 className={styles.schoolName}>{cat.catalogue_name}</h2>
                <p className={styles.schoolSub}>Shop designs</p>
              </div>
              <span className={styles.circleArrow} aria-hidden="true">
                →
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div
          className={styles.tabRow}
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
                aria-pressed={active}
                className={joinClasses(
                  'pill-tab',
                  active && 'pill-tab-active'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className={joinClasses('search-box', styles.searchWrap)}>
          <Search className="search-icon" strokeWidth={2} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player, design name, or code (e.g. KC1)..."
            aria-label="Search selections by player, name, or design code"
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
            onClose={() => setActiveSelectionId(null)}
          />
        ) : null}
      </div>

      {/* Selections Grid */}
      {filteredGroups.length === 0 ? (
        <div className="card card-center">
          <h3 style={{ fontSize: 20, fontWeight: 700 }}>
            No matching sheets found
          </h3>
          <p className="muted-text" style={{ marginTop: 8 }}>
            Try clearing your search or switching back to All Schools.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSchool('ALL');
              setSearchQuery('');
            }}
            className="btn btn-pink"
            style={{ marginTop: 20 }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className={styles.selectionGrid}>
          {filteredGroups.map((group) => {
            const schoolTag = getSchoolShortTag(group.catalogue.catalogue_code);
            const isSelected = activeSelectionId === group.id;

            return (
              <button
                key={group.id}
                type="button"
                onClick={() => handleSelectGroup(group)}
                aria-pressed={isSelected}
                className={joinClasses(
                  styles.selectionCard,
                  isSelected && styles.selectionCardActive
                )}
              >
                <div>
                  <span
                    className={joinClasses(
                      'badge',
                      group.isGeneric ? 'badge-pink' : 'badge-blue'
                    )}
                  >
                    {group.isGeneric ? `${schoolTag} Spirit` : schoolTag}
                  </span>

                  <SafeBrandImage
                    src={group.displayImage}
                    alt={`${group.selectionName} preview sheet`}
                    label={
                      group.isGeneric
                        ? `${schoolTag} Spirit Set`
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
  );
}
