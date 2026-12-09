'use client';

import { useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import { CloudinaryImageInput } from '@/components/CloudinaryImageInput';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import type {
  AdminInventoryData,
  AdminMaterialWithMerch,
} from '@/lib/admin-queries';
import { fetchWithAuth } from '@/lib/client-fetch';
import { formatPeso, getSchoolShortTag } from '@/lib/queries';
import { joinClasses } from '@/lib/utils';
import type { Database } from '@/types/database';
import styles from './Admin.module.css';

type CatalogueRow = Database['public']['Tables']['catalogues']['Row'];
type SelectionRow = Database['public']['Tables']['selections']['Row'];
type DesignRow = Database['public']['Tables']['designs']['Row'];
type MerchTypeRow = Database['public']['Tables']['merch_types']['Row'];

type AdminTab =
  | 'materials'
  | 'catalogues'
  | 'selections'
  | 'designs'
  | 'merch';

export function AdminInventoryClient({
  initialData,
}: {
  initialData: AdminInventoryData;
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>('materials');

  // Materials state
  const [materials, setMaterials] = useState<AdminMaterialWithMerch[]>(
    initialData.materials
  );
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      initialData.materials.map((m) => [m.material_id, String(m.stock)])
    )
  );
  const [merchFilter, setMerchFilter] = useState<string>('ALL');
  const [sizeFilter, setSizeFilter] = useState<string>('ALL');
  const [colorFilter, setColorFilter] = useState<string>('ALL');
  const [lowStockOnly, setLowStockOnly] = useState<boolean>(false);
  const [matSearch, setMatSearch] = useState<string>('');

  // Catalogues state
  const [catalogues, setCatalogues] = useState<CatalogueRow[]>(
    initialData.catalogues
  );
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatCode, setNewCatCode] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatBanner, setNewCatBanner] = useState('');
  const [editingCat, setEditingCat] = useState<CatalogueRow | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');
  const [editCatBanner, setEditCatBanner] = useState('');

  // Selections state
  const [selections, setSelections] = useState<SelectionRow[]>(
    initialData.selections
  );
  const [selCatFilter, setSelCatFilter] = useState<string>('ALL');
  const [selSearch, setSelSearch] = useState<string>('');
  const [showNewSel, setShowNewSel] = useState(false);
  const [newSelCatId, setNewSelCatId] = useState<number>(
    initialData.catalogues[0]?.catalogue_id ?? 1
  );
  const [newSelCode, setNewSelCode] = useState('');
  const [newSelName, setNewSelName] = useState('');
  const [newSelDesc, setNewSelDesc] = useState('');
  const [newSelImage, setNewSelImage] = useState('');
  const [editingSel, setEditingSel] = useState<SelectionRow | null>(null);
  const [editSelCatId, setEditSelCatId] = useState<number>(1);
  const [editSelName, setEditSelName] = useState('');
  const [editSelDesc, setEditSelDesc] = useState('');
  const [editSelImage, setEditSelImage] = useState('');

  // Designs state
  const [designs, setDesigns] = useState<DesignRow[]>(initialData.designs);
  const [designCatFilter, setDesignCatFilter] = useState<string>('ALL');
  const [designSearch, setDesignSearch] = useState<string>('');
  const [designLimit, setDesignLimit] = useState<number>(60);
  const [showNewDesign, setShowNewDesign] = useState(false);
  const [newDesCatId, setNewDesCatId] = useState<number>(
    initialData.catalogues[0]?.catalogue_id ?? 1
  );
  const [newDesSelId, setNewDesSelId] = useState<string>('');
  const [newDesSlotId, setNewDesSlotId] = useState<string>('');
  const [newDesCode, setNewDesCode] = useState('');
  const [newDesName, setNewDesName] = useState('');
  const [newDesImage, setNewDesImage] = useState('');
  const [editingDesign, setEditingDesign] = useState<DesignRow | null>(null);
  const [editDesSelId, setEditDesSelId] = useState<string>('');
  const [editDesSlotId, setEditDesSlotId] = useState<string>('');
  const [editDesName, setEditDesName] = useState('');
  const [editDesImage, setEditDesImage] = useState('');

  // Merch types state
  const [merchTypes, setMerchTypes] = useState<MerchTypeRow[]>(
    initialData.merchTypes
  );
  const [merchDrafts, setMerchDrafts] = useState<
    Record<
      number,
      {
        merch_name: string;
        base_price: string;
        back_design_fee: string;
        is_active: boolean;
      }
    >
  >(() =>
    Object.fromEntries(
      initialData.merchTypes.map((m) => [
        m.merch_type_id,
        {
          merch_name: m.merch_name,
          base_price: String(m.base_price),
          back_design_fee: String(m.back_design_fee),
          is_active: m.is_active,
        },
      ])
    )
  );

  // Tracks active save request key and simple confirmation text
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  // Filter option lists and filtered table rows
  const merchOptions = [
    'ALL',
    ...Array.from(new Set(materials.map((m) => m.merch_name))),
  ];
  const sizeOptions = [
    'ALL',
    ...Array.from(new Set(materials.map((m) => m.size))),
  ];
  const colorOptions = [
    'ALL',
    ...Array.from(new Set(materials.map((m) => m.color))),
  ];

  const matQuery = matSearch.trim().toLowerCase();
  const filteredMaterials = materials.filter((m) => {
    if (merchFilter !== 'ALL' && m.merch_name !== merchFilter) return false;
    if (sizeFilter !== 'ALL' && m.size !== sizeFilter) return false;
    if (colorFilter !== 'ALL' && m.color !== colorFilter) return false;
    if (lowStockOnly && m.stock > 10) return false;
    if (!matQuery) return true;
    return (
      m.material_name.toLowerCase().includes(matQuery) ||
      m.merch_name.toLowerCase().includes(matQuery) ||
      m.size.toLowerCase().includes(matQuery) ||
      m.color.toLowerCase().includes(matQuery)
    );
  });

  const selQuery = selSearch.trim().toLowerCase();
  const filteredSelections = selections.filter((s) => {
    if (selCatFilter !== 'ALL' && String(s.catalogue_id) !== selCatFilter) {
      return false;
    }
    if (!selQuery) return true;
    return (
      s.selection_name.toLowerCase().includes(selQuery) ||
      s.selection_code.toLowerCase().includes(selQuery) ||
      (s.selection_description?.toLowerCase().includes(selQuery) ?? false)
    );
  });

  const desQuery = designSearch.trim().toLowerCase();
  const filteredDesigns = designs.filter((d) => {
    if (
      designCatFilter !== 'ALL' &&
      String(d.catalogue_id) !== designCatFilter
    ) {
      return false;
    }
    if (!desQuery) return true;
    return (
      d.design_code.toLowerCase().includes(desQuery) ||
      d.design_name.toLowerCase().includes(desQuery)
    );
  });

  const selectionsForNewDesign = selections.filter(
    (s) => s.catalogue_id === newDesCatId
  );
  const selectionsForEditDesign = editingDesign
    ? selections.filter((s) => s.catalogue_id === editingDesign.catalogue_id)
    : [];

  function clearAlerts() {
    setFeedback('');
  }

  // Saves updated blank material stock count
  async function handleSaveMaterialStock(mat: AdminMaterialWithMerch) {
    clearAlerts();
    const parsedStock = Number(stockDrafts[mat.material_id] ?? mat.stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      alert('Stock must be a whole number >= 0.');
      return;
    }

    setBusyKey(`mat_${mat.material_id}`);
    try {
      const res = await fetchWithAuth('/api/admin/materials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          material_id: mat.material_id,
          stock: parsedStock,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        alert(json.error || 'Failed to update stock.');
        return;
      }

      setMaterials((prev) =>
        prev.map((m) =>
          m.material_id === mat.material_id ? { ...m, stock: parsedStock } : m
        )
      );
      setFeedback(`Updated "${mat.material_name}" stock to ${parsedStock}.`);
    } catch (err) {
      console.error('Update stock error:', err);
      alert('Network error updating stock.');
    } finally {
      setBusyKey(null);
    }
  }

  // Creates a new school catalogue
  async function handleCreateCatalogue(e: React.FormEvent) {
    e.preventDefault();
    clearAlerts();
    setBusyKey('create_cat');
    try {
      const res = await fetchWithAuth('/api/admin/catalogues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogue_code: newCatCode.trim().toLowerCase(),
          catalogue_name: newCatName.trim(),
          catalogue_description: newCatDesc.trim() || null,
          banner_image: newCatBanner.trim() || null,
          is_active: true,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        catalogue?: CatalogueRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.catalogue) {
        alert(json.error || 'Failed to create catalogue.');
        return;
      }
      setCatalogues((prev) => [...prev, json.catalogue!]);
      setNewCatCode('');
      setNewCatName('');
      setNewCatDesc('');
      setNewCatBanner('');
      setShowNewCat(false);
      setFeedback(`Created catalogue "${json.catalogue.catalogue_name}".`);
    } catch (err) {
      console.error('Create catalogue error:', err);
      alert('Network error creating catalogue.');
    } finally {
      setBusyKey(null);
    }
  }

  function startEditCat(cat: CatalogueRow) {
    clearAlerts();
    setEditingCat(cat);
    setEditCatName(cat.catalogue_name);
    setEditCatDesc(cat.catalogue_description ?? '');
    setEditCatBanner(cat.banner_image ?? '');
  }

  // Saves edits to an existing school catalogue
  async function handleSaveEditCat(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCat) return;
    clearAlerts();
    setBusyKey(`cat_${editingCat.catalogue_id}`);
    try {
      const res = await fetchWithAuth('/api/admin/catalogues', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogue_id: editingCat.catalogue_id,
          catalogue_name: editCatName.trim(),
          catalogue_description: editCatDesc.trim() || null,
          banner_image: editCatBanner.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        catalogue?: CatalogueRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.catalogue) {
        alert(json.error || 'Failed to save catalogue.');
        return;
      }
      setCatalogues((prev) =>
        prev.map((c) =>
          c.catalogue_id === json.catalogue!.catalogue_id ? json.catalogue! : c
        )
      );
      setEditingCat(null);
      setFeedback(`Updated catalogue "${json.catalogue.catalogue_name}".`);
    } catch (err) {
      console.error('Save catalogue error:', err);
      alert('Network error saving catalogue.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleCatalogue(
    catalogueId: number,
    nextActive: boolean
  ) {
    clearAlerts();
    setBusyKey(`cat_${catalogueId}`);
    try {
      const res = await fetchWithAuth('/api/admin/catalogues', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogue_id: catalogueId,
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        alert(json.error || 'Failed to update catalogue.');
        return;
      }
      setCatalogues((prev) =>
        prev.map((c) =>
          c.catalogue_id === catalogueId ? { ...c, is_active: nextActive } : c
        )
      );
      setFeedback(`Catalogue ${nextActive ? 'activated' : 'hidden'}.`);
    } catch (err) {
      console.error('Toggle catalogue error:', err);
      alert('Network error toggling catalogue.');
    } finally {
      setBusyKey(null);
    }
  }

  // Creates a new player/selection sheet
  async function handleCreateSelection(e: React.FormEvent) {
    e.preventDefault();
    clearAlerts();
    setBusyKey('create_sel');
    try {
      const res = await fetchWithAuth('/api/admin/selections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogue_id: newSelCatId,
          selection_code: newSelCode.trim().toLowerCase(),
          selection_name: newSelName.trim(),
          selection_description: newSelDesc.trim() || null,
          display_image: newSelImage.trim() || null,
          is_active: true,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        selection?: SelectionRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.selection) {
        alert(json.error || 'Failed to create selection.');
        return;
      }
      setSelections((prev) => [...prev, json.selection!]);
      setNewSelCode('');
      setNewSelName('');
      setNewSelDesc('');
      setNewSelImage('');
      setShowNewSel(false);
      setFeedback(`Created selection "${json.selection.selection_name}".`);
    } catch (err) {
      console.error('Create selection error:', err);
      alert('Network error creating selection.');
    } finally {
      setBusyKey(null);
    }
  }

  function startEditSel(sel: SelectionRow) {
    clearAlerts();
    setEditingSel(sel);
    setEditSelCatId(sel.catalogue_id);
    setEditSelName(sel.selection_name);
    setEditSelDesc(sel.selection_description ?? '');
    setEditSelImage(sel.display_image ?? '');
  }

  // Saves edits to an existing player/selection sheet
  async function handleSaveEditSel(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSel) return;
    clearAlerts();
    setBusyKey(`sel_${editingSel.selection_id}`);
    try {
      const res = await fetchWithAuth('/api/admin/selections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selection_id: editingSel.selection_id,
          catalogue_id: editSelCatId,
          selection_name: editSelName.trim(),
          selection_description: editSelDesc.trim() || null,
          display_image: editSelImage.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        selection?: SelectionRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.selection) {
        alert(json.error || 'Failed to update selection.');
        return;
      }
      setSelections((prev) =>
        prev.map((s) =>
          s.selection_id === json.selection!.selection_id ? json.selection! : s
        )
      );
      setEditingSel(null);
      setFeedback(`Updated selection "${json.selection.selection_name}".`);
    } catch (err) {
      console.error('Save selection error:', err);
      alert('Network error saving selection.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleSelection(
    selectionId: number,
    nextActive: boolean
  ) {
    clearAlerts();
    setBusyKey(`sel_${selectionId}`);
    try {
      const res = await fetchWithAuth('/api/admin/selections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selection_id: selectionId,
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        alert(json.error || 'Failed to toggle selection.');
        return;
      }
      setSelections((prev) =>
        prev.map((s) =>
          s.selection_id === selectionId ? { ...s, is_active: nextActive } : s
        )
      );
      setFeedback(`Selection ${nextActive ? 'activated' : 'hidden'}.`);
    } catch (err) {
      console.error('Toggle selection error:', err);
      alert('Network error toggling selection.');
    } finally {
      setBusyKey(null);
    }
  }

  // Creates a new design record and links all merch types
  async function handleCreateDesign(e: React.FormEvent) {
    e.preventDefault();
    clearAlerts();
    setBusyKey('create_des');
    try {
      const res = await fetchWithAuth('/api/admin/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogue_id: newDesCatId,
          selection_id: newDesSelId ? Number(newDesSelId) : null,
          slot_id: newDesSlotId ? Number(newDesSlotId) : null,
          design_code: newDesCode.trim().toLowerCase(),
          design_name: newDesName.trim(),
          display_image: newDesImage.trim(),
          is_active: true,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        design?: DesignRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.design) {
        alert(json.error || 'Failed to create design.');
        return;
      }
      setDesigns((prev) => [json.design!, ...prev]);
      setNewDesCode('');
      setNewDesName('');
      setNewDesImage('');
      setShowNewDesign(false);
      setFeedback(`Created design "${json.design.design_code}".`);
    } catch (err) {
      console.error('Create design error:', err);
      alert('Network error creating design.');
    } finally {
      setBusyKey(null);
    }
  }

  function startEditDesign(des: DesignRow) {
    clearAlerts();
    setEditingDesign(des);
    setEditDesSelId(des.selection_id ? String(des.selection_id) : '');
    setEditDesSlotId(des.slot_id ? String(des.slot_id) : '');
    setEditDesName(des.design_name);
    setEditDesImage(des.display_image ?? '');
  }

  // Saves edits to an existing design
  async function handleSaveEditDesign(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDesign) return;
    clearAlerts();
    setBusyKey(`des_${editingDesign.design_id}`);
    try {
      const res = await fetchWithAuth('/api/admin/designs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          design_id: editingDesign.design_id,
          selection_id: editDesSelId ? Number(editDesSelId) : null,
          slot_id: editDesSlotId ? Number(editDesSlotId) : null,
          design_name: editDesName.trim(),
          display_image: editDesImage.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        design?: DesignRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.design) {
        alert(json.error || 'Failed to update design.');
        return;
      }
      setDesigns((prev) =>
        prev.map((d) =>
          d.design_id === json.design!.design_id ? json.design! : d
        )
      );
      setEditingDesign(null);
      setFeedback(`Updated design "${json.design.design_code}".`);
    } catch (err) {
      console.error('Update design error:', err);
      alert('Network error updating design.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleDesign(designId: number, nextActive: boolean) {
    clearAlerts();
    setBusyKey(`des_${designId}`);
    try {
      const res = await fetchWithAuth('/api/admin/designs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          design_id: designId,
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        alert(json.error || 'Failed to update design.');
        return;
      }
      setDesigns((prev) =>
        prev.map((d) =>
          d.design_id === designId ? { ...d, is_active: nextActive } : d
        )
      );
      setFeedback(`Design ${nextActive ? 'activated' : 'hidden'}.`);
    } catch (err) {
      console.error('Toggle design error:', err);
      alert('Network error toggling design.');
    } finally {
      setBusyKey(null);
    }
  }

  // Saves merch pricing and active status
  async function handleSaveMerchType(merch: MerchTypeRow) {
    clearAlerts();
    const draft = merchDrafts[merch.merch_type_id];
    if (!draft) return;

    const basePrice = Number(draft.base_price);
    const backFee = Number(draft.back_design_fee);
    if (Number.isNaN(basePrice) || basePrice < 0) {
      alert('Base price must be >= 0.');
      return;
    }
    if (Number.isNaN(backFee) || backFee < 0) {
      alert('Back design fee must be >= 0.');
      return;
    }

    setBusyKey(`merch_${merch.merch_type_id}`);
    try {
      const res = await fetchWithAuth('/api/admin/merch-types', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merch_type_id: merch.merch_type_id,
          merch_name: draft.merch_name.trim(),
          base_price: basePrice,
          back_design_fee: backFee,
          is_active: draft.is_active,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        merch_type?: MerchTypeRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.merch_type) {
        alert(json.error || 'Failed to update merch type.');
        return;
      }
      setMerchTypes((prev) =>
        prev.map((m) =>
          m.merch_type_id === json.merch_type!.merch_type_id
            ? json.merch_type!
            : m
        )
      );
      setFeedback(
        `Updated "${json.merch_type.merch_name}" (${formatPeso(
          Number(json.merch_type.base_price)
        )}).`
      );
    } catch (err) {
      console.error('Update merch type error:', err);
      alert('Network error updating merch type.');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className={styles.stack}>
      {/* Sub-navigation Tabs */}
      <div className="btn-row" style={{ gap: 8 }}>
        {(
          [
            ['materials', `Blank Materials (${materials.length})`],
            ['catalogues', `Catalogues (${catalogues.length})`],
            ['selections', `Selections (${selections.length})`],
            ['designs', `Designs (${designs.length})`],
            ['merch', `Merch & Pricing (${merchTypes.length})`],
          ] as [AdminTab, string][]
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => {
              setActiveTab(tabKey);
              clearAlerts();
            }}
            className={joinClasses(
              'pill-tab',
              activeTab === tabKey ? 'pill-tab-active' : 'btn-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback ? <p className="saved-note">{feedback}</p> : null}

      {/* TAB 1: RAW BLANK MATERIALS */}
      {activeTab === 'materials' ? (
        <div className={styles.stack} style={{ gap: 16 }}>
          <div className={styles.fiveFilterGrid}>
            <div className="search-box">
              <Search className="search-icon" />
              <input
                type="search"
                value={matSearch}
                onChange={(e) => setMatSearch(e.target.value)}
                placeholder="Search blank name, style, size, color..."
                className="search-input"
              />
              {matSearch ? (
                <button
                  type="button"
                  onClick={() => setMatSearch('')}
                  aria-label="Clear search"
                  className="search-clear"
                >
                  <X size={14} />
                </button>
              ) : null}
            </div>

            <select
              value={merchFilter}
              onChange={(e) => setMerchFilter(e.target.value)}
              aria-label="Filter by shirt or merch style"
              className={styles.pillSelect}
            >
              {merchOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'ALL' ? 'All Styles' : opt}
                </option>
              ))}
            </select>

            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              aria-label="Filter by size"
              className={styles.pillSelect}
            >
              {sizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'ALL' ? 'All Sizes' : `Size ${opt}`}
                </option>
              ))}
            </select>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <select
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
                aria-label="Filter by color"
                className={styles.pillSelect}
                style={{ flex: 1 }}
              >
                {colorOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'ALL' ? 'All Colors' : opt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setLowStockOnly((v) => !v)}
                className={joinClasses(
                  'pill-tab',
                  lowStockOnly && 'pill-tab-active'
                )}
                style={{ height: 40, flexShrink: 0, padding: '0 12px', fontSize: 12 }}
              >
                ≤10
              </button>
            </div>
          </div>

          <div className="table-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Blank Material</th>
                    <th>Style</th>
                    <th>Size</th>
                    <th>Color</th>
                    <th>Stock</th>
                    <th style={{ textAlign: 'right' }}>Save</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMaterials.map((mat) => {
                    const draft =
                      stockDrafts[mat.material_id] ?? String(mat.stock);
                    const dirty = Number(draft) !== mat.stock;
                    return (
                      <tr key={mat.material_id}>
                        <td style={{ fontWeight: 500 }}>{mat.material_name}</td>
                        <td style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-text)' }}>
                          {mat.merch_name}
                        </td>
                        <td style={{ fontSize: 12, fontWeight: 700 }}>{mat.size}</td>
                        <td style={{ fontSize: 12 }}>{mat.color}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            value={draft}
                            onChange={(e) =>
                              setStockDrafts((prev) => ({
                                ...prev,
                                [mat.material_id]: e.target.value,
                              }))
                            }
                            aria-label={`Stock for ${mat.material_name}`}
                            className={joinClasses(
                              styles.stockInput,
                              mat.stock <= 10 && styles.stockLow
                            )}
                          />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            disabled={
                              !dirty || busyKey === `mat_${mat.material_id}`
                            }
                            onClick={() => handleSaveMaterialStock(mat)}
                            className="btn btn-blue btn-sm"
                          >
                            {busyKey === `mat_${mat.material_id}`
                              ? 'Saving...'
                              : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 2: CATALOGUES */}
      {activeTab === 'catalogues' ? (
        <div className={styles.stack}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => setShowNewCat((v) => !v)}
              className="btn btn-pink btn-sm"
            >
              <Plus size={14} />
              <span>{showNewCat ? 'Cancel' : 'New Catalogue'}</span>
            </button>
          </div>

          {showNewCat ? (
            <form
              onSubmit={handleCreateCatalogue}
              className="card card-padded form-stack"
            >
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                Create New Catalogue
              </h2>
              <div className={styles.twoCol}>
                <div>
                  <label htmlFor="new-cat-code" className="form-label">
                    Catalogue Code *
                  </label>
                  <input
                    id="new-cat-code"
                    type="text"
                    required
                    value={newCatCode}
                    onChange={(e) => setNewCatCode(e.target.value)}
                    placeholder="uaap-s89-feu-mbb"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="new-cat-name" className="form-label">
                    Catalogue Name *
                  </label>
                  <input
                    id="new-cat-name"
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="UAAP S89 FEU Men's Basketball"
                    className="form-input"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="new-cat-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="new-cat-desc"
                  rows={2}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="form-textarea"
                />
              </div>
              <CloudinaryImageInput
                id="new-cat-banner"
                label="Banner Image (Recommended: 1600×900 • 16:9, Optional)"
                value={newCatBanner}
                onChange={setNewCatBanner}
                folder="printedbymicah/catalogues"
              />
              <div>
                <button
                  type="submit"
                  disabled={busyKey === 'create_cat'}
                  className="btn btn-pink btn-sm"
                >
                  {busyKey === 'create_cat'
                    ? 'Creating...'
                    : 'Create Catalogue →'}
                </button>
              </div>
            </form>
          ) : null}

          {editingCat ? (
            <form
              onSubmit={handleSaveEditCat}
              className="card-cream card-padded form-stack"
            >
              <div className={styles.rowBetween}>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                  Edit Catalogue: {editingCat.catalogue_code}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className={styles.closeIconBtn}
                >
                  <X size={16} />
                </button>
              </div>
              <div>
                <label htmlFor="edit-cat-name" className="form-label">
                  Catalogue Name *
                </label>
                <input
                  id="edit-cat-name"
                  type="text"
                  required
                  value={editCatName}
                  onChange={(e) => setEditCatName(e.target.value)}
                  className="form-input form-input-white"
                />
              </div>
              <div>
                <label htmlFor="edit-cat-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="edit-cat-desc"
                  rows={2}
                  value={editCatDesc}
                  onChange={(e) => setEditCatDesc(e.target.value)}
                  className="form-textarea form-textarea-white"
                />
              </div>
              <CloudinaryImageInput
                id="edit-cat-banner"
                label="Banner Image (Recommended: 1600×900 • 16:9)"
                value={editCatBanner}
                onChange={setEditCatBanner}
                folder="printedbymicah/catalogues"
              />
              <div>
                <button
                  type="submit"
                  disabled={busyKey === `cat_${editingCat.catalogue_id}`}
                  className="btn btn-pink btn-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          ) : null}

          <div className={styles.twoCol}>
            {catalogues.map((cat) => (
              <div
                key={cat.catalogue_id}
                className="card card-padded"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div>
                  <div className={styles.rowBetween}>
                    <span className="badge badge-blue">
                      {getSchoolShortTag(cat.catalogue_code)}
                    </span>
                    <button
                      type="button"
                      disabled={busyKey === `cat_${cat.catalogue_id}`}
                      onClick={() =>
                        handleToggleCatalogue(cat.catalogue_id, !cat.is_active)
                      }
                      className={joinClasses(
                        'badge',
                        cat.is_active ? 'badge-blue' : 'badge-cream'
                      )}
                    >
                      {cat.is_active ? 'Active ✓' : 'Hidden'}
                    </button>
                  </div>
                  <h3 style={{ marginTop: 12, fontSize: 18, fontWeight: 700 }}>
                    {cat.catalogue_name}
                  </h3>
                  <p className="muted-text" style={{ marginTop: 4, fontSize: 12 }}>
                    {cat.catalogue_description || 'No description'}
                  </p>
                </div>

                <div
                  className={styles.rowBetween}
                  style={{
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-light)',
                  }}
                >
                  <span className="code-text" style={{ fontSize: 12, color: 'var(--gray-text)', fontWeight: 500 }}>
                    {cat.catalogue_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditCat(cat)}
                    className="btn btn-white btn-sm"
                    style={{ backgroundColor: 'var(--cream)' }}
                  >
                    <Pencil size={12} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: SELECTIONS */}
      {activeTab === 'selections' ? (
        <div className={styles.stack}>
          <div className={styles.filterRow}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <select
                value={selCatFilter}
                onChange={(e) => setSelCatFilter(e.target.value)}
                aria-label="Filter selections by catalogue"
                className={styles.pillSelect}
              >
                <option value="ALL">All Schools ({selections.length})</option>
                {catalogues.map((c) => (
                  <option key={c.catalogue_id} value={String(c.catalogue_id)}>
                    {c.catalogue_name}
                  </option>
                ))}
              </select>

              <div className="search-box" style={{ width: 256 }}>
                <Search className="search-icon" />
                <input
                  type="search"
                  value={selSearch}
                  onChange={(e) => setSelSearch(e.target.value)}
                  placeholder="Search player or code..."
                  className="search-input"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowNewSel((v) => !v);
                setEditingSel(null);
              }}
              className="btn btn-pink btn-sm"
            >
              <Plus size={14} />
              <span>{showNewSel ? 'Cancel' : 'New Selection'}</span>
            </button>
          </div>

          {showNewSel ? (
            <form
              onSubmit={handleCreateSelection}
              className="card card-padded form-stack"
            >
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                Create New Player / Selection Sheet
              </h2>
              <div className={styles.threeCol}>
                <div>
                  <label htmlFor="new-sel-cat" className="form-label">
                    Catalogue *
                  </label>
                  <select
                    id="new-sel-cat"
                    value={newSelCatId}
                    onChange={(e) => setNewSelCatId(Number(e.target.value))}
                    className="form-select"
                  >
                    {catalogues.map((c) => (
                      <option key={c.catalogue_id} value={c.catalogue_id}>
                        {c.catalogue_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-sel-code" className="form-label">
                    Selection Code *
                  </label>
                  <input
                    id="new-sel-code"
                    type="text"
                    required
                    value={newSelCode}
                    onChange={(e) => setNewSelCode(e.target.value)}
                    placeholder="ust89-newplayer"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="new-sel-name" className="form-label">
                    Selection Name *
                  </label>
                  <input
                    id="new-sel-name"
                    type="text"
                    required
                    value={newSelName}
                    onChange={(e) => setNewSelName(e.target.value)}
                    placeholder="Player Name"
                    className="form-input"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="new-sel-desc" className="form-label">
                  Description (e.g. #14 - UST Men&apos;s Basketball)
                </label>
                <input
                  id="new-sel-desc"
                  type="text"
                  value={newSelDesc}
                  onChange={(e) => setNewSelDesc(e.target.value)}
                  className="form-input"
                />
              </div>
              <CloudinaryImageInput
                id="new-sel-img"
                label="Selection Reference Sheet Image"
                value={newSelImage}
                onChange={setNewSelImage}
                folder="printedbymicah/selections"
              />
              <div>
                <button
                  type="submit"
                  disabled={busyKey === 'create_sel'}
                  className="btn btn-pink btn-sm"
                >
                  {busyKey === 'create_sel'
                    ? 'Creating...'
                    : 'Create Selection →'}
                </button>
              </div>
            </form>
          ) : null}

          {editingSel ? (
            <form
              onSubmit={handleSaveEditSel}
              className="card-cream card-padded form-stack"
            >
              <div className={styles.rowBetween}>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                  Edit Selection: {editingSel.selection_code}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingSel(null)}
                  className={styles.closeIconBtn}
                >
                  <X size={16} />
                </button>
              </div>
              <div className={styles.twoCol}>
                <div>
                  <label htmlFor="edit-sel-cat" className="form-label">
                    Catalogue
                  </label>
                  <select
                    id="edit-sel-cat"
                    value={editSelCatId}
                    onChange={(e) => setEditSelCatId(Number(e.target.value))}
                    className="form-select form-select-white"
                  >
                    {catalogues.map((c) => (
                      <option key={c.catalogue_id} value={c.catalogue_id}>
                        {c.catalogue_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-sel-name" className="form-label">
                    Selection Name *
                  </label>
                  <input
                    id="edit-sel-name"
                    type="text"
                    required
                    value={editSelName}
                    onChange={(e) => setEditSelName(e.target.value)}
                    className="form-input form-input-white"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="edit-sel-desc" className="form-label">
                  Description
                </label>
                <input
                  id="edit-sel-desc"
                  type="text"
                  value={editSelDesc}
                  onChange={(e) => setEditSelDesc(e.target.value)}
                  className="form-input form-input-white"
                />
              </div>
              <CloudinaryImageInput
                id="edit-sel-img"
                label="Selection Reference Sheet Image"
                value={editSelImage}
                onChange={setEditSelImage}
                folder="printedbymicah/selections"
              />
              <div>
                <button
                  type="submit"
                  disabled={busyKey === `sel_${editingSel.selection_id}`}
                  className="btn btn-pink btn-sm"
                >
                  Save Selection Changes
                </button>
              </div>
            </form>
          ) : null}

          <div className={joinClasses(styles.twoCol, styles.threeColLg)}>
            {filteredSelections.map((sel) => {
              const cat = catalogues.find(
                (c) => c.catalogue_id === sel.catalogue_id
              );
              return (
                <div
                  key={sel.selection_id}
                  className="card"
                  style={{
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <SafeBrandImage
                      src={sel.display_image}
                      alt={sel.selection_name}
                      label={sel.selection_name}
                      className={styles.selThumb}
                      imgClassName={styles.thumbPad}
                      sizes="64px"
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span className="badge badge-blue" style={{ fontSize: 10 }}>
                        {cat ? getSchoolShortTag(cat.catalogue_code) : 'UAAP'}
                      </span>
                      <h3
                        style={{
                          marginTop: 4,
                          fontSize: 16,
                          fontWeight: 700,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {sel.selection_name}
                      </h3>
                      <p
                        style={{
                          fontSize: 12,
                          color: 'var(--gray-text)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {sel.selection_description || sel.selection_code}
                      </p>
                    </div>
                  </div>

                  <div
                    className={styles.rowBetween}
                    style={{
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-light)',
                    }}
                  >
                    <button
                      type="button"
                      disabled={busyKey === `sel_${sel.selection_id}`}
                      onClick={() =>
                        handleToggleSelection(sel.selection_id, !sel.is_active)
                      }
                      className={joinClasses(
                        'badge',
                        sel.is_active ? 'badge-blue' : 'badge-cream'
                      )}
                    >
                      {sel.is_active ? 'Active ✓' : 'Hidden'}
                    </button>

                    <button
                      type="button"
                      onClick={() => startEditSel(sel)}
                      className="btn btn-white btn-sm"
                      style={{ backgroundColor: 'var(--cream)' }}
                    >
                      <Pencil size={12} />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 4: DESIGNS */}
      {activeTab === 'designs' ? (
        <div className={styles.stack}>
          <div className={styles.filterRow}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <select
                value={designCatFilter}
                onChange={(e) => setDesignCatFilter(e.target.value)}
                aria-label="Filter designs by catalogue"
                className={styles.pillSelect}
              >
                <option value="ALL">All Schools ({designs.length})</option>
                {catalogues.map((c) => (
                  <option key={c.catalogue_id} value={String(c.catalogue_id)}>
                    {c.catalogue_name}
                  </option>
                ))}
              </select>

              <div className="search-box" style={{ width: 256 }}>
                <Search className="search-icon" />
                <input
                  type="search"
                  value={designSearch}
                  onChange={(e) => setDesignSearch(e.target.value)}
                  placeholder="Search design code or name..."
                  className="search-input"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowNewDesign((v) => !v);
                setEditingDesign(null);
              }}
              className="btn btn-pink btn-sm"
            >
              <Plus size={14} />
              <span>{showNewDesign ? 'Cancel' : 'New Design'}</span>
            </button>
          </div>

          {showNewDesign ? (
            <form
              onSubmit={handleCreateDesign}
              className="card card-padded form-stack"
            >
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                Create New Design (Auto-Links All Merch Types)
              </h2>
              <div className={styles.threeCol}>
                <div>
                  <label htmlFor="new-des-cat" className="form-label">
                    Catalogue *
                  </label>
                  <select
                    id="new-des-cat"
                    value={newDesCatId}
                    onChange={(e) => {
                      setNewDesCatId(Number(e.target.value));
                      setNewDesSelId('');
                    }}
                    className="form-select"
                  >
                    {catalogues.map((c) => (
                      <option key={c.catalogue_id} value={c.catalogue_id}>
                        {c.catalogue_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="new-des-sel" className="form-label">
                    Selection / Player (Optional)
                  </label>
                  <select
                    id="new-des-sel"
                    value={newDesSelId}
                    onChange={(e) => setNewDesSelId(e.target.value)}
                    className="form-select"
                  >
                    <option value="">None (Generic School Graphic)</option>
                    {selectionsForNewDesign.map((s) => (
                      <option key={s.selection_id} value={s.selection_id}>
                        {s.selection_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="new-des-slot" className="form-label">
                    Design Slot (Optional)
                  </label>
                  <select
                    id="new-des-slot"
                    value={newDesSlotId}
                    onChange={(e) => setNewDesSlotId(e.target.value)}
                    className="form-select"
                  >
                    <option value="">None</option>
                    {initialData.designSlots.map((slot) => (
                      <option key={slot.slot_id} value={slot.slot_id}>
                        {slot.slot_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.twoCol}>
                <div>
                  <label htmlFor="new-des-code" className="form-label">
                    Design Code *
                  </label>
                  <input
                    id="new-des-code"
                    type="text"
                    required
                    value={newDesCode}
                    onChange={(e) => setNewDesCode(e.target.value)}
                    placeholder="ust-31 or ust89-kc7"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="new-des-name" className="form-label">
                    Design Name *
                  </label>
                  <input
                    id="new-des-name"
                    type="text"
                    required
                    value={newDesName}
                    onChange={(e) => setNewDesName(e.target.value)}
                    placeholder="Kirk Cañete - Alternate Mascot"
                    className="form-input"
                  />
                </div>
              </div>

              <CloudinaryImageInput
                id="new-des-img"
                label="Design Image (Optional if shown on Selection Sheet)"
                value={newDesImage}
                onChange={setNewDesImage}
                folder="printedbymicah/designs"
              />

              <div>
                <button
                  type="submit"
                  disabled={busyKey === 'create_des'}
                  className="btn btn-pink btn-sm"
                >
                  {busyKey === 'create_des' ? 'Creating...' : 'Create Design →'}
                </button>
              </div>
            </form>
          ) : null}

          {editingDesign ? (
            <form
              onSubmit={handleSaveEditDesign}
              className="card-cream card-padded form-stack"
            >
              <div className={styles.rowBetween}>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                  Edit Design: {editingDesign.design_code}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingDesign(null)}
                  className={styles.closeIconBtn}
                >
                  <X size={16} />
                </button>
              </div>
              <div className={styles.threeCol}>
                <div>
                  <label htmlFor="edit-des-name" className="form-label">
                    Design Name *
                  </label>
                  <input
                    id="edit-des-name"
                    type="text"
                    required
                    value={editDesName}
                    onChange={(e) => setEditDesName(e.target.value)}
                    className="form-input form-input-white"
                  />
                </div>
                <div>
                  <label htmlFor="edit-des-sel" className="form-label">
                    Selection
                  </label>
                  <select
                    id="edit-des-sel"
                    value={editDesSelId}
                    onChange={(e) => setEditDesSelId(e.target.value)}
                    className="form-select form-select-white"
                  >
                    <option value="">None (Generic School Graphic)</option>
                    {selectionsForEditDesign.map((s) => (
                      <option key={s.selection_id} value={s.selection_id}>
                        {s.selection_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-des-slot" className="form-label">
                    Slot
                  </label>
                  <select
                    id="edit-des-slot"
                    value={editDesSlotId}
                    onChange={(e) => setEditDesSlotId(e.target.value)}
                    className="form-select form-select-white"
                  >
                    <option value="">None</option>
                    {initialData.designSlots.map((slot) => (
                      <option key={slot.slot_id} value={slot.slot_id}>
                        {slot.slot_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <CloudinaryImageInput
                id="edit-des-img"
                label="Design Image (Optional)"
                value={editDesImage}
                onChange={setEditDesImage}
                folder="printedbymicah/designs"
              />
              <div>
                <button
                  type="submit"
                  disabled={busyKey === `des_${editingDesign.design_id}`}
                  className="btn btn-pink btn-sm"
                >
                  Save Design Changes
                </button>
              </div>
            </form>
          ) : null}

          <div className="table-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Design Name</th>
                    <th>Selection</th>
                    <th>School</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDesigns.slice(0, designLimit).map((des) => {
                    const cat = catalogues.find(
                      (c) => c.catalogue_id === des.catalogue_id
                    );
                    const sel = des.selection_id
                      ? selections.find(
                          (s) => s.selection_id === des.selection_id
                        )
                      : null;
                    return (
                      <tr key={des.design_id}>
                        <td className="code-text" style={{ fontSize: 12 }}>
                          {des.design_code}
                        </td>
                        <td>{des.design_name}</td>
                        <td style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                          {sel ? sel.selection_name : 'Generic'}
                        </td>
                        <td style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-text)' }}>
                          {cat ? getSchoolShortTag(cat.catalogue_code) : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <button
                              type="button"
                              onClick={() => startEditDesign(des)}
                              className="btn btn-white btn-sm"
                              style={{ backgroundColor: 'var(--cream)' }}
                            >
                              <Pencil size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `des_${des.design_id}`}
                              onClick={() =>
                                handleToggleDesign(
                                  des.design_id,
                                  !des.is_active
                                )
                              }
                              className={joinClasses(
                                'btn btn-sm',
                                des.is_active ? 'btn-blue' : 'btn-white'
                              )}
                            >
                              {des.is_active ? 'Active ✓' : 'Hidden'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {filteredDesigns.length > designLimit ? (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setDesignLimit((n) => n + 60)}
                className="btn btn-blue btn-sm"
              >
                Show More ({filteredDesigns.length - designLimit} remaining)
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 5: MERCH & PRICING */}
      {activeTab === 'merch' ? (
        <div className={styles.twoCol}>
          {merchTypes.map((m) => {
            const draft = merchDrafts[m.merch_type_id];
            if (!draft) return null;
            return (
              <div key={m.merch_type_id} className="card card-padded form-stack">
                <div className={styles.rowBetween}>
                  <span className="badge badge-blue" style={{ fontSize: 10 }}>
                    {m.category} • {m.merch_code}
                  </span>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={draft.is_active}
                      onChange={(e) =>
                        setMerchDrafts((prev) => ({
                          ...prev,
                          [m.merch_type_id]: {
                            ...draft,
                            is_active: e.target.checked,
                          },
                        }))
                      }
                      style={{ width: 16, height: 16, accentColor: 'var(--pink)' }}
                    />
                    <span>Active</span>
                  </label>
                </div>

                <div className={styles.threeCol}>
                  <div>
                    <label className="form-label" style={{ fontSize: 11 }}>
                      Merch Name
                    </label>
                    <input
                      type="text"
                      value={draft.merch_name}
                      onChange={(e) =>
                        setMerchDrafts((prev) => ({
                          ...prev,
                          [m.merch_type_id]: {
                            ...draft,
                            merch_name: e.target.value,
                          },
                        }))
                      }
                      className="form-input"
                      style={{ height: 36, padding: '0 10px' }}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 11 }}>
                      Base Price (₱)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={draft.base_price}
                      onChange={(e) =>
                        setMerchDrafts((prev) => ({
                          ...prev,
                          [m.merch_type_id]: {
                            ...draft,
                            base_price: e.target.value,
                          },
                        }))
                      }
                      className="form-input"
                      style={{ height: 36, padding: '0 10px' }}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 11 }}>
                      Back Print Fee (₱)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={!m.allows_back_design}
                      value={draft.back_design_fee}
                      onChange={(e) =>
                        setMerchDrafts((prev) => ({
                          ...prev,
                          [m.merch_type_id]: {
                            ...draft,
                            back_design_fee: e.target.value,
                          },
                        }))
                      }
                      className="form-input"
                      style={{
                        height: 36,
                        padding: '0 10px',
                        opacity: m.allows_back_design ? 1 : 0.4,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    disabled={busyKey === `merch_${m.merch_type_id}`}
                    onClick={() => handleSaveMerchType(m)}
                    className="btn btn-pink btn-sm"
                  >
                    {busyKey === `merch_${m.merch_type_id}`
                      ? 'Saving...'
                      : 'Save Merch Pricing'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
