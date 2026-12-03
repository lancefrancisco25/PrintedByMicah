'use client';

import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, X } from 'lucide-react';
import { CloudinaryImageInput } from '@/components/CloudinaryImageInput';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import type {
  AdminInventoryData,
  AdminMaterialWithMerch,
} from '@/lib/admin-queries';
import { formatPeso, getSchoolShortTag } from '@/lib/queries';
import type { Database } from '@/types/database';
import { cn } from 'cn';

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

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const catalogueMap = useMemo(
    () => new Map(catalogues.map((c) => [c.catalogue_id, c])),
    [catalogues]
  );
  const selectionMap = useMemo(
    () => new Map(selections.map((s) => [s.selection_id, s])),
    [selections]
  );

  const merchOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(materials.map((m) => m.merch_name)))],
    [materials]
  );
  const sizeOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(materials.map((m) => m.size)))],
    [materials]
  );
  const colorOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(materials.map((m) => m.color)))],
    [materials]
  );

  const filteredMaterials = useMemo(() => {
    const q = matSearch.trim().toLowerCase();
    return materials.filter((m) => {
      if (merchFilter !== 'ALL' && m.merch_name !== merchFilter) return false;
      if (sizeFilter !== 'ALL' && m.size !== sizeFilter) return false;
      if (colorFilter !== 'ALL' && m.color !== colorFilter) return false;
      if (lowStockOnly && m.stock > 10) return false;
      if (!q) return true;
      return (
        m.material_name.toLowerCase().includes(q) ||
        m.merch_name.toLowerCase().includes(q) ||
        m.size.toLowerCase().includes(q) ||
        m.color.toLowerCase().includes(q)
      );
    });
  }, [materials, merchFilter, sizeFilter, colorFilter, lowStockOnly, matSearch]);

  const filteredSelections = useMemo(() => {
    const q = selSearch.trim().toLowerCase();
    return selections.filter((s) => {
      if (selCatFilter !== 'ALL' && String(s.catalogue_id) !== selCatFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.selection_name.toLowerCase().includes(q) ||
        s.selection_code.toLowerCase().includes(q) ||
        (s.selection_description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [selections, selCatFilter, selSearch]);

  const filteredDesigns = useMemo(() => {
    const q = designSearch.trim().toLowerCase();
    return designs.filter((d) => {
      if (
        designCatFilter !== 'ALL' &&
        String(d.catalogue_id) !== designCatFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.design_code.toLowerCase().includes(q) ||
        d.design_name.toLowerCase().includes(q)
      );
    });
  }, [designs, designCatFilter, designSearch]);

  const selectionsForNewDesign = useMemo(
    () => selections.filter((s) => s.catalogue_id === newDesCatId),
    [selections, newDesCatId]
  );

  const selectionsForEditDesign = useMemo(() => {
    if (!editingDesign) return [];
    return selections.filter(
      (s) => s.catalogue_id === editingDesign.catalogue_id
    );
  }, [selections, editingDesign]);

  function clearAlerts() {
    setErrorMsg(null);
    setFeedback(null);
  }

  // ---- Material Stock Handler ----
  async function handleSaveMaterialStock(mat: AdminMaterialWithMerch) {
    clearAlerts();
    const parsedStock = Number(stockDrafts[mat.material_id] ?? mat.stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setErrorMsg('Stock must be a whole number >= 0.');
      return;
    }

    setBusyKey(`mat_${mat.material_id}`);
    try {
      const res = await fetch('/api/admin/materials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          material_id: mat.material_id,
          stock: parsedStock,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? 'Failed to update stock.');
        return;
      }

      setMaterials((prev) =>
        prev.map((m) =>
          m.material_id === mat.material_id ? { ...m, stock: parsedStock } : m
        )
      );
      setFeedback(`Updated "${mat.material_name}" stock to ${parsedStock}.`);
    } catch {
      setErrorMsg('Network error updating stock.');
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Catalogue Handlers ----
  async function handleCreateCatalogue(e: React.FormEvent) {
    e.preventDefault();
    clearAlerts();
    setBusyKey('create_cat');
    try {
      const res = await fetch('/api/admin/catalogues', {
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
        setErrorMsg(json.error ?? 'Failed to create catalogue.');
        return;
      }
      setCatalogues((prev) => [...prev, json.catalogue!]);
      setNewCatCode('');
      setNewCatName('');
      setNewCatDesc('');
      setNewCatBanner('');
      setShowNewCat(false);
      setFeedback(`Created catalogue "${json.catalogue.catalogue_name}".`);
    } catch {
      setErrorMsg('Network error creating catalogue.');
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

  async function handleSaveEditCat(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCat) return;
    clearAlerts();
    setBusyKey(`cat_${editingCat.catalogue_id}`);
    try {
      const res = await fetch('/api/admin/catalogues', {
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
        setErrorMsg(json.error ?? 'Failed to save catalogue.');
        return;
      }
      setCatalogues((prev) =>
        prev.map((c) =>
          c.catalogue_id === json.catalogue!.catalogue_id ? json.catalogue! : c
        )
      );
      setEditingCat(null);
      setFeedback(`Updated catalogue "${json.catalogue.catalogue_name}".`);
    } catch {
      setErrorMsg('Network error saving catalogue.');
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
      const res = await fetch('/api/admin/catalogues', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogue_id: catalogueId,
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? 'Failed to update catalogue.');
        return;
      }
      setCatalogues((prev) =>
        prev.map((c) =>
          c.catalogue_id === catalogueId ? { ...c, is_active: nextActive } : c
        )
      );
      setFeedback(
        `Catalogue ${nextActive ? 'activated' : 'hidden'} cleanly.`
      );
    } catch {
      setErrorMsg('Network error toggling catalogue.');
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Selection Handlers ----
  async function handleCreateSelection(e: React.FormEvent) {
    e.preventDefault();
    clearAlerts();
    setBusyKey('create_sel');
    try {
      const res = await fetch('/api/admin/selections', {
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
        setErrorMsg(json.error ?? 'Failed to create selection.');
        return;
      }
      setSelections((prev) => [...prev, json.selection!]);
      setNewSelCode('');
      setNewSelName('');
      setNewSelDesc('');
      setNewSelImage('');
      setShowNewSel(false);
      setFeedback(`Created selection "${json.selection.selection_name}".`);
    } catch {
      setErrorMsg('Network error creating selection.');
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

  async function handleSaveEditSel(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSel) return;
    clearAlerts();
    setBusyKey(`sel_${editingSel.selection_id}`);
    try {
      const res = await fetch('/api/admin/selections', {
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
        setErrorMsg(json.error ?? 'Failed to update selection.');
        return;
      }
      setSelections((prev) =>
        prev.map((s) =>
          s.selection_id === json.selection!.selection_id ? json.selection! : s
        )
      );
      setEditingSel(null);
      setFeedback(`Updated selection "${json.selection.selection_name}".`);
    } catch {
      setErrorMsg('Network error saving selection.');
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
      const res = await fetch('/api/admin/selections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selection_id: selectionId,
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? 'Failed to toggle selection.');
        return;
      }
      setSelections((prev) =>
        prev.map((s) =>
          s.selection_id === selectionId ? { ...s, is_active: nextActive } : s
        )
      );
      setFeedback(
        `Selection ${nextActive ? 'activated' : 'hidden'} cleanly.`
      );
    } catch {
      setErrorMsg('Network error toggling selection.');
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Design Handlers ----
  async function handleCreateDesign(e: React.FormEvent) {
    e.preventDefault();
    clearAlerts();
    setBusyKey('create_des');
    try {
      const res = await fetch('/api/admin/designs', {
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
        setErrorMsg(json.error ?? 'Failed to create design.');
        return;
      }
      setDesigns((prev) => [json.design!, ...prev]);
      setNewDesCode('');
      setNewDesName('');
      setNewDesImage('');
      setShowNewDesign(false);
      setFeedback(
        `Created design "${json.design.design_code}" and enabled all active merch types.`
      );
    } catch {
      setErrorMsg('Network error creating design.');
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

  async function handleSaveEditDesign(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDesign) return;
    clearAlerts();
    setBusyKey(`des_${editingDesign.design_id}`);
    try {
      const res = await fetch('/api/admin/designs', {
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
        setErrorMsg(json.error ?? 'Failed to update design.');
        return;
      }
      setDesigns((prev) =>
        prev.map((d) =>
          d.design_id === json.design!.design_id ? json.design! : d
        )
      );
      setEditingDesign(null);
      setFeedback(`Updated design "${json.design.design_code}".`);
    } catch {
      setErrorMsg('Network error updating design.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleDesign(designId: number, nextActive: boolean) {
    clearAlerts();
    setBusyKey(`des_${designId}`);
    try {
      const res = await fetch('/api/admin/designs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          design_id: designId,
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? 'Failed to update design.');
        return;
      }
      setDesigns((prev) =>
        prev.map((d) =>
          d.design_id === designId ? { ...d, is_active: nextActive } : d
        )
      );
      setFeedback(`Design ${nextActive ? 'activated' : 'hidden'} cleanly.`);
    } catch {
      setErrorMsg('Network error toggling design.');
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Merch Type Handler ----
  async function handleSaveMerchType(merch: MerchTypeRow) {
    clearAlerts();
    const draft = merchDrafts[merch.merch_type_id];
    if (!draft) return;

    const basePrice = Number(draft.base_price);
    const backFee = Number(draft.back_design_fee);
    if (Number.isNaN(basePrice) || basePrice < 0) {
      setErrorMsg('Base price must be >= 0.');
      return;
    }
    if (Number.isNaN(backFee) || backFee < 0) {
      setErrorMsg('Back design fee must be >= 0.');
      return;
    }

    setBusyKey(`merch_${merch.merch_type_id}`);
    try {
      const res = await fetch('/api/admin/merch-types', {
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
        setErrorMsg(json.error ?? 'Failed to update merch type.');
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
    } catch {
      setErrorMsg('Network error updating merch type.');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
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
            className={cn(
              'rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black sm:text-sm',
              activeTab === tabKey
                ? 'bg-[#FA98A5]'
                : 'bg-white hover:bg-[#FFF9F3]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/55 px-4 py-3 text-sm font-semibold text-black"
        >
          {errorMsg}
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-black bg-[#ADD0E4]/65 px-4 py-3 text-sm font-semibold text-black"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {/* TAB 1: RAW BLANK MATERIALS (75 ROWS) */}
      {activeTab === 'materials' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-black bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#3F3F46]" />
              <input
                type="search"
                value={matSearch}
                onChange={(e) => setMatSearch(e.target.value)}
                placeholder="Search blank name, style, size, color..."
                className="h-10 w-full rounded-full border border-black bg-[#FFF9F3] pr-8 pl-9 text-sm text-black focus:bg-white focus:outline-2 focus:outline-black"
              />
              {matSearch ? (
                <button
                  type="button"
                  onClick={() => setMatSearch('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <select
              value={merchFilter}
              onChange={(e) => setMerchFilter(e.target.value)}
              aria-label="Filter by shirt or merch style"
              className="h-10 rounded-full border border-black bg-[#FFF9F3] px-3 text-xs font-bold text-black"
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
              className="h-10 rounded-full border border-black bg-[#FFF9F3] px-3 text-xs font-bold text-black"
            >
              {sizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'ALL' ? 'All Sizes' : `Size ${opt}`}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
                aria-label="Filter by color"
                className="h-10 flex-1 rounded-full border border-black bg-[#FFF9F3] px-3 text-xs font-bold text-black"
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
                className={cn(
                  'h-10 shrink-0 rounded-full border border-black px-3 font-heading text-xs font-bold text-black',
                  lowStockOnly ? 'bg-[#FA98A5]' : 'bg-[#FFF9F3]'
                )}
              >
                ≤10
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-black bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black bg-[#FFF9F3] font-heading text-xs font-bold tracking-wider text-black uppercase">
                  <tr>
                    <th className="px-4 py-3">Blank Material</th>
                    <th className="px-4 py-3">Style</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Color</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/15">
                  {filteredMaterials.map((mat) => {
                    const draft =
                      stockDrafts[mat.material_id] ?? String(mat.stock);
                    const dirty = Number(draft) !== mat.stock;
                    return (
                      <tr key={mat.material_id} className="hover:bg-[#FFF9F3]">
                        <td className="px-4 py-3 font-medium text-black">
                          {mat.material_name}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#3F3F46]">
                          {mat.merch_name}
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-black">
                          {mat.size}
                        </td>
                        <td className="px-4 py-3 text-xs text-black">
                          {mat.color}
                        </td>
                        <td className="px-4 py-3">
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
                            className={cn(
                              'h-9 w-24 rounded-xl border border-black px-2.5 text-sm font-bold text-black',
                              mat.stock <= 10 ? 'bg-[#FA98A5]/45' : 'bg-[#FFF9F3]'
                            )}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={
                              !dirty || busyKey === `mat_${mat.material_id}`
                            }
                            onClick={() => handleSaveMaterialStock(mat)}
                            className="rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#FA98A5] disabled:opacity-40"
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

      {/* TAB 2: CATALOGUES (CREATE & EDIT) */}
      {activeTab === 'catalogues' ? (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewCat((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showNewCat ? 'Cancel' : 'New Catalogue'}</span>
            </button>
          </div>

          {showNewCat ? (
            <form
              onSubmit={handleCreateCatalogue}
              className="space-y-4 rounded-2xl border border-black bg-white p-5"
            >
              <h2 className="font-heading text-lg font-bold text-black">
                Create New Catalogue
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-cat-code"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Catalogue Code *
                  </label>
                  <input
                    id="new-cat-code"
                    type="text"
                    required
                    value={newCatCode}
                    onChange={(e) => setNewCatCode(e.target.value)}
                    placeholder="uaap-s89-feu-mbb"
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-cat-name"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Catalogue Name *
                  </label>
                  <input
                    id="new-cat-name"
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="UAAP S89 FEU Men's Basketball"
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="new-cat-desc"
                  className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                >
                  Description
                </label>
                <textarea
                  id="new-cat-desc"
                  rows={2}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="w-full rounded-xl border border-black bg-[#FFF9F3] p-3 text-sm text-black"
                />
              </div>
              <CloudinaryImageInput
                id="new-cat-banner"
                label="Banner Image (Recommended: 1600×900 • 16:9, Optional)"
                value={newCatBanner}
                onChange={setNewCatBanner}
                folder="printedbymicah/catalogues"
              />
              <button
                type="submit"
                disabled={busyKey === 'create_cat'}
                className="rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black"
              >
                {busyKey === 'create_cat'
                  ? 'Creating...'
                  : 'Create Catalogue →'}
              </button>
            </form>
          ) : null}

          {editingCat ? (
            <form
              onSubmit={handleSaveEditCat}
              className="space-y-4 rounded-2xl border border-black bg-[#FFF9F3] p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-black">
                  Edit Catalogue: {editingCat.catalogue_code}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="rounded-full border border-black bg-white p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <label
                  htmlFor="edit-cat-name"
                  className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                >
                  Catalogue Name *
                </label>
                <input
                  id="edit-cat-name"
                  type="text"
                  required
                  value={editCatName}
                  onChange={(e) => setEditCatName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-cat-desc"
                  className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                >
                  Description
                </label>
                <textarea
                  id="edit-cat-desc"
                  rows={2}
                  value={editCatDesc}
                  onChange={(e) => setEditCatDesc(e.target.value)}
                  className="w-full rounded-xl border border-black bg-white p-3 text-sm text-black"
                />
              </div>
              <CloudinaryImageInput
                id="edit-cat-banner"
                label="Banner Image (Recommended: 1600×900 • 16:9)"
                value={editCatBanner}
                onChange={setEditCatBanner}
                folder="printedbymicah/catalogues"
              />
              <button
                type="submit"
                disabled={busyKey === `cat_${editingCat.catalogue_id}`}
                className="rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black"
              >
                Save Changes
              </button>
            </form>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {catalogues.map((cat) => (
              <div
                key={cat.catalogue_id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-black bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                      {getSchoolShortTag(cat.catalogue_code)}
                    </span>
                    <button
                      type="button"
                      disabled={busyKey === `cat_${cat.catalogue_id}`}
                      onClick={() =>
                        handleToggleCatalogue(cat.catalogue_id, !cat.is_active)
                      }
                      className={cn(
                        'rounded-full border border-black px-3 py-0.5 font-heading text-[11px] font-bold text-black',
                        cat.is_active ? 'bg-[#ADD0E4]' : 'bg-[#FFF9F3]'
                      )}
                    >
                      {cat.is_active ? 'Active ✓' : 'Hidden'}
                    </button>
                  </div>
                  <h3 className="mt-3 font-heading text-lg font-bold text-black">
                    {cat.catalogue_name}
                  </h3>
                  <p className="mt-1 text-xs text-[#3F3F46]">
                    {cat.catalogue_description || 'No description'}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-black/15 pt-3">
                  <span className="font-mono text-xs text-[#3F3F46]">
                    {cat.catalogue_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditCat(cat)}
                    className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FFF9F3] px-3 py-1 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: SELECTIONS (CREATE & EDIT WITH CLOUDINARY) */}
      {activeTab === 'selections' ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selCatFilter}
                onChange={(e) => setSelCatFilter(e.target.value)}
                aria-label="Filter selections by catalogue"
                className="h-10 rounded-full border border-black bg-[#FFF9F3] px-4 text-xs font-bold text-black"
              >
                <option value="ALL">All Schools ({selections.length})</option>
                {catalogues.map((c) => (
                  <option key={c.catalogue_id} value={String(c.catalogue_id)}>
                    {c.catalogue_name}
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#3F3F46]" />
                <input
                  type="search"
                  value={selSearch}
                  onChange={(e) => setSelSearch(e.target.value)}
                  placeholder="Search player or code..."
                  className="h-10 w-full rounded-full border border-black bg-[#FFF9F3] pr-8 pl-9 text-sm text-black"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowNewSel((v) => !v);
                setEditingSel(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showNewSel ? 'Cancel' : 'New Selection'}</span>
            </button>
          </div>

          {showNewSel ? (
            <form
              onSubmit={handleCreateSelection}
              className="space-y-4 rounded-2xl border border-black bg-white p-5"
            >
              <h2 className="font-heading text-lg font-bold text-black">
                Create New Player / Selection Sheet
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="new-sel-cat"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Catalogue *
                  </label>
                  <select
                    id="new-sel-cat"
                    value={newSelCatId}
                    onChange={(e) => setNewSelCatId(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  >
                    {catalogues.map((c) => (
                      <option key={c.catalogue_id} value={c.catalogue_id}>
                        {c.catalogue_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="new-sel-code"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Selection Code *
                  </label>
                  <input
                    id="new-sel-code"
                    type="text"
                    required
                    value={newSelCode}
                    onChange={(e) => setNewSelCode(e.target.value)}
                    placeholder="ust89-newplayer"
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-sel-name"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Selection Name *
                  </label>
                  <input
                    id="new-sel-name"
                    type="text"
                    required
                    value={newSelName}
                    onChange={(e) => setNewSelName(e.target.value)}
                    placeholder="Player Name"
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="new-sel-desc"
                  className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                >
                  Description (e.g. #14 - UST Men&apos;s Basketball)
                </label>
                <input
                  id="new-sel-desc"
                  type="text"
                  value={newSelDesc}
                  onChange={(e) => setNewSelDesc(e.target.value)}
                  className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                />
              </div>
              <CloudinaryImageInput
                id="new-sel-img"
                label="Selection Reference Sheet Image"
                value={newSelImage}
                onChange={setNewSelImage}
                folder="printedbymicah/selections"
              />
              <button
                type="submit"
                disabled={busyKey === 'create_sel'}
                className="rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black"
              >
                {busyKey === 'create_sel'
                  ? 'Creating...'
                  : 'Create Selection →'}
              </button>
            </form>
          ) : null}

          {editingSel ? (
            <form
              onSubmit={handleSaveEditSel}
              className="space-y-4 rounded-2xl border border-black bg-[#FFF9F3] p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-black">
                  Edit Selection: {editingSel.selection_code}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingSel(null)}
                  className="rounded-full border border-black bg-white p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-sel-cat"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Catalogue
                  </label>
                  <select
                    id="edit-sel-cat"
                    value={editSelCatId}
                    onChange={(e) => setEditSelCatId(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
                  >
                    {catalogues.map((c) => (
                      <option key={c.catalogue_id} value={c.catalogue_id}>
                        {c.catalogue_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="edit-sel-name"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Selection Name *
                  </label>
                  <input
                    id="edit-sel-name"
                    type="text"
                    required
                    value={editSelName}
                    onChange={(e) => setEditSelName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="edit-sel-desc"
                  className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                >
                  Description
                </label>
                <input
                  id="edit-sel-desc"
                  type="text"
                  value={editSelDesc}
                  onChange={(e) => setEditSelDesc(e.target.value)}
                  className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
                />
              </div>
              <CloudinaryImageInput
                id="edit-sel-img"
                label="Selection Reference Sheet Image"
                value={editSelImage}
                onChange={setEditSelImage}
                folder="printedbymicah/selections"
              />
              <button
                type="submit"
                disabled={busyKey === `sel_${editingSel.selection_id}`}
                className="rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black"
              >
                Save Selection Changes
              </button>
            </form>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSelections.map((sel) => {
              const cat = catalogueMap.get(sel.catalogue_id);
              return (
                <div
                  key={sel.selection_id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-black bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <SafeBrandImage
                      src={sel.display_image}
                      alt={sel.selection_name}
                      label={sel.selection_name}
                      className="h-16 w-16 shrink-0 rounded-xl border border-black"
                      imgClassName="p-1"
                      sizes="64px"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-2 py-0.5 font-heading text-[10px] font-bold text-black uppercase">
                        {cat ? getSchoolShortTag(cat.catalogue_code) : 'UAAP'}
                      </span>
                      <h3 className="mt-1 truncate font-heading text-base font-bold text-black">
                        {sel.selection_name}
                      </h3>
                      <p className="truncate text-xs text-[#3F3F46]">
                        {sel.selection_description || sel.selection_code}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-black/15 pt-3">
                    <button
                      type="button"
                      disabled={busyKey === `sel_${sel.selection_id}`}
                      onClick={() =>
                        handleToggleSelection(sel.selection_id, !sel.is_active)
                      }
                      className={cn(
                        'rounded-full border border-black px-3 py-1 font-heading text-xs font-bold text-black',
                        sel.is_active ? 'bg-[#ADD0E4]' : 'bg-[#FFF9F3]'
                      )}
                    >
                      {sel.is_active ? 'Active ✓' : 'Hidden'}
                    </button>

                    <button
                      type="button"
                      onClick={() => startEditSel(sel)}
                      className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FFF9F3] px-3 py-1 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 4: DESIGNS (CREATE, EDIT & TOGGLE) */}
      {activeTab === 'designs' ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={designCatFilter}
                onChange={(e) => setDesignCatFilter(e.target.value)}
                aria-label="Filter designs by catalogue"
                className="h-10 rounded-full border border-black bg-[#FFF9F3] px-4 text-xs font-bold text-black"
              >
                <option value="ALL">All Schools ({designs.length})</option>
                {catalogues.map((c) => (
                  <option key={c.catalogue_id} value={String(c.catalogue_id)}>
                    {c.catalogue_name}
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#3F3F46]" />
                <input
                  type="search"
                  value={designSearch}
                  onChange={(e) => setDesignSearch(e.target.value)}
                  placeholder="Search design code or name..."
                  className="h-10 w-full rounded-full border border-black bg-[#FFF9F3] pr-8 pl-9 text-sm text-black focus:bg-white focus:outline-2 focus:outline-black"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowNewDesign((v) => !v);
                setEditingDesign(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showNewDesign ? 'Cancel' : 'New Design'}</span>
            </button>
          </div>

          {showNewDesign ? (
            <form
              onSubmit={handleCreateDesign}
              className="space-y-4 rounded-2xl border border-black bg-white p-5"
            >
              <h2 className="font-heading text-lg font-bold text-black">
                Create New Design (Auto-Links All Merch Types)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="new-des-cat"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Catalogue *
                  </label>
                  <select
                    id="new-des-cat"
                    value={newDesCatId}
                    onChange={(e) => {
                      setNewDesCatId(Number(e.target.value));
                      setNewDesSelId('');
                    }}
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  >
                    {catalogues.map((c) => (
                      <option key={c.catalogue_id} value={c.catalogue_id}>
                        {c.catalogue_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-des-sel"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Selection / Player (Optional)
                  </label>
                  <select
                    id="new-des-sel"
                    value={newDesSelId}
                    onChange={(e) => setNewDesSelId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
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
                  <label
                    htmlFor="new-des-slot"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Design Slot (Optional)
                  </label>
                  <select
                    id="new-des-slot"
                    value={newDesSlotId}
                    onChange={(e) => setNewDesSlotId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-des-code"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Design Code *
                  </label>
                  <input
                    id="new-des-code"
                    type="text"
                    required
                    value={newDesCode}
                    onChange={(e) => setNewDesCode(e.target.value)}
                    placeholder="ust-31 or ust89-kc7"
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-des-name"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Design Name *
                  </label>
                  <input
                    id="new-des-name"
                    type="text"
                    required
                    value={newDesName}
                    onChange={(e) => setNewDesName(e.target.value)}
                    placeholder="Kirk Cañete - Alternate Mascot"
                    className="h-10 w-full rounded-xl border border-black bg-[#FFF9F3] px-3 text-sm text-black"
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

              <button
                type="submit"
                disabled={busyKey === 'create_des'}
                className="rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black"
              >
                {busyKey === 'create_des' ? 'Creating...' : 'Create Design →'}
              </button>
            </form>
          ) : null}

          {editingDesign ? (
            <form
              onSubmit={handleSaveEditDesign}
              className="space-y-4 rounded-2xl border border-black bg-[#FFF9F3] p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-black">
                  Edit Design: {editingDesign.design_code}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingDesign(null)}
                  className="rounded-full border border-black bg-white p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="edit-des-name"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Design Name *
                  </label>
                  <input
                    id="edit-des-name"
                    type="text"
                    required
                    value={editDesName}
                    onChange={(e) => setEditDesName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-des-sel"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Selection
                  </label>
                  <select
                    id="edit-des-sel"
                    value={editDesSelId}
                    onChange={(e) => setEditDesSelId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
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
                  <label
                    htmlFor="edit-des-slot"
                    className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                  >
                    Slot
                  </label>
                  <select
                    id="edit-des-slot"
                    value={editDesSlotId}
                    onChange={(e) => setEditDesSlotId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black"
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
              <button
                type="submit"
                disabled={busyKey === `des_${editingDesign.design_id}`}
                className="rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black"
              >
                Save Design Changes
              </button>
            </form>
          ) : null}

          <div className="overflow-hidden rounded-2xl border border-black bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black bg-[#FFF9F3] font-heading text-xs font-bold tracking-wider text-black uppercase">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Design Name</th>
                    <th className="px-4 py-3">Selection</th>
                    <th className="px-4 py-3">School</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/15">
                  {filteredDesigns.slice(0, designLimit).map((des) => {
                    const cat = catalogueMap.get(des.catalogue_id);
                    const sel = des.selection_id
                      ? selectionMap.get(des.selection_id)
                      : null;
                    return (
                      <tr key={des.design_id} className="hover:bg-[#FFF9F3]">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-black">
                          {des.design_code}
                        </td>
                        <td className="px-4 py-3 text-black">
                          {des.design_name}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#3F3F46]">
                          {sel ? sel.selection_name : 'Generic'}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#3F3F46]">
                          {cat ? getSchoolShortTag(cat.catalogue_code) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditDesign(des)}
                              className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FFF9F3] px-3 py-1 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]"
                            >
                              <Pencil className="h-3 w-3" />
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
                              className={cn(
                                'rounded-full border border-black px-3.5 py-1 font-heading text-xs font-bold text-black disabled:opacity-50',
                                des.is_active ? 'bg-[#ADD0E4]' : 'bg-[#FFF9F3]'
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
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setDesignLimit((n) => n + 60)}
                className="rounded-full border border-black bg-[#ADD0E4] px-5 py-2 font-heading text-xs font-bold text-black"
              >
                Show More ({filteredDesigns.length - designLimit} remaining)
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 5: MERCH & PRICING EDITOR */}
      {activeTab === 'merch' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {merchTypes.map((m) => {
            const draft = merchDrafts[m.merch_type_id];
            if (!draft) return null;
            return (
              <div
                key={m.merch_type_id}
                className="space-y-4 rounded-2xl border border-black bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 font-heading text-[10px] font-bold text-black uppercase">
                      {m.category} • {m.merch_code}
                    </span>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black">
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
                      className="h-4 w-4 accent-[#FA98A5]"
                    />
                    <span>Active</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-1">
                    <label className="mb-1 block font-heading text-[11px] font-bold text-black uppercase">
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
                      className="h-9 w-full rounded-xl border border-black bg-[#FFF9F3] px-2.5 text-sm text-black"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-[11px] font-bold text-black uppercase">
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
                      className="h-9 w-full rounded-xl border border-black bg-[#FFF9F3] px-2.5 text-sm text-black"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-[11px] font-bold text-black uppercase">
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
                      className="h-9 w-full rounded-xl border border-black bg-[#FFF9F3] px-2.5 text-sm text-black disabled:opacity-40"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyKey === `merch_${m.merch_type_id}`}
                  onClick={() => handleSaveMerchType(m)}
                  className="rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black disabled:opacity-50"
                >
                  {busyKey === `merch_${m.merch_type_id}`
                    ? 'Saving...'
                    : 'Save Merch Pricing'}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
