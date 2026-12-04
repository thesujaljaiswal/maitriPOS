// CreateOrderModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import "./style.css";
import { print58mmBill } from "./print58mmBill";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const IMG_CACHE_NAME = "ord-pos-images-v1";
let reloadHandled = false;

function CachedImage({ src, alt, className }) {
  const [imgSrc, setImgSrc] = useState(src);

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    if (!src || !("caches" in window)) {
      setImgSrc(src);
      return;
    }

    (async () => {
      try {
        const cache = await caches.open(IMG_CACHE_NAME);
        let res = await cache.match(src);
        if (!res) {
          res = await fetch(src, { mode: "cors" });
          if (res.ok) {
            await cache.put(src, res.clone());
          }
        }
        if (res && res.ok) {
          const blob = await res.blob();
          objectUrl = URL.createObjectURL(blob);
          if (active) setImgSrc(objectUrl);
        }
      } catch {
        if (active) setImgSrc(src);
      }
    })();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

const emptyForm = {
  customerName: "",
  customerPhone: "",
  paymentMethod: "cash",
  paymentStatus: "pending",
  discount: 0,
  taxPercent: 0,
};

const INR = (n = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

export default function CreateOrderModal({
  open,
  onClose,
  storeId,
  onCreated,
}) {
  const api = useMemo(() => import.meta.env.VITE_API_BASE_URL, []);

  const [loadingItems, setLoadingItems] = useState(false);
  const [itemsList, setItemsList] = useState([]);
  const [storeInfo, setStoreInfo] = useState(null);
  const [step, setStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeSubCategory, setActiveSubCategory] = useState("All");
  const [orderProducts, setOrderProducts] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ message: "", type: "" });

  // ✅ Variant popup flow
  const [variantPopupOpen, setVariantPopupOpen] = useState(false);
  const [pending, setPending] = useState(null);
  const [pendingRemove, setPendingRemove] = useState(null);
  // pending: { itemId, name, variants: [{_id,name,price}], selectedVariantId }

  const showAlert = (message, type = "error") => {
    setAlert({ message, type });
    window.clearTimeout(showAlert._t);
    showAlert._t = window.setTimeout(
      () => setAlert({ message: "", type: "" }),
      3500,
    );
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "discount" || name === "taxPercent") {
      const num = Number(value);
      setForm((p) => ({ ...p, [name]: Number.isFinite(num) ? num : 0 }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));
  };

  useEffect(() => {
    if (!open) return;

    const fetchItems = async () => {
      if (!storeId) return showAlert("Store not found.", "error");
      setStep(1);
      setSearchQuery("");
      setActiveCategory("All");

      const cacheKey = `ord_pos_cache_${storeId}`;
      const navType = performance.getEntriesByType?.("navigation")?.[0]?.type;
      const isReload = navType === "reload" && !reloadHandled;
      if (isReload) {
        reloadHandled = true;
        if ("caches" in window) {
          caches.delete(IMG_CACHE_NAME).catch(() => {});
        }
      }

      let hasCache = false;
      if (!isReload) {
        try {
          const raw = localStorage.getItem(cacheKey);
          if (raw) {
            const cached = JSON.parse(raw);
            if (cached?.ts && Date.now() - cached.ts < CACHE_TTL_MS) {
              setItemsList(Array.isArray(cached.items) ? cached.items : []);
              if (cached.store) {
                setStoreInfo(cached.store);
                setForm((p) => ({
                  ...p,
                  taxPercent: Number(cached.store.defaultTax) || 0,
                }));
              }
              setLoadingItems(false);
              hasCache = true;
            }
          }
        } catch {
          // ignore cache read errors
        }
      }

      if (!hasCache) setLoadingItems(true);
      try {
        const [itemRes, storeRes] = await Promise.all([
          fetch(`${api}/item/${storeId}`, { credentials: "include" }),
          fetch(`${api}/store/me`, { credentials: "include" }),
        ]);
        const json = await itemRes.json().catch(() => ({}));
        const storeJson = await storeRes.json().catch(() => ({}));

        let st = null;
        if (storeRes.ok && Array.isArray(storeJson?.data) && storeJson.data[0]) {
          st = storeJson.data[0];
          setStoreInfo(st);
          setForm((p) => ({
            ...p,
            taxPercent: Number(st.defaultTax) || 0,
          }));
        }

        if (!itemRes.ok) {
          setItemsList([]);
          showAlert(json?.message || "Unable to load items.");
          return;
        }

        const items = Array.isArray(json?.data) ? json.data : [];
        setItemsList(items);

        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({ items, store: st, ts: Date.now() }),
          );
        } catch {
          // ignore storage quota errors
        }
      } catch {
        setItemsList([]);
        showAlert("Network error.");
      } finally {
        setLoadingItems(false);
      }
    };

    fetchItems();
  }, [open, storeId, api]);

  const groupedItems = useMemo(() => {
    const groups = itemsList.reduce((acc, item) => {
      const cat = item?.category?.name || "Uncategorized";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {});
    return Object.keys(groups)
      .sort()
      .map((cat) => ({
        category: cat,
        items: groups[cat]
          .slice()
          .sort((a, b) => (a?.name || "").localeCompare(b?.name || "")),
      }));
  }, [itemsList]);

  const makeKey = (itemId, variantId) =>
    `${String(itemId)}:${variantId ? String(variantId) : "regular"}`;

  // ✅ Adds a line OR increments qty if same item+variant already exists
  const addOrIncrement = ({
    itemId,
    name,
    variantId,
    variantName,
    unitPrice,
  }) => {
    const key = makeKey(itemId, variantId || null);

    const existingIndex = orderProducts.findIndex((p) => p.key === key);
    if (existingIndex !== -1) {
      setOrderProducts((prev) =>
        prev.map((p, i) =>
          i === existingIndex ? { ...p, quantity: p.quantity + 1 } : p,
        ),
      );
      return;
    }

    setOrderProducts((prev) => [
      ...prev,
      {
        key,
        itemId: String(itemId),
        name,
        hasVariants: Boolean(variantId),
        variants: [], // not needed for now (we select variant before adding)

        selectedVariantId: variantId ? String(variantId) : "",
        selectedVariantName: variantName || "Regular",

        unitPrice: Number(unitPrice || 0),
        quantity: 1,
      },
    ]);
  };

  // ✅ Product picker:
  // - no variants => add directly
  // - has variants => open variant popup (preselect first variant)
  const handlePickProduct = (itemId) => {
    if (!itemId) return;

    const item = itemsList.find((it) => String(it._id) === String(itemId));
    if (!item) return;

    const variants = (item.variants || [])
      .filter((v) => v && v.price != null)
      .map((v) => ({
        _id: String(v._id),
        name: v.name || "Variant",
        price: Number(v.price || 0),
      }));

    const hasVariants = variants.length > 0;

    if (!hasVariants) {
      addOrIncrement({
        itemId: item._id,
        name: item.name,
        variantId: "",
        variantName: "Regular",
        unitPrice: Number(item.price || 0),
      });
      return;
    }

    setPending({
      itemId: String(item._id),
      name: item.name,
      variants,
      selectedVariantId: variants[0]?._id || "",
    });
    setVariantPopupOpen(true);
  };

  const closeVariantPopup = () => {
    setVariantPopupOpen(false);
    setPending(null);
  };

  const confirmAddPendingVariant = () => {
    if (!pending) return;

    const v = pending.variants.find(
      (x) => String(x._id) === String(pending.selectedVariantId),
    );
    if (!v) {
      showAlert("Select a variant first.");
      return;
    }

    addOrIncrement({
      itemId: pending.itemId,
      name: pending.name,
      variantId: v._id,
      variantName: v.name,
      unitPrice: v.price,
    });

    closeVariantPopup();
  };

  // ✅ keyboard: Enter adds variant
  const onVariantPopupKeyDown = (e) => {
    if (e.key === "Escape") closeVariantPopup();
    if (e.key === "Enter") {
      e.preventDefault();
      confirmAddPendingVariant();
    }
  };

  const updateQty = (index, delta) => {
    setOrderProducts((prev) =>
      prev.map((p, i) =>
        i === index ? { ...p, quantity: Math.max(1, p.quantity + delta) } : p,
      ),
    );
  };

  const removeLine = (index) => {
    setOrderProducts((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotal = useMemo(
    () =>
      orderProducts.reduce(
        (acc, p) => acc + Number(p.unitPrice || 0) * Number(p.quantity || 0),
        0,
      ),
    [orderProducts],
  );

  const discount = Math.max(0, Number(form.discount || 0));
  const taxPercent = Math.max(0, Number(form.taxPercent || 0));

  const taxAmount = useMemo(() => {
    const taxable = Math.max(0, subtotal - discount);
    return (taxable * taxPercent) / 100;
  }, [subtotal, discount, taxPercent]);

  const totalAmount = useMemo(
    () => Math.max(0, subtotal - discount + taxAmount),
    [subtotal, discount, taxAmount],
  );

  const submitOrder = async (shouldPrint = false) => {
    if (!orderProducts.length) return showAlert("Add items.");

    // ✅ if popup open, force user to finish it
    if (variantPopupOpen) return showAlert("Finish selecting the variant.");

    setSaving(true);
    try {
      const payload = {
        storeId,
        items: orderProducts.map((p) => ({
          itemId: p.itemId,
          ...(p.selectedVariantId ? { variantId: p.selectedVariantId } : {}),
          quantity: p.quantity,
        })),
        pricing: {
          subtotal,
          discount,
          tax: taxAmount,
          totalAmount,
        },
        customer: { name: form.customerName, phone: form.customerPhone },
        payment: {
          method: form.paymentMethod,
          paymentStatus: form.paymentStatus,
        },
      };

      const res = await fetch(`${api}/order/create`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const d = await res.json().catch(() => ({}));

      if (res.ok && d?.success) {
        if (shouldPrint) {
          const created = d.data || {};
          print58mmBill({
            ...created,
            store: storeInfo || created.store,
            items: orderProducts.map((p) => ({
              name: p.name,
              variantName: p.selectedVariantName || p.variantName,
              quantity: p.quantity,
              unitPrice: p.unitPrice,
              totalPrice: p.unitPrice * p.quantity,
            })),
            pricing: { subtotal, discount, tax: taxAmount, totalAmount },
            customer: {
              name: form.customerName.trim() || "Walk-in",
              phone: form.customerPhone.trim(),
            },
            payment: {
              method: form.paymentMethod,
              paymentStatus: form.paymentStatus,
            },
          });
        }
        onCreated?.();
        onClose?.();
        setOrderProducts([]);
        setForm({
          ...emptyForm,
          taxPercent: Number(storeInfo?.defaultTax) || 0,
        });
        closeVariantPopup();
        return;
      }

      showAlert(d?.message || "Error creating order.");
    } catch {
      showAlert("Network error.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitOrder(false);
  };

  const close = () => {
    if (saving) return;
    closeVariantPopup();
    onClose?.();
  };

  if (!open) return null;

  return (
    <div className="ord-modal-backdrop" onMouseDown={close}>
      <div className="ord-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ord-modal-head">
          <div className="ord-modal-title">New POS Order</div>
          <div className="ord-stepper">
            <button
              type="button"
              className={`ord-step-pill ${step === 1 ? "active" : ""}`}
              onClick={() => setStep(1)}
            >
              1. Pick Items ({orderProducts.reduce((s, p) => s + p.quantity, 0)})
            </button>
            <button
              type="button"
              className={`ord-step-pill ${step === 2 ? "active" : ""}`}
              onClick={() => {
                if (!orderProducts.length) return showAlert("Add at least 1 item.");
                setStep(2);
              }}
            >
              2. Payment &amp; Place
            </button>
          </div>
          <button
            className="ord-x"
            onClick={close}
            type="button"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {alert.message && (
          <div className={`ord-alert is-${alert.type}`}>{alert.message}</div>
        )}

        <form onSubmit={handleSubmit} className="ord-form">
          {step === 1 && (
            <div className="ord-pos-split">
              <div className="ord-pos-left">
                <div className="ord-pos-filters">
                  <input
                    type="text"
                    className="ord-input"
                    placeholder="Search items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <div className="ord-pos-cats">
                    {["All", ...groupedItems.map((g) => g.category)].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`ord-cat-pill ${activeCategory === cat ? "active" : ""}`}
                        onClick={() => {
                          setActiveCategory(cat);
                          setActiveSubCategory("All");
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  {activeCategory !== "All" && (() => {
                    const subs = Array.from(
                      new Set(
                        (groupedItems.find((g) => g.category === activeCategory)?.items || [])
                          .map((it) => it.subCategory?.name)
                          .filter(Boolean)
                      )
                    ).sort();
                    if (!subs.length) return null;
                    return (
                      <div className="ord-pos-cats">
                        {["All", ...subs].map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            className={`ord-cat-pill ${activeSubCategory === sub ? "active" : ""}`}
                            onClick={() => setActiveSubCategory(sub)}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <div className="ord-pos-menu-scroll">
                  {groupedItems
                    .filter((g) => activeCategory === "All" || g.category === activeCategory)
                    .map((g) => {
                      const filtered = g.items.filter(
                        (it) =>
                          (activeSubCategory === "All" ||
                            it.subCategory?.name === activeSubCategory) &&
                          (it.name || "")
                            .toLowerCase()
                            .includes(searchQuery.trim().toLowerCase())
                      );
                      if (!filtered.length) return null;

                      const subGroups = [];
                      const subMap = new Map();
                      for (const it of filtered) {
                        const subName = it.subCategory?.name || "";
                        if (!subMap.has(subName)) {
                          const sg = { subName, items: [] };
                          subMap.set(subName, sg);
                          subGroups.push(sg);
                        }
                        subMap.get(subName).items.push(it);
                      }

                      return (
                        <div key={g.category} className="ord-pos-cat-group">
                          <div className="ord-pos-cat-title">{g.category}</div>
                          {subGroups.map((sg) => (
                            <div key={sg.subName || "_default"}>
                              {sg.subName ? (
                                <div className="ord-pos-subcat-title">
                                  {sg.subName}
                                </div>
                              ) : null}
                              <div className="ord-pos-grid">
                                {sg.items.map((it) => {
                                  const hasVariants = it.variants?.length > 0;
                                  const isOutOfStock =
                                    it.inStock === false ||
                                    it.isAvailable === false ||
                                    (hasVariants
                                      ? it.variants.every(
                                          (v) =>
                                            v.inStock === false ||
                                            (typeof v.stock === "number" &&
                                              v.stock <= 0),
                                        )
                                      : typeof it.stock === "number" &&
                                        it.stock <= 0);

                                  return (
                                    <button
                                      key={it._id}
                                      type="button"
                                      disabled={isOutOfStock}
                                      className={`ord-pos-tile${
                                        isOutOfStock ? " is-out-of-stock" : ""
                                      }`}
                                      onClick={() => {
                                        if (!isOutOfStock)
                                          handlePickProduct(it._id);
                                      }}
                                    >
                                      {it.image && (
                                        <CachedImage
                                          src={it.image}
                                          alt={it.name}
                                          className="ord-pos-tile-img"
                                        />
                                      )}
                                      <div className="ord-pos-tile-info">
                                        <span className="ord-pos-tile-name">
                                          {it.name}
                                        </span>
                                        <span
                                          className={`ord-pos-tile-price${
                                            isOutOfStock ? " is-oos" : ""
                                          }`}
                                        >
                                          {isOutOfStock
                                            ? "Out of Stock"
                                            : hasVariants
                                              ? `${it.variants.length} Variants`
                                              : INR(it.price)}
                                        </span>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="ord-pos-right">
                <div className="ord-pos-cart-head">
                  <strong>Current Order</strong>
                  <span>{orderProducts.reduce((s, p) => s + p.quantity, 0)} items</span>
                </div>
                {orderProducts.length === 0 ? (
                  <div className="ord-pos-cart-empty">
                    Tap items on the left to add them to the bill.
                  </div>
                ) : (
                  <div className="ord-pos-cart-list">
                    {orderProducts.map((p, idx) => (
                      <div key={p.key || idx} className="ord-pos-cart-row">
                        <div className="ord-pos-cart-info">
                          <strong>{p.name}</strong>
                          {(p.selectedVariantName || p.variantName) && (
                            <span>{p.selectedVariantName || p.variantName}</span>
                          )}
                        </div>
                        <div className="ord-pos-cart-ctrl">
                          <button
                            type="button"
                            className="ord-qty-btn"
                            onClick={() => {
                              if (p.quantity <= 1) {
                                setPendingRemove({ idx, name: p.name });
                              } else {
                                updateQty(idx, -1);
                              }
                            }}
                          >
                            &minus;
                          </button>
                          <span>{p.quantity}</span>
                          <button
                            type="button"
                            className="ord-qty-btn"
                            onClick={() => updateQty(idx, 1)}
                          >
                            +
                          </button>
                        </div>
                        <div className="ord-pos-cart-amt">
                          {INR(p.unitPrice * p.quantity)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="ord-tip">
                  Tip: selecting the same variant again increases quantity.
                </div>
                <div className="ord-pos-cart-foot">
                  <div className="ord-sum-row" style={{ width: "100%" }}>
                    <span>Subtotal</span>
                    <strong>{INR(subtotal)}</strong>
                  </div>
                  <div className="ord-sum-row" style={{ width: "100%" }}>
                    <label className="ord-label">Discount</label>
                    <input
                      className="ord-input ord-input-sm"
                      name="discount"
                      type="text"
                      inputMode="decimal"
                      placeholder="0"
                      value={form.discount === 0 ? "" : form.discount}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="ord-sum-row" style={{ width: "100%" }}>
                    <label className="ord-label">Tax (%)</label>
                    <input
                      className="ord-input ord-input-sm"
                      name="taxPercent"
                      type="text"
                      inputMode="decimal"
                      placeholder="0"
                      value={form.taxPercent === 0 ? "" : form.taxPercent}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="ord-sum-row" style={{ width: "100%", fontWeight: 800 }}>
                    <span>Total</span>
                    <span>{INR(totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
          <>
          <div className="ord-row">
            <div className="ord-field">
              <label className="ord-label">Customer Name (Optional)</label>
              <input
                className="ord-input"
                name="customerName"
                value={form.customerName}
                onChange={handleChange}
                placeholder="Walk-in Customer"
              />
            </div>
            <div className="ord-field">
              <label className="ord-label">Customer Phone (Optional)</label>
              <input
                className="ord-input"
                name="customerPhone"
                value={form.customerPhone}
                onChange={handleChange}
                placeholder="Optional"
                inputMode="numeric"
              />
            </div>
          </div>

          <div className="ord-row">
            <div className="ord-field">
              <label className="ord-label">Payment Method</label>
              <div className="ord-pos-cats">
                {[
                  { id: "cash", label: "Cash" },
                  { id: "upi", label: "UPI" },
                  { id: "card", label: "Card" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`ord-cat-pill ${form.paymentMethod === m.id ? "active" : ""}`}
                    onClick={() => setForm((p) => ({ ...p, paymentMethod: m.id }))}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="ord-field">
              <label className="ord-label">Payment Status</label>
              <div className="ord-pos-cats">
                {[
                  { id: "paid", label: "Paid" },
                  { id: "pending", label: "Pending" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`ord-cat-pill ${form.paymentStatus === s.id ? "active" : ""}`}
                    onClick={() => setForm((p) => ({ ...p, paymentStatus: s.id }))}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {orderProducts.length > 0 && (
            <div className="ord-table-wrap">
              <table className="ord-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Variant</th>
                    <th className="ord-right">Price</th>
                    <th>Qty</th>
                    <th className="ord-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orderProducts.map((p, idx) => (
                    <tr key={p.key}>
                      <td>
                        <span className="ord-item-name">{p.name}</span>
                      </td>

                      <td>
                        {p.selectedVariantId ? (
                          <span className="ord-variant-pill">
                            {p.selectedVariantName}
                          </span>
                        ) : (
                          <span className="muted">Regular</span>
                        )}
                      </td>

                      <td className="ord-right">{INR(p.unitPrice)}</td>

                      <td>
                        <div className="ord-pos-cart-ctrl">
                          <button
                            type="button"
                            className="ord-qty-btn"
                            onClick={() => {
                              if (p.quantity <= 1) {
                                setPendingRemove({ idx, name: p.name });
                              } else {
                                updateQty(idx, -1);
                              }
                            }}
                          >
                            &minus;
                          </button>
                          <span>{p.quantity}</span>
                          <button
                            type="button"
                            className="ord-qty-btn"
                            onClick={() => updateQty(idx, 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td className="ord-right">
                        {INR(
                          Number(p.unitPrice || 0) * Number(p.quantity || 0),
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          </>
          )}

          {step === 2 && (
          <div className="ord-summary">
            <div className="ord-sum-row">
              <span>Subtotal</span>
              <span>{INR(subtotal)}</span>
            </div>

            <div className="ord-sum-row">
              <label className="ord-label">Discount</label>
              <input
                className="ord-input ord-input-sm"
                name="discount"
                type="number"
                value={form.discount}
                onChange={handleChange}
                min={0}
              />
            </div>

            <div className="ord-sum-row">
              <label className="ord-label">Tax (%)</label>
              <input
                className="ord-input ord-input-sm"
                name="taxPercent"
                type="number"
                value={form.taxPercent}
                onChange={handleChange}
                min={0}
              />
            </div>

            <div className="ord-sum-row ord-sum-total">
              <span>Total</span>
              <span>{INR(totalAmount)}</span>
            </div>

          </div>
          )}

          <div className="ord-modal-foot">
            {step === 1 ? (
              <>
                <button
                  type="button"
                  className="ord-btn"
                  onClick={close}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="ord-btn-primary"
                  onClick={() => {
                    if (!orderProducts.length) return showAlert("Add at least 1 item.");
                    setStep(2);
                  }}
                >
                  Next: Payment &rarr;
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="ord-btn"
                  onClick={() => setStep(1)}
                  disabled={saving}
                >
                  &larr; Back
                </button>
                <button
                  type="button"
                  className="ord-btn"
                  onClick={() => submitOrder(true)}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Place & Print (58mm)"}
                </button>
                <button type="submit" className="ord-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Create Order"}
                </button>
              </>
            )}
          </div>
        </form>

        {pendingRemove && (
          <div
            className="ord-mini-backdrop"
            onMouseDown={() => setPendingRemove(null)}
          >
            <div
              className="ord-mini-modal"
              onMouseDown={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="ord-mini-head">
                <div>
                  <div className="ord-mini-title">Remove Item</div>
                  <div className="muted ord-mini-sub">
                    Remove &ldquo;{pendingRemove.name}&rdquo; from the order?
                  </div>
                </div>
                <button
                  className="ord-x"
                  type="button"
                  onClick={() => setPendingRemove(null)}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
              <div className="ord-mini-body">
                <div className="ord-mini-actions">
                  <button
                    type="button"
                    className="ord-btn"
                    onClick={() => setPendingRemove(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ord-btn-primary"
                    onClick={() => {
                      removeLine(pendingRemove.idx);
                      setPendingRemove(null);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ✅ Variant popup (effortless UX) */}
        {variantPopupOpen && pending && (
          <div className="ord-mini-backdrop" onMouseDown={closeVariantPopup}>
            <div
              className="ord-mini-modal"
              onMouseDown={(e) => e.stopPropagation()}
              onKeyDown={onVariantPopupKeyDown}
              tabIndex={0}
              role="dialog"
              aria-modal="true"
            >
              <div className="ord-mini-head">
                <div>
                  <div className="ord-mini-title">Choose Variant</div>
                  <div className="ord-mini-sub">
                    {pending.name} • same variant adds quantity
                  </div>
                </div>

                <button
                  className="ord-x"
                  type="button"
                  onClick={closeVariantPopup}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              <div className="ord-mini-body">
                <select
                  className="ord-variant-select"
                  value={pending.selectedVariantId}
                  onChange={(e) =>
                    setPending((p) => ({
                      ...p,
                      selectedVariantId: e.target.value,
                    }))
                  }
                >
                  {pending.variants.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name} (₹{v.price})
                    </option>
                  ))}
                </select>

                <div className="ord-mini-actions">
                  <button
                    type="button"
                    className="ord-btn"
                    onClick={closeVariantPopup}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="ord-btn-primary"
                    onClick={confirmAddPendingVariant}
                  >
                    Add
                  </button>
                </div>

                <div className="muted ord-mini-hint">
                  Press <b>Enter</b> to add • <b>Esc</b> to close
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
