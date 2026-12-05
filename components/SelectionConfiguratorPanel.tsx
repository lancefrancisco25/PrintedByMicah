'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Minus, Plus, X } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  formatPeso,
  type CatalogueRow,
  type DesignRow,
  type MaterialRow,
  type MerchTypeRow,
  type VariationRow,
} from '@/lib/queries';
import { joinClasses } from '@/lib/utils';
import styles from './SelectionPanel.module.css';

export interface SelectionGroup {
  id: string;
  selectionId: number | null;
  selectionCode: string;
  selectionName: string;
  selectionDescription: string | null;
  displayImage: string | null;
  catalogue: CatalogueRow;
  isGeneric: boolean;
}

interface SelectionConfiguratorPanelProps {
  selection: SelectionGroup;
  merchTypes: MerchTypeRow[];
  initialDesignCode?: string | null;
  onClose: () => void;
}

export function formatShortDesignCode(designCode: string): string {
  return designCode.replace(/^[a-z]+89-/i, '').toUpperCase();
}

const SheetPreview = memo(function SheetPreview({
  selection,
}: {
  selection: SelectionGroup;
}) {
  return (
    <div className={styles.imageCol}>
      <div className={styles.sheetHeader}>
        <p className="eyebrow">Design Sheet</p>
        <p className={styles.sheetHint}>
          Spot your favorite code here, then pick it{' '}
          <span className={styles.hintDesktop}>on the left</span>
          <span className={styles.hintMobile}>below</span>.
        </p>
      </div>

      <div className={styles.sheetFrameWrap}>
        <SafeBrandImage
          src={selection.displayImage}
          alt={`${selection.selectionName} design sheet`}
          label={
            selection.isGeneric
              ? 'School Spirit Sheet'
              : selection.selectionName
          }
          sublabel={
            selection.isGeneric
              ? 'Pick a design code below'
              : selection.selectionDescription ?? undefined
          }
          className={styles.sheetSquare}
          imgClassName={styles.sheetImg}
          priority
          sizes="(max-width: 1024px) 94vw, 45vw"
        />
      </div>
    </div>
  );
});

