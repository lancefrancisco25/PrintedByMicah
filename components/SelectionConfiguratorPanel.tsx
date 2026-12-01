'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Minus, Plus, X, ZoomIn } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  formatPeso,
  type CatalogueRow,
  type DesignRow,
  type MaterialRow,
  type MerchTypeRow,
  type VariationRow,
} from '@/lib/queries';
import { cn } from 'cn';

export interface SelectionGroup {
  id: string;
  selectionCode: string;
  selectionName: string;
  selectionDescription: string | null;
  displayImage: string | null;
  catalogue: CatalogueRow;
  designs: DesignRow[];
  isGeneric: boolean;
}

interface SelectionConfiguratorPanelProps {
  selection: SelectionGroup;
  merchTypes: MerchTypeRow[];
  materials: MaterialRow[];
  variations: VariationRow[];
  initialDesignCode?: string | null;
  onClose: () => void;
}

export function formatShortDesignCode(designCode: string): string {
  return designCode.replace(/^[a-z]+89-/i, '').toUpperCase();
}

export function SelectionConfiguratorPanel({
  selection,
  merchTypes,
  materials,
  variations,
  initialDesignCode,
  onClose,
}: SelectionConfiguratorPanelProps) {
  const defaultDesign = useMemo(() => {
    if (initialDesignCode) {
      const match = selection.designs.find(
        (d) => d.design_code.toLowerCase() === initialDesignCode.toLowerCase()
      );
      if (match) return match;
    }
    return selection.designs[0] ?? null;
  }, [selection.designs, initialDesignCode]);

  const [selectedDesignId, setSelectedDesignId] = useState<number | null>(
    defaultDesign?.design_id ?? null
  );
  const [selectedMerchTypeId, setSelectedMerchTypeId] = useState<number | null>(
    merchTypes[0]?.merch_type_id ?? null
  );
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [backDesignId, setBackDesignId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [addingToCart, setAddingToCart] = useState<boolean>(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(false);
  const [addedPopup, setAddedPopup] = useState<{
    designCode: string;
    designName: string;
    merchName: string;
    variantLabel: string;
    backCode: string | null;
    quantity: number;
    subtotal: number;
  } | null>(null);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  const selectedDesign = useMemo(
    () =>
      selection.designs.find((d) => d.design_id === selectedDesignId) ??
      selection.designs[0] ??
      null,
    [selection.designs, selectedDesignId]
  );

  // Available merch types respecting active variations for the selected design
  const availableMerchOptions = useMemo(() => {
    if (!selectedDesign) return [];
    const designVars = variations.filter(
      (v) => v.design_id === selectedDesign.design_id && v.is_active
    );
    const varMap = new Map(designVars.map((v) => [v.merch_type_id, v]));

    return merchTypes
      .filter((m) =>
        designVars.length > 0 ? varMap.has(m.merch_type_id) : m.is_active
      )
      .map((m) => {
        const variation = varMap.get(m.merch_type_id);
        const effectiveBasePrice =
          variation?.price_override !== null &&
          variation?.price_override !== undefined
            ? Number(variation.price_override)
            : Number(m.base_price);
        return {
          merch: m,
          effectiveBasePrice,
        };
      });
  }, [selectedDesign, variations, merchTypes]);

  const activeMerchOption = useMemo(() => {
    return (
      availableMerchOptions.find(
        (opt) => opt.merch.merch_type_id === selectedMerchTypeId
      ) ??
      availableMerchOptions[0] ??
      null
    );
  }, [availableMerchOptions, selectedMerchTypeId]);

  const activeMerch = activeMerchOption?.merch ?? null;

  // Materials belonging to the selected merch type
  const merchMaterials = useMemo(() => {
    if (!activeMerch) return [];
    return materials.filter(
      (mat) => mat.merch_type_id === activeMerch.merch_type_id && mat.is_active
    );
  }, [materials, activeMerch]);

  const availableSizes = useMemo(() => {
    const seen = new Set<string>();
    const sizes: string[] = [];
    for (const mat of merchMaterials) {
      if (!seen.has(mat.size)) {
        seen.add(mat.size);
        sizes.push(mat.size);
      }
    }
    return sizes;
  }, [merchMaterials]);

  const effectiveSize = useMemo(() => {
    if (!activeMerch?.requires_size_color) return 'STD';
    if (availableSizes.includes(selectedSize)) return selectedSize;
    const inStockMat = merchMaterials.find((m) => m.stock > 0);
    return inStockMat?.size ?? availableSizes[0] ?? 'STD';
  }, [activeMerch, availableSizes, selectedSize, merchMaterials]);

  const availableColorsForSize = useMemo(() => {
    return merchMaterials.filter((m) => m.size === effectiveSize);
  }, [merchMaterials, effectiveSize]);

  const selectedMaterial = useMemo(() => {
    if (!activeMerch) return null;
    if (!activeMerch.requires_size_color) {
      return merchMaterials[0] ?? null;
    }
    const exactMatch = availableColorsForSize.find(
      (m) => m.color === selectedColor
    );
    if (exactMatch) return exactMatch;
    return (
      availableColorsForSize.find((m) => m.stock > 0) ??
      availableColorsForSize[0] ??
      null
    );
  }, [activeMerch, merchMaterials, availableColorsForSize, selectedColor]);

  const effectiveColor = selectedMaterial?.color ?? 'NONE';
  const maxStock = selectedMaterial?.stock ?? 0;
  const clampedQuantity =
    maxStock > 0 ? Math.min(Math.max(1, quantity), maxStock) : 1;

  const backDesign = useMemo(() => {
    if (!activeMerch?.allows_back_design || backDesignId === null) return null;
    return (
      selection.designs.find((d) => d.design_id === backDesignId) ?? null
    );
  }, [activeMerch, backDesignId, selection.designs]);

  const unitPrice =
    (activeMerchOption?.effectiveBasePrice ?? 0) +
    Number(selectedMaterial?.additional_price ?? 0);
  const backDesignFee =
    activeMerch?.allows_back_design && backDesign
      ? Number(activeMerch.back_design_fee)
      : 0;
  const itemTotal = unitPrice + backDesignFee;
  const subtotal = itemTotal * clampedQuantity;

  const canAddToCart = Boolean(
    selectedDesign && activeMerch && selectedMaterial && maxStock > 0
  );

  function handleMerchSelect(merchId: number) {
    setSelectedMerchTypeId(merchId);
    const nextMerch = merchTypes.find((m) => m.merch_type_id === merchId);
    if (nextMerch && !nextMerch.allows_back_design) {
      setBackDesignId(null);
    }
    setCartError(null);
  }

  async function handleAddToCart() {
    if (!selectedDesign || !activeMerch || !selectedMaterial || maxStock <= 0) {
      return;
    }

    setCartError(null);
    setNeedsAuth(false);
    setAddingToCart(true);

    const variantLabel = activeMerch.requires_size_color
      ? `${effectiveSize} • ${effectiveColor}`
      : 'Standard';

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          material_id: selectedMaterial.material_id,
          front_design_id: selectedDesign.design_id,
          back_design_id: backDesign ? backDesign.design_id : null,
          quantity: clampedQuantity,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };

      if (res.status === 401) {
        setNeedsAuth(true);
        return;
      }

      if (!res.ok || !json.ok) {
        setCartError(json.error ?? 'Could not add item to cart.');
        return;
      }

      window.dispatchEvent(
        new CustomEvent('pbm-cart-updated', {
          detail: { delta: clampedQuantity },
        })
      );

      setAddedPopup({
        designCode: formatShortDesignCode(selectedDesign.design_code),
        designName: selectedDesign.design_name,
        merchName: activeMerch.merch_name,
        variantLabel,
        backCode: backDesign
          ? formatShortDesignCode(backDesign.design_code)
          : null,
        quantity: clampedQuantity,
        subtotal,
      });
    } catch {
      setCartError('Network error adding item to cart.');
    } finally {
      setAddingToCart(false);
    }
  }

  return (
    <>
      <section
        aria-label={`Order options for ${selection.selectionName}`}
        className="overflow-hidden rounded-2xl border border-black bg-white"
      >
        {/* Panel Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black bg-[#ADD0E4] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-black bg-white px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
              {selection.catalogue.catalogue_name}
            </span>
            <span className="rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-xs font-bold text-black">
              Made-to-Order • Strictly No Rush
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close selection panel"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black bg-white text-black transition-colors hover:bg-[#FA98A5]"
          >
            <X className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </div>

        {/* Responsive Split Layout: Mobile Top=Image/Bottom=Controls, Desktop Left=Controls/Right=Image */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* RIGHT (Desktop) / TOP (Mobile): Enlarged Selection Reference Sheet */}
          <div className="order-1 border-b border-black bg-[#FFF9F3] p-5 sm:p-6 lg:order-2 lg:col-span-6 lg:border-b-0 lg:border-l">
            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <p className="font-heading text-xs font-bold tracking-wider text-[#3F3F46] uppercase">
                  Reference Catalogue Sheet
                </p>
                <p className="text-xs text-[#3F3F46]">
                  Match the printed code on this sheet with the buttons{' '}
                  <span className="hidden lg:inline">on the left</span>
                  <span className="lg:hidden">below</span>.
                </p>
              </div>
              {selection.displayImage ? (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black bg-white px-3 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#ADD0E4]/45"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  <span>Zoom</span>
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => selection.displayImage && setZoomOpen(true)}
              className={cn(
                'group relative block w-full overflow-hidden rounded-2xl border border-black bg-white text-left',
                selection.displayImage ? 'cursor-zoom-in' : 'cursor-default'
              )}
              aria-label={
                selection.displayImage
                  ? `Zoom ${selection.selectionName} reference sheet`
                  : `${selection.selectionName} reference placeholder`
              }
            >
              <SafeBrandImage
                src={selection.displayImage}
                alt={`${selection.selectionName} reference sheet`}
                label={
                  selection.isGeneric
                    ? 'Generic Sheet Coming Soon'
                    : selection.selectionName
                }
                sublabel={
                  selection.isGeneric
                    ? 'Pick a design code below'
                    : selection.selectionDescription ?? undefined
                }
                className="aspect-square w-full"
                imgClassName="p-3"
                priority
                sizes="(max-width: 1024px) 94vw, 45vw"
              />
            </button>
          </div>

          {/* LEFT (Desktop) / BOTTOM (Mobile): Compact Ordering Controls */}
          <div className="order-2 space-y-6 p-5 sm:p-7 lg:order-1 lg:col-span-6">
            {/* 1. Header & Essential Info */}
            <div className="border-b border-black/15 pb-4">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-black sm:text-3xl">
                {selection.selectionName}
              </h2>
              {selection.selectionDescription ? (
                <p className="mt-1 text-sm font-medium text-[#3F3F46]">
                  {selection.selectionDescription}
                </p>
              ) : null}
            </div>

            {/* 2. Design Code Picker (Text-Only Pills) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                  1. Choose Design Code
                </span>
                <span className="text-xs font-medium text-[#3F3F46]">
                  {selection.designs.length} codes
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {selection.designs.map((design) => {
                  const isActive =
                    selectedDesign?.design_id === design.design_id;
                  return (
                    <button
                      key={design.design_id}
                      type="button"
                      onClick={() => {
                        setSelectedDesignId(design.design_id);
                        setCartError(null);
                      }}
                      className={cn(
                        'rounded-full border border-black px-3.5 py-1.5 font-heading text-xs font-bold text-black transition-colors',
                        isActive
                          ? 'bg-[#FA98A5]'
                          : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
                      )}
                    >
                      {formatShortDesignCode(design.design_code)}
                    </button>
                  );
                })}
              </div>

              {selectedDesign ? (
                <p className="rounded-xl border border-black/20 bg-[#FFF9F3] px-3.5 py-2 text-xs font-medium text-[#3F3F46]">
                  <span className="font-bold text-black">
                    {formatShortDesignCode(selectedDesign.design_code)}:
                  </span>{' '}
                  {selectedDesign.design_name}
                </p>
              ) : null}
            </div>

            {/* 3. Merch Type & Blank Material Selector (1 Shared SVG Icon per Merch Type) */}
            <div className="space-y-3">
              <span className="block font-heading text-xs font-bold tracking-wider text-black uppercase">
                2. Choose Merch Type
              </span>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {availableMerchOptions.map(({ merch, effectiveBasePrice }) => {
                  const isActive =
                    activeMerch?.merch_type_id === merch.merch_type_id;
                  return (
                    <button
                      key={merch.merch_type_id}
                      type="button"
                      onClick={() => handleMerchSelect(merch.merch_type_id)}
                      className={cn(
                        'flex flex-col items-start rounded-xl border border-black p-2.5 text-left transition-colors',
                        isActive
                          ? 'bg-[#FA98A5]'
                          : 'bg-white hover:bg-[#FFF9F3]'
                      )}
                    >
                      <SafeBrandImage
                        src={`/images/merch-types/${merch.merch_code}.svg`}
                        alt={merch.merch_name}
                        label={merch.merch_name}
                        className="mb-2 aspect-[4/3] w-full rounded-lg border border-black/15"
                        imgClassName="p-1.5"
                        sizes="(max-width: 640px) 42vw, 150px"
                      />
                      <span className="line-clamp-1 font-heading text-xs font-bold text-black">
                        {merch.merch_name}
                      </span>
                      <span className="mt-0.5 text-xs font-semibold text-black">
                        {formatPeso(effectiveBasePrice)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Conditional Size & Color Selectors for Apparel */}
              {activeMerch?.requires_size_color ? (
                <div className="space-y-3 rounded-xl border border-black bg-[#FFF9F3] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                      Size &amp; Color
                    </span>
                    <span className="text-xs font-semibold text-[#3F3F46]">
                      {selectedMaterial ? (
                        selectedMaterial.stock > 0 ? (
                          <span className="text-black">
                            {selectedMaterial.stock} blanks in stock
                          </span>
                        ) : (
                          <span className="text-[#DC2626]">Out of stock</span>
                        )
                      ) : (
                        'Unavailable'
                      )}
                    </span>
                  </div>

                  {/* Size Pills */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-[#3F3F46] uppercase">
                      Size
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableSizes.map((size) => {
                        const hasAnyStock = merchMaterials.some(
                          (m) => m.size === size && m.stock > 0
                        );
                        const isActive = effectiveSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={!hasAnyStock}
                            onClick={() => setSelectedSize(size)}
                            className={cn(
                              'min-w-11 rounded-full border border-black px-3 py-1 font-heading text-xs font-bold text-black transition-colors',
                              isActive
                                ? 'bg-[#ADD0E4]'
                                : 'bg-white hover:bg-[#ADD0E4]/35',
                              !hasAnyStock &&
                                'cursor-not-allowed opacity-40 line-through'
                            )}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Pills */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-[#3F3F46] uppercase">
                      Color
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableColorsForSize.map((mat) => {
                        const isActive =
                          selectedMaterial?.material_id === mat.material_id;
                        const outOfStock = mat.stock <= 0;
                        return (
                          <button
                            key={mat.material_id}
                            type="button"
                            disabled={outOfStock}
                            onClick={() => setSelectedColor(mat.color)}
                            className={cn(
                              'rounded-full border border-black px-3 py-1 font-heading text-xs font-bold text-black transition-colors',
                              isActive
                                ? 'bg-[#FA98A5]'
                                : 'bg-white hover:bg-[#FFF9F3]',
                              outOfStock &&
                                'cursor-not-allowed opacity-40 line-through'
                            )}
                          >
                            {mat.color}
                            {Number(mat.additional_price) > 0
                              ? ` (+${formatPeso(Number(mat.additional_price))})`
                              : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : selectedMaterial ? (
                <p className="text-xs font-medium text-[#3F3F46]">
                  Blank availability:{' '}
                  <span className="font-bold text-black">
                    {selectedMaterial.stock > 0
                      ? `${selectedMaterial.stock} in stock`
                      : 'Out of stock'}
                  </span>
                </p>
              ) : null}

              {/* Conditional Back Design Code Selector (Keyrings & Apparel only) */}
              {activeMerch?.allows_back_design ? (
                <div className="space-y-2 rounded-xl border border-black bg-[#FFF9F3] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                      Optional Back Design Code
                    </span>
                    <span className="rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 text-[11px] font-bold text-black">
                      +{formatPeso(Number(activeMerch.back_design_fee))}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBackDesignId(null)}
                      className={cn(
                        'rounded-full border border-black px-3 py-1 font-heading text-xs font-bold text-black',
                        backDesign === null
                          ? 'bg-[#FA98A5]'
                          : 'bg-white hover:bg-[#ADD0E4]/35'
                      )}
                    >
                      None (+₱0)
                    </button>
                    {selection.designs.map((design) => {
                      const isActive =
                        backDesign?.design_id === design.design_id;
                      return (
                        <button
                          key={`back-${design.design_id}`}
                          type="button"
                          onClick={() => setBackDesignId(design.design_id)}
                          className={cn(
                            'rounded-full border border-black px-3 py-1 font-heading text-xs font-bold text-black',
                            isActive
                              ? 'bg-[#FA98A5]'
                              : 'bg-white hover:bg-[#ADD0E4]/35'
                          )}
                        >
                          {formatShortDesignCode(design.design_code)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {/* 4. Quantity ("Amount") & Live Price Summary */}
            <div className="space-y-4 rounded-xl border border-black bg-[#FFF9F3] p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block font-heading text-xs font-bold tracking-wider text-black uppercase">
                    Amount (Quantity)
                  </span>
                  <span className="text-xs text-[#3F3F46]">
                    Max {maxStock} available
                  </span>
                </div>

                <div className="inline-flex items-center overflow-hidden rounded-full border border-black bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={clampedQuantity <= 1 || maxStock <= 0}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-10 items-center justify-center text-black transition-colors hover:bg-[#ADD0E4]/45 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                  <span className="min-w-10 border-x border-black px-3 text-center font-heading text-sm font-bold text-black">
                    {maxStock > 0 ? clampedQuantity : 0}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={clampedQuantity >= maxStock || maxStock <= 0}
                    onClick={() =>
                      setQuantity((q) => Math.min(maxStock, q + 1))
                    }
                    className="flex h-9 w-10 items-center justify-center text-black transition-colors hover:bg-[#ADD0E4]/45 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-black/15 pt-3 text-xs sm:text-sm">
                <div className="flex justify-between text-[#3F3F46]">
                  <span>
                    Base ({activeMerch?.merch_name ?? 'Merch'})
                    {activeMerch?.requires_size_color
                      ? ` • ${effectiveSize} / ${effectiveColor}`
                      : ''}
                  </span>
                  <span className="font-semibold text-black">
                    {formatPeso(unitPrice)}
                  </span>
                </div>
                {backDesignFee > 0 && backDesign ? (
                  <div className="flex justify-between text-[#3F3F46]">
                    <span>
                      Back Print ({formatShortDesignCode(backDesign.design_code)})
                    </span>
                    <span className="font-semibold text-black">
                      +{formatPeso(backDesignFee)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-black/15 pt-2 font-heading text-base font-bold text-black">
                  <span>
                    Subtotal ({formatPeso(itemTotal)} × {clampedQuantity})
                  </span>
                  <span>{formatPeso(subtotal)}</span>
                </div>
              </div>
            </div>

            {/* 5. Add to Cart Button */}
            <div className="space-y-3">
              <button
                type="button"
                disabled={!canAddToCart || addingToCart}
                onClick={handleAddToCart}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3.5 font-heading text-sm font-bold text-black transition-colors hover:bg-[#FA98A5]/80 disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
              >
                <span>
                  {maxStock <= 0
                    ? 'Out of Stock'
                    : addingToCart
                      ? 'Adding to Cart...'
                      : `Add to Cart — ${formatPeso(subtotal)} →`}
                </span>
              </button>

              {cartError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-black bg-[#FA98A5]/50 px-4 py-3 text-xs font-semibold text-black"
                >
                  {cartError}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Fixed Screen Popup for Add-to-Cart Confirmation or Sign-In Prompt */}
      {addedPopup || needsAuth ? (
        <div
          role={needsAuth ? 'alert' : 'status'}
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-black bg-[#FFF9F3] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black bg-[#ADD0E4]">
                <Check className="h-3.5 w-3.5 text-black" strokeWidth={2.5} />
              </span>

              {needsAuth ? (
                <div className="space-y-1.5">
                  <p className="font-heading text-sm font-bold text-black">
                    Sign in with Google to add items to your cart
                  </p>
                  <p className="text-xs text-[#3F3F46]">
                    Your cart is saved to your customer account for cashless
                    delivery checkout.
                  </p>
                  <div className="pt-1">
                    <Link
                      href={`/login?next=${encodeURIComponent(
                        `/catalogues/${selection.catalogue.catalogue_code}?selection=${selection.selectionCode}&design=${selectedDesign?.design_code ?? ''}`
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-4 py-1.5 font-heading text-xs font-bold text-black"
                    >
                      <span>Sign In with Google →</span>
                    </Link>
                  </div>
                </div>
              ) : addedPopup ? (
                <div className="space-y-1.5">
                  <p className="font-heading text-sm font-bold text-black">
                    Added to Cart!
                  </p>
                  <p className="text-xs text-[#3F3F46]">
                    <strong className="text-black">
                      {addedPopup.designCode}
                    </strong>{' '}
                    • {addedPopup.merchName} ({addedPopup.variantLabel})
                    {addedPopup.backCode
                      ? ` + Back ${addedPopup.backCode}`
                      : ''}{' '}
                    × {addedPopup.quantity} ={' '}
                    <strong className="text-black">
                      {formatPeso(addedPopup.subtotal)}
                    </strong>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href="/cart"
                      className="rounded-full border border-black bg-[#FA98A5] px-3.5 py-1 font-heading text-xs font-bold text-black"
                    >
                      View Cart →
                    </Link>
                    <Link
                      href="/checkout"
                      className="rounded-full border border-black bg-white px-3.5 py-1 font-heading text-xs font-bold text-black hover:bg-[#ADD0E4]/40"
                    >
                      Checkout →
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                setAddedPopup(null);
                setNeedsAuth(false);
              }}
              aria-label="Dismiss popup"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black bg-white text-black hover:bg-[#FA98A5]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Lightbox Zoom Modal for Reference Sheet */}
      {zoomOpen && selection.displayImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selection.selectionName} zoomed reference sheet`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-black bg-white p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between border-b border-black/15 px-2 pb-2">
              <p className="font-heading text-sm font-bold text-black">
                {selection.selectionName} — Full Reference Sheet
              </p>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close zoomed sheet"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black bg-[#FFF9F3] text-black hover:bg-[#FA98A5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SafeBrandImage
              src={selection.displayImage}
              alt={`${selection.selectionName} zoomed sheet`}
              label={selection.selectionName}
              className="aspect-square max-h-[80vh] w-full rounded-xl"
              imgClassName="p-2"
              sizes="90vw"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
