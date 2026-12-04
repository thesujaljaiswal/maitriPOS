// OrdersPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CreateOrderModal from "./CreateOrderModal";
import "./style.css";
import NavbarLayout from "../navbar/Navbar";
import Footer from "../footer/Footer";

const INR = (n = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

const getLocalYMD = (d = new Date()) => {
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function CustomDatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = React.useRef(null);

  const initialDate = useMemo(() => {
    if (value) {
      const [y, m, d] = value.split("-").map(Number);
      if (y && m && d) return new Date(y, m - 1, d);
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (open) {
      setViewYear(initialDate.getFullYear());
      setViewMonth(initialDate.getMonth());
    }
  }, [open, initialDate]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const displayLabel = useMemo(() => {
    if (!value) return "Select Date";
    const [y, m, d] = value.split("-");
    return `${d} - ${m} - ${y}`;
  }, [value]);

  const days = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const cells = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({
        day: prevMonthDays - i,
        ymd: getLocalYMD(new Date(viewYear, viewMonth - 1, prevMonthDays - i)),
        outside: true,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        ymd: getLocalYMD(new Date(viewYear, viewMonth, d)),
        outside: false,
      });
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        day: d,
        ymd: getLocalYMD(new Date(viewYear, viewMonth + 1, d)),
        outside: true,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const todayYMD = useMemo(() => getLocalYMD(new Date()), []);
  const now = useMemo(() => new Date(), []);
  const isAtMaxMonth =
    viewYear > now.getFullYear() ||
    (viewYear === now.getFullYear() && viewMonth >= now.getMonth());

  const nextMonth = () => {
    if (isAtMaxMonth) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="ord-cal-wrap" ref={wrapRef}>
      <button
        type="button"
        className="ord-date-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-label="Filter orders by date"
      >
        <span>{displayLabel}</span>
        <span className="ord-cal-icon" aria-hidden="true">
          📅
        </span>
      </button>

      {open && (
        <div className="ord-cal-popover">
          <div className="ord-cal-head">
            <span className="ord-cal-month">
              {MONTHS[viewMonth]}, {viewYear}
            </span>
            <div className="ord-cal-nav">
              <button type="button" onClick={prevMonth} aria-label="Previous month">
                ‹
              </button>
              <button
                type="button"
                onClick={nextMonth}
                disabled={isAtMaxMonth}
                aria-label="Next month"
              >
                ›
              </button>
            </div>
          </div>

          <div className="ord-cal-weekdays">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="ord-cal-grid">
            {days.map((c) => {
              const isSelected = value === c.ymd;
              const isFuture = c.ymd > todayYMD;
              return (
                <button
                  key={c.ymd}
                  type="button"
                  disabled={isFuture}
                  className={`ord-cal-day${c.outside ? " is-outside" : ""}${
                    isSelected ? " is-selected" : ""
                  }${isFuture ? " is-disabled" : ""}`}
                  onClick={() => {
                    if (isFuture) return;
                    onChange(c.ymd);
                    setOpen(false);
                  }}
                >
                  {c.day}
                </button>
              );
            })}
          </div>

          <div className="ord-cal-foot">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(getLocalYMD(new Date()));
                setOpen(false);
              }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const PAGE_SIZE = 10;

export default function OrdersPage() {
  const navigate = useNavigate();
  const api = useMemo(() => import.meta.env.VITE_API_BASE_URL, []);

  const [loading, setLoading] = useState(true);
  const [storeId, setStoreId] = useState("");
  const [orders, setOrders] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isPlanBlocked, setIsPlanBlocked] = useState(false);
  const [updatingPaymentId, setUpdatingPaymentId] = useState("");
  const [toast, setToast] = useState("");
  const todayYMD = useMemo(() => getLocalYMD(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(() => getLocalYMD(new Date()));
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadMoreRef = React.useRef(null);

  const flash = (m) => {
    setToast(m);
    window.clearTimeout(flash._t);
    flash._t = window.setTimeout(() => setToast(""), 2200);
  };

  const statusWeight = {
    accepted: 1,
    packed: 2,
    shipped: 3,
    delivered: 4,
    cancelled: 0,
  };

  const fetchMyStore = async () => {
    const res = await fetch(`${api}/store/me`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));
    const store = data?.data?.[0] || data?.data;
    if (!store?._id) throw new Error(data?.message || "Store not found.");
    return store._id;
  };

  const fetchOrders = async (sid) => {
    const res = await fetch(`${api}/order/store/${sid}`, {
      credentials: "include",
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 403) {
      setIsPlanBlocked(true);
      setErrorMsg(
        data?.message || "Access denied. Upgrade plan or check store.",
      );
      alert(data?.message || "Access denied.");
      navigate("/");
      return;
    }

    if (res.ok && data?.success)
      setOrders(Array.isArray(data.data) ? data.data : []);
    else setErrorMsg(data?.message || "Failed to load orders");
  };

  // ✅ Status update with rule:
  // pending payment => cannot deliver
  const handleUpdateStatus = async (
    orderId,
    currentStatus,
    newStatus,
    paymentStatus,
  ) => {
    if (currentStatus === "delivered" || currentStatus === "cancelled") return;

    // ✅ HARD RULE: cannot deliver unless paid
    if (newStatus === "delivered" && paymentStatus !== "paid") {
      flash("Mark payment as PAID before delivering.");
      return;
    }

    if (
      statusWeight[newStatus] < statusWeight[currentStatus] &&
      newStatus !== "cancelled"
    ) {
      alert("Cannot move order to a previous stage.");
      return;
    }

    if (newStatus === "cancelled") {
      if (!window.confirm("Confirm CANCEL? This cannot be undone.")) return;
    }

    if (newStatus === "delivered") {
      if (!window.confirm("Mark as DELIVERED? This locks the order.")) return;
    }

    try {
      const res = await fetch(`${api}/order/${orderId}/status`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.success) {
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId ? { ...o, status: newStatus } : o,
          ),
        );
        return;
      }

      alert(data?.message || "Status update failed.");
    } catch {
      alert("Status update failed.");
    }
  };

  // ✅ toggle payment status (pending <-> paid)
  const handleTogglePayment = async (
    orderId,
    currentPaymentStatus,
    isCancelled,
  ) => {
    if (!orderId) return;
    if (isCancelled) return;

    const nextStatus = currentPaymentStatus === "paid" ? "pending" : "paid";

    setUpdatingPaymentId(orderId);
    try {
      const res = await fetch(`${api}/order/${orderId}/payment`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: nextStatus }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.success) {
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId
              ? {
                  ...o,
                  payment: {
                    ...(o.payment || {}),
                    paymentStatus: nextStatus,
                  },
                }
              : o,
          ),
        );

        if (nextStatus === "paid")
          flash("Payment marked as PAID. You can deliver now.");
        return;
      }

      alert(data?.message || "Payment update failed.");
    } catch {
      alert("Payment update failed.");
    } finally {
      setUpdatingPaymentId("");
    }
  };

  const refresh = async () => {
    setLoading(true);
    setErrorMsg("");
    setIsPlanBlocked(false);
    try {
      const sid = await fetchMyStore();
      setStoreId(sid);
      await fetchOrders(sid);
    } catch (e) {
      setErrorMsg(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredOrders = useMemo(() => {
    const list = !selectedDate
      ? orders
      : orders.filter((o) => {
          const raw = o.createdAt || o.orderDate || o.date;
          if (!raw) return false;
          return getLocalYMD(raw) === selectedDate;
        });

    return [...list].sort((a, b) => {
      const da = new Date(a.createdAt || a.orderDate || a.date || 0).getTime();
      const db = new Date(b.createdAt || b.orderDate || b.date || 0).getTime();
      return db - da;
    });
  }, [orders, selectedDate]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedDate, orders.length]);

  const visibleOrders = useMemo(
    () => filteredOrders.slice(0, visibleCount),
    [filteredOrders, visibleCount],
  );

  const hasMore = visibleCount < filteredOrders.length;

  useEffect(() => {
    if (!hasMore) return;
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(filteredOrders.length, c + PAGE_SIZE));
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, filteredOrders.length]);

  const groupedByDate = useMemo(() => {
    const groups = [];
    const map = new Map();
    for (const o of visibleOrders) {
      const raw = o.createdAt || o.orderDate || o.date;
      const ymd = raw ? getLocalYMD(raw) : "unknown";
      if (!map.has(ymd)) {
        const group = { ymd, items: [] };
        map.set(ymd, group);
        groups.push(group);
      }
      map.get(ymd).items.push(o);
    }
    return groups;
  }, [visibleOrders]);

  const formatDateHeading = (ymd) => {
    if (!ymd || ymd === "unknown") return "Other";
    const [y, m, d] = ymd.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const label = dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    if (ymd === todayYMD) return `Today • ${label}`;
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    if (ymd === getLocalYMD(yest)) return `Yesterday • ${label}`;
    return label;
  };

  return (
    <>
      <NavbarLayout />

      <div className="ord-page">
        <div className="ord-header">
          <div>
            <h1 className="ord-title">Orders</h1>
            <p className="ord-subtitle">Fulfillment dashboard.</p>
            {errorMsg ? <div className="ord-error">{errorMsg}</div> : null}
            {toast ? (
              <div className="ord-alert is-success" style={{ marginTop: 10 }}>
                {toast}
              </div>
            ) : null}
          </div>

          <div className="ord-actions">
            <button className="ord-btn" onClick={refresh}>
              Refresh
            </button>
            <button
              className="ord-btn-primary"
              onClick={() => setIsModalOpen(true)}
              disabled={isPlanBlocked}
            >
              + New Order
            </button>
          </div>
        </div>

        <div className="ord-filter-bar">
          <div className="ord-filter-left">
            <CustomDatePicker
              value={selectedDate}
              onChange={(val) => {
                setSelectedDate(val);
              }}
            />
            {selectedDate !== todayYMD && (
              <button
                type="button"
                className="ord-filter-chip"
                onClick={() => {
                  setSelectedDate(todayYMD);
                }}
              >
                Today
              </button>
            )}
            {selectedDate !== "" && (
              <button
                type="button"
                className="ord-filter-chip"
                onClick={() => {
                  setSelectedDate("");
                }}
              >
                All Dates
              </button>
            )}
          </div>
          <div className="ord-filter-count">
            {filteredOrders.length}{" "}
            {filteredOrders.length === 1 ? "order" : "orders"}
          </div>
        </div>

        {loading ? (
          <div className="ord-loading">Loading...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="ord-empty">
            No orders found{selectedDate ? ` for ${selectedDate}` : ""}.
          </div>
        ) : (
          <>
            {groupedByDate.map((group) => (
              <div key={group.ymd} className="ord-date-group">
                <div className="ord-date-heading">
                  <span>{formatDateHeading(group.ymd)}</span>
                  <span className="ord-date-group-count">
                    {group.items.length}
                  </span>
                </div>
                <div className="ord-grid">
                  {group.items.map((o) => {
              const isLocked =
                o.status === "delivered" || o.status === "cancelled";

              const custName = o.customer?.name?.trim() || "Walk-in";
              const custPhone = o.customer?.phone?.trim() || "";
              const paymentStatus = o.payment?.paymentStatus || "pending";

              const deliveredDisabled = paymentStatus !== "paid";

              return (
                <div key={o._id} className="ord-card-v2">
                  <div className="ord-card-v2-header">
                    <div className="ord-id-badge">#{o.orderId}</div>

                    <div className="ord-chip-row">
                      <div className={`ord-status-chip ${o.status}`}>
                        {o.status}
                      </div>

                      <button
                        type="button"
                        className={`ord-pay-chip ${paymentStatus}`}
                        disabled={
                          o.status === "cancelled" ||
                          updatingPaymentId === o._id ||
                          o.status === "delivered"
                        }
                        onClick={() =>
                          handleTogglePayment(
                            o._id,
                            paymentStatus,
                            o.status === "cancelled",
                          )
                        }
                        title={
                          o.status === "cancelled"
                            ? "Cancelled orders cannot change payment"
                            : o.status === "delivered"
                              ? "Delivered orders cannot change payment"
                              : "Click to toggle payment status"
                        }
                      >
                        {updatingPaymentId === o._id
                          ? "Updating..."
                          : paymentStatus}
                      </button>
                    </div>
                  </div>

                  <div className="ord-card-v2-content">
                    <div className="ord-customer-sect">
                      <div className="ord-avatar">{custName?.[0] || "C"}</div>
                      <div>
                        <div className="ord-cust-name">{custName}</div>
                        <div className="ord-cust-phone">{custPhone}</div>
                      </div>
                    </div>

                    <div className="ord-items-preview">
                      {o.products?.slice(0, 2).map((p, i) => (
                        <div key={i} className="ord-item-row">
                          <div className="ord-item-info">
                            <span className="ord-item-title">
                              {p.quantity}x {p.name}
                            </span>
                            <span className="ord-variant-pill">
                              {p.variantName || "Regular"}
                            </span>
                          </div>

                          <span className="ord-item-price">
                            {INR(
                              Number(p.price || 0) * Number(p.quantity || 0),
                            )}
                          </span>
                        </div>
                      ))}

                      {o.products?.length > 2 && (
                        <div className="ord-more-items">
                          +{o.products.length - 2} more items
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="ord-card-v2-footer">
                    <div className="ord-total-box">
                      <span className="label">Total Amount</span>
                      <span className="value">{INR(o.totalAmount)}</span>
                    </div>

                    <div className="ord-actions-v2">
                      <button
                        className="ord-view-link"
                        onClick={() => navigate(`/orders/${o._id}`)}
                      >
                        View Details
                      </button>

                      <select
                        className="ord-status-dropdown"
                        value={o.status}
                        disabled={isLocked}
                        onChange={(e) =>
                          handleUpdateStatus(
                            o._id,
                            o.status,
                            e.target.value,
                            paymentStatus,
                          )
                        }
                        title={
                          deliveredDisabled
                            ? "To deliver, first mark payment as PAID"
                            : "Update fulfillment status"
                        }
                      >
                        <option value="accepted">Accept</option>
                        <option value="packed">Pack</option>
                        <option value="shipped">Ship</option>

                        {/* ✅ disable delivered until paid */}
                        <option value="delivered" disabled={deliveredDisabled}>
                          {deliveredDisabled
                            ? "Deliver (Paid required)"
                            : "Deliver"}
                        </option>

                        <option value="cancelled">Cancel</option>
                      </select>

                      {/* ✅ small hint when pending */}
                      {!isLocked && deliveredDisabled ? (
                        <div className="muted" style={{ fontSize: 12 }}>
                          Pay first to deliver
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
                  );
                  })}
                </div>
              </div>
            ))}

            {hasMore && (
              <div ref={loadMoreRef} className="ord-infinite-sentinel">
                <button
                  type="button"
                  className="ord-btn"
                  onClick={() =>
                    setVisibleCount((c) =>
                      Math.min(filteredOrders.length, c + PAGE_SIZE),
                    )
                  }
                >
                  Load more orders ({filteredOrders.length - visibleCount} left)
                </button>
              </div>
            )}
          </>
        )}

        <CreateOrderModal
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          storeId={storeId}
          onCreated={refresh}
        />
      </div>
      <Footer />
    </>
  );
}