export function SelectionConfiguratorPanel({
  selection,
  merchTypes,
  initialDesignCode,
  onClose,
}: SelectionConfiguratorPanelProps) {
  const [designs, setDesigns] = useState<DesignRow[]>([]);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [variations, setVariations] = useState<VariationRow[]>([]);
  const [loadingOptions, setLoadingOptions] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDesignId, setSelectedDesignId] = useState<number | null>(null);
  const [selectedMerchTypeId, setSelectedMerchTypeId] = useState<number | null>(
    merchTypes[0]?.merch_type_id ?? null
  );
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [backDesignId, setBackDesignId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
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
    let ignore = false;

    async function fetchOptions() {
      setLoadingOptions(true);
      setLoadError(null);

      try {
        const params = new URLSearchParams({
          catalogueId: String(selection.catalogue.catalogue_id),
        });
        if (selection.isGeneric || selection.selectionId === null) {
          params.set('generic', 'true');
        } else {
          params.set('selectionId', String(selection.selectionId));
        }

        const res = await fetch(`/api/selection-options?${params.toString()}`, {
          cache: 'no-store',
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          designs?: DesignRow[];
          materials?: MaterialRow[];
          variations?: VariationRow[];
        };

        if (ignore) return;

        if (!res.ok || !json.ok) {
          setLoadError(json.error ?? 'Could not load designs right now.');
          return;
        }

        const loadedDesigns = json.designs ?? [];
        setDesigns(loadedDesigns);
        setMaterials(json.materials ?? []);
        setVariations(json.variations ?? []);

        const preferred = initialDesignCode
          ? loadedDesigns.find(
              (d) => d.design_code.toLowerCase() === initialDesignCode.toLowerCase()
            )
          : undefined;
        setSelectedDesignId(preferred?.design_id ?? loadedDesigns[0]?.design_id ?? null);
      } catch {
        if (!ignore) {
          setLoadError('Network error loading designs & stock.');
        }
      } finally {
        if (!ignore) {
          setLoadingOptions(false);
        }
      }
    }

    fetchOptions();
    return () => {
      ignore = true;
    };
  }, [
    selection.catalogue.catalogue_id,
    selection.selectionId,
    selection.isGeneric,
    initialDesignCode,
  ]);

  const designById = useMemo(
    () => new Map(designs.map((d) => [d.design_id, d])),
    [designs]
  );

  const merchById = useMemo(
    () => new Map(merchTypes.map((m) => [m.merch_type_id, m])),
    [merchTypes]
  );

  const variationsByDesign = useMemo(() => {
    const map = new Map<number, Map<number, VariationRow>>();
    for (const v of variations) {
      let inner = map.get(v.design_id);
      if (!inner) {
        inner = new Map();
        map.set(v.design_id, inner);
      }
      inner.set(v.merch_type_id, v);
    }
    return map;
  }, [variations]);

  const materialsByMerch = useMemo(() => {
    const map = new Map<number, MaterialRow[]>();
    for (const mat of materials) {
      const list = map.get(mat.merch_type_id) ?? [];
      list.push(mat);
      map.set(mat.merch_type_id, list);
    }
    return map;
  }, [materials]);

  const selectedDesign = useMemo(
    () =>
      (selectedDesignId !== null ? designById.get(selectedDesignId) : undefined) ??
      designs[0] ??
      null,
    [designById, designs, selectedDesignId]
  );

  // Active by default unless an override row explicitly disables the merch type
  const availableMerchOptions = useMemo(() => {
    if (!selectedDesign) return [];
    const overrideMap = variationsByDesign.get(selectedDesign.design_id);

    return merchTypes
      .filter((m) => {
        const override = overrideMap?.get(m.merch_type_id);
        return override ? override.is_active : true;
      })
      .map((m) => {
        const override = overrideMap?.get(m.merch_type_id);
        const effectiveBasePrice =
          override?.price_override !== null &&
          override?.price_override !== undefined
            ? Number(override.price_override)
            : Number(m.base_price);
        return {
          merch: m,
          effectiveBasePrice,
        };
      });
  }, [selectedDesign, variationsByDesign, merchTypes]);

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

  const merchMaterials = useMemo(() => {
    if (!activeMerch) return [];
    return materialsByMerch.get(activeMerch.merch_type_id) ?? [];
  }, [materialsByMerch, activeMerch]);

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
    return designById.get(backDesignId) ?? null;
  }, [activeMerch, backDesignId, designById]);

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
    const nextMerch = merchById.get(merchId);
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
        className={styles.panel}
      >
        {/* Top Bar */}
        <div className={styles.topBar}>
          <span className="badge badge-white">
            {selection.catalogue.catalogue_name}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close selection panel"
            className={styles.closeBtn}
          >
            <X size={16} strokeWidth={2.25} />
          </button>
        </div>

        {/* Two-Column Split: Controls Left / Design Sheet Right */}
        <div className={styles.splitGrid}>
          {/* Design Sheet Preview */}
          <SheetPreview selection={selection} />

          {/* Ordering Controls */}
          <div className={styles.controlsCol}>
            <div className={styles.infoHeader}>
              <h2 className={styles.selectionTitle}>
                {selection.selectionName}
              </h2>
              {selection.selectionDescription ? (
                <p className={styles.selectionSub}>
                  {selection.selectionDescription}
                </p>
              ) : null}
            </div>

            {loadingOptions ? (
              <div className="loading-box" style={{ padding: 28 }}>
                Loading designs &amp; live stock...
              </div>
            ) : loadError ? (
              <div className="alert-error">{loadError}</div>
            ) : (
              <>
                {/* 1. Design Code Pills */}
                <div className={styles.blockGroup}>
                  <span className={styles.stepLabel}>1. Pick Your Design</span>

                  <div className={styles.pillWrap}>
                    {designs.map((design) => {
                      const isActive =
                        selectedDesign?.design_id === design.design_id;
                      return (
                        <button
                          key={design.design_id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => {
                            setSelectedDesignId(design.design_id);
                            setCartError(null);
                          }}
                          className={joinClasses(
                            styles.codePill,
                            isActive && styles.codePillActive
                          )}
                        >
                          {formatShortDesignCode(design.design_code)}
                        </button>
                      );
                    })}
                  </div>

                  {selectedDesign ? (
                    <p className={styles.designHelper}>
                      <strong style={{ color: 'var(--black)' }}>
                        {formatShortDesignCode(selectedDesign.design_code)}:
                      </strong>{' '}
                      {selectedDesign.design_name}
                    </p>
                  ) : null}
                </div>

            {/* 2. Merch Style Picker */}
            <div className={styles.blockGroup}>
              <span className={styles.stepLabel}>2. Pick Merch Style</span>

              <div className={styles.merchGrid}>
                {availableMerchOptions.map(({ merch, effectiveBasePrice }) => {
                  const isActive =
                    activeMerch?.merch_type_id === merch.merch_type_id;
                  return (
                    <button
                      key={merch.merch_type_id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleMerchSelect(merch.merch_type_id)}
                      className={joinClasses(
                        styles.merchCard,
                        isActive && styles.merchCardActive
                      )}
                    >
                      <div className={joinClasses(styles.merchThumb, 'bg-craft-grid')}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/images/merch-types/${merch.merch_code}.svg`}
                          alt={merch.merch_name}
                          className={styles.merchIconImg}
                          loading="eager"
                          decoding="async"
                        />
                      </div>
                      <span className={styles.merchName}>
                        {merch.merch_name}
                      </span>
                      <span className={styles.merchPrice}>
                        {formatPeso(effectiveBasePrice)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Apparel Size & Color Options */}
              {activeMerch?.requires_size_color ? (
                <div className={styles.subBox}>
                  <div className={styles.rowBetween}>
                    <span className={styles.stepLabel}>Size &amp; Color</span>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      {selectedMaterial ? (
                        selectedMaterial.stock > 0 ? (
                          <span>{selectedMaterial.stock} ready to print</span>
                        ) : (
                          <span style={{ color: 'var(--red-text)' }}>
                            Out of stock
                          </span>
                        )
                      ) : (
                        'Unavailable'
                      )}
                    </span>
                  </div>

                  <div>
                    <p className={styles.miniLabel}>Size</p>
                    <div className={styles.pillWrap}>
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
                            className={joinClasses(
                              styles.optionPill,
                              isActive && styles.optionPillBlue,
                              !hasAnyStock && styles.optionPillDisabled
                            )}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className={styles.miniLabel}>Color</p>
                    <div className={styles.pillWrap}>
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
                            className={joinClasses(
                              styles.optionPill,
                              isActive && styles.optionPillPink,
                              outOfStock && styles.optionPillDisabled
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
                <p className="muted-text" style={{ fontSize: 12 }}>
                  Ready to print:{' '}
                  <strong style={{ color: 'var(--black)' }}>
                    {selectedMaterial.stock > 0
                      ? `${selectedMaterial.stock} in stock`
                      : 'Out of stock'}
                  </strong>
                </p>
              ) : null}

              {/* Optional Back Design Picker */}
              {activeMerch?.allows_back_design ? (
                <div className={styles.subBox}>
                  <div className={styles.rowBetween}>
                    <span className={styles.stepLabel}>
                      Add a Back Design (Optional)
                    </span>
                    <span className="badge badge-blue">
                      +{formatPeso(Number(activeMerch.back_design_fee))}
                    </span>
                  </div>
                  <div className={styles.pillWrap}>
                    <button
                      type="button"
                      aria-pressed={backDesign === null}
                      onClick={() => setBackDesignId(null)}
                      className={joinClasses(
                        styles.optionPill,
                        backDesign === null && styles.optionPillPink
                      )}
                    >
                      None (+₱0)
                    </button>
                    {selectedDesign ? (
                      <button
                        type="button"
                        aria-pressed={backDesign?.design_id === selectedDesign.design_id}
                        onClick={() => setBackDesignId(selectedDesign.design_id)}
                        className={joinClasses(
                          styles.optionPill,
                          backDesign?.design_id === selectedDesign.design_id &&
                            styles.optionPillBlue
                        )}
                      >
                        Same as Front ({formatShortDesignCode(selectedDesign.design_code)})
                      </button>
                    ) : null}
                    {designs.map((design) => {
                      const isActive =
                        backDesign?.design_id === design.design_id;
                      return (
                        <button
                          key={`back-${design.design_id}`}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() =>
                            setBackDesignId(isActive ? null : design.design_id)
                          }
                          className={joinClasses(
                            styles.optionPill,
                            isActive && styles.optionPillPink
                          )}
                        >
                          {formatShortDesignCode(design.design_code)}
                        </button>
                      );
                    })}
                  </div>
                  {backDesign ? (
                    <p className={styles.designHelper}>
                      <strong style={{ color: 'var(--black)' }}>
                        Back ({formatShortDesignCode(backDesign.design_code)}):
                      </strong>{' '}
                      {backDesign.design_name}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* 3. Quantity & Subtotal */}
            <div className={styles.subBox}>
              <div className={styles.rowBetween}>
                <div>
                  <span className={styles.stepLabel}>Quantity</span>
                  <span style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                    {maxStock} available
                  </span>
                </div>

                <div className={styles.stepper}>
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={clampedQuantity <= 1 || maxStock <= 0}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className={styles.stepperBtn}
                  >
                    <Minus size={14} strokeWidth={2.5} />
                  </button>
                  <span className={styles.stepperCount}>
                    {maxStock > 0 ? clampedQuantity : 0}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={clampedQuantity >= maxStock || maxStock <= 0}
                    onClick={() =>
                      setQuantity((q) => Math.min(maxStock, q + 1))
                    }
                    className={styles.stepperBtn}
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <div className={styles.summaryList}>
                <div className={styles.rowBetween}>
                  <span style={{ color: 'var(--gray-text)' }}>
                    Base ({activeMerch?.merch_name ?? 'Merch'})
                    {activeMerch?.requires_size_color
                      ? ` • ${effectiveSize} / ${effectiveColor}`
                      : ''}
                  </span>
                  <span style={{ fontWeight: 600 }}>
                    {formatPeso(unitPrice)}
                  </span>
                </div>
                {backDesignFee > 0 && backDesign ? (
                  <div className={styles.rowBetween}>
                    <span style={{ color: 'var(--gray-text)' }}>
                      Back Print ({formatShortDesignCode(backDesign.design_code)})
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      +{formatPeso(backDesignFee)}
                    </span>
                  </div>
                ) : null}
                <div className={styles.subtotalRow}>
                  <span>
                    Subtotal ({formatPeso(itemTotal)} × {clampedQuantity})
                  </span>
                  <span>{formatPeso(subtotal)}</span>
                </div>
              </div>
            </div>

            {/* 4. Add to Cart CTA */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button
                type="button"
                disabled={!canAddToCart || addingToCart}
                onClick={handleAddToCart}
                className="btn btn-pink btn-full"
              >
                {maxStock <= 0
                  ? 'Out of Stock'
                  : addingToCart
                    ? 'Adding to Cart...'
                    : `Add to Cart — ${formatPeso(subtotal)} →`}
              </button>

              {cartError ? (
                <div role="alert" className="alert-error">
                  {cartError}
                </div>
              ) : null}
            </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Fixed Screen Toast Popup */}
      {addedPopup || needsAuth ? (
        <div
          role={needsAuth ? 'alert' : 'status'}
          aria-live="polite"
          className={styles.toast}
        >
          <div className={styles.toastBody}>
            <div className={styles.toastLeft}>
              <span className={styles.toastIcon}>
                <Check size={14} strokeWidth={2.5} />
              </span>

              {needsAuth ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <p style={{ fontFamily: 'var(--font-title)', fontSize: 14, fontWeight: 700 }}>
                    Sign in with Google to add items to your cart
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                    Your cart is saved to your customer account for cashless
                    delivery checkout.
                  </p>
                  <div style={{ paddingTop: 4 }}>
                    <Link
                      href={`/login?next=${encodeURIComponent(
                        `/catalogues/${selection.catalogue.catalogue_code}?selection=${selection.selectionCode}&design=${selectedDesign?.design_code ?? ''}`
                      )}`}
                      className="btn btn-pink btn-sm"
                    >
                      Sign In with Google →
                    </Link>
                  </div>
                </div>
              ) : addedPopup ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <p style={{ fontFamily: 'var(--font-title)', fontSize: 14, fontWeight: 700 }}>
                    Added to Cart!
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                    <strong style={{ color: 'var(--black)' }}>
                      {addedPopup.designCode}
                    </strong>{' '}
                    • {addedPopup.merchName} ({addedPopup.variantLabel})
                    {addedPopup.backCode
                      ? ` + Back ${addedPopup.backCode}`
                      : ''}{' '}
                    × {addedPopup.quantity} ={' '}
                    <strong style={{ color: 'var(--black)' }}>
                      {formatPeso(addedPopup.subtotal)}
                    </strong>
                  </p>
                  <div className="btn-row" style={{ gap: 8, paddingTop: 4 }}>
                    <Link href="/cart" className="btn btn-pink btn-sm">
                      View Cart →
                    </Link>
                    <Link href="/checkout" className="btn btn-white btn-sm">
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
              className={styles.toastClose}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
