import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  memo,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import logoFallback from "../../assets/maitriPOS ICON 2.jpg";
import "./style.css";
import { Oval } from "react-loader-spinner";
import { getTheme, THEMES } from "./Theme";
import {
  Share2,
  Copy,
  Check,
  MessageCircle,
  Instagram,
  X,
  ExternalLink,
} from "lucide-react";

/* ────────────────────────────────────────────────────
   Inject all CSS variables + body theme-class
   Called once on mount — no flicker.
──────────────────────────────────────────────────── */
const applyTheme = (customTheme) => {
  const THEME = customTheme || getTheme();
  const r = document.documentElement;
  r.style.setProperty("--accent", THEME.accent);
  r.style.setProperty("--accent-dark", THEME.accentDark);
  r.style.setProperty("--page-bg", THEME.bg);
  r.style.setProperty("--card-bg", THEME.cardBg);
  r.style.setProperty("--card-border", THEME.cardBorder);
  r.style.setProperty("--tab-active-bg", THEME.tabActiveBg);
  r.style.setProperty("--tab-active-tx", THEME.tabActiveText);
  r.style.setProperty("--text-primary", THEME.textPrimary);
  r.style.setProperty("--text-secondary", THEME.textSecondary);
  r.style.setProperty("--header-bg", THEME.headerBg);
  r.style.setProperty("--search-bg", THEME.searchBg);

  // apply theme-class so CSS can do light/dark-specific rules
  document.body.classList.remove("theme-light", "theme-dark");
  if (THEME.themeClass) {
    document.body.classList.add(THEME.themeClass);
  }
};

/* ────────────────────────────────────────────────────
   Floating particle layer — emoji drifts down the page
──────────────────────────────────────────────────── */
const ParticleLayer = ({ activeTheme }) => {
  const THEME = activeTheme || getTheme();
  const emoji = THEME.particles;
  const count = Math.min(THEME.particleCount || 0, 20);
  if (!emoji || count === 0) return null;

  // generate once — stable between renders
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${4 + Math.random() * 92}%`,
        size: `${14 + Math.random() * 14}px`,
        dur: `${7 + Math.random() * 9}s`,
        delay: `${Math.random() * 14}s`,
      })),
    [],
  );

  return (
    <div className="particle-layer" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: p.left,
            fontSize: p.size,
            "--fall-dur": p.dur,
            "--fall-delay": p.delay,
          }}
        >
          {emoji}
        </span>
      ))}
    </div>
  );
};

/* ────────────────────────────────────────────────────
   Helpers
──────────────────────────────────────────────────── */
const minPrice = (item) =>
  item.price ||
  (item.variants?.length ? Math.min(...item.variants.map((v) => v.price)) : 0);

const VegDot = () => (
  <span className="dot-veg" title="Vegetarian">
    <span className="dot-veg__circle" />
  </span>
);

/* ────────────────────────────────────────────────────
   Festival Banner
──────────────────────────────────────────────────── */
const FestivalBanner = ({ activeTheme }) => {
  const THEME = activeTheme || getTheme();
  const b = THEME.banner;
  if (!b?.show) return null;
  return (
    <div className="fest-banner" style={{ background: b.bg }}>
      <span className="fest-banner__emoji">{b.emoji}</span>
      <div className="fest-banner__text">
        <strong style={{ color: b.textColor }}>{b.line1}</strong>
        <span style={{ color: b.subtextColor }}>{b.line2}</span>
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════
   PRODUCT CARD
════════════════════════════════════════════════════ */
const ProductCard = memo(({ item, onOpen, index = 0 }) => {
  const isOOS = !item.isAvailable;
  const price = minPrice(item);
  const hasV = item.variants?.length > 0;

  return (
    <article
      className={`card card--enter${isOOS ? " card--oos" : ""}`}
      style={{ animationDelay: `${index * 0.055}s` }}
      onClick={() => !isOOS && onOpen(item)}
      role={!isOOS ? "button" : undefined}
      tabIndex={!isOOS ? 0 : undefined}
      onKeyDown={(e) => e.key === "Enter" && !isOOS && onOpen(item)}
    >
      {/* thumbnail */}
      <div className="card__thumb">
        <img
          src={item.image || logoFallback}
          alt={item.name}
          loading="lazy"
          onError={(e) => {
            e.target.src = logoFallback;
          }}
        />
        {isOOS && <div className="card__oos-film">Sold Out</div>}
        {item.tags?.[0] && !isOOS && (
          <span className="card__tag">#{item.tags[0].replace(/\s+/g, "")}</span>
        )}
      </div>

      {/* body */}
      <div className="card__body">
        <div className="card__dot-row">
          <VegDot />
        </div>
        <h4 className="card__name">{item.name}</h4>
        <div className="card__foot">
          <span className="card__price">
            ₹{price}
            {hasV && <small>+</small>}
          </span>
          {!isOOS ? (
            <button
              className="card__btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(item);
              }}
            >
              View
            </button>
          ) : (
            <span className="card__sold">Unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
});

/* ════════════════════════════════════════════════════
   ITEM DETAIL SHEET
════════════════════════════════════════════════════ */
const ItemSheet = ({ item, onClose }) => {
  const [sel, setSel] = useState(item.variants?.[0] || null);
  const price = sel?.price ?? item.price ?? null;

  /* lock body scroll */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const [dragY, setDragY] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const touchStartY = useRef(0);
  const sheetRef = useRef(null);

  const triggerClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 260);
  }, [isClosing, onClose]);

  const handleTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    const delta = Math.max(0, e.touches[0].clientY - touchStartY.current);
    setDragY(delta);
  };

  const handleTouchEnd = () => {
    const sheetHeight = sheetRef.current?.offsetHeight || 400;
    if (dragY > sheetHeight * 0.5) {
      triggerClose();
    } else {
      setDragY(0);
    }
  };

  return createPortal(
    <div
      className={`sheet-mask ${isClosing ? "sheet-mask--closing" : ""}`}
      onClick={triggerClose}
      onTouchStart={(e) => {
        if (e.target === e.currentTarget) triggerClose();
      }}
      onWheel={(e) => {
        if (e.target === e.currentTarget) triggerClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <div
        ref={sheetRef}
        className={`sheet ${isClosing && dragY === 0 ? "sheet--closing" : ""}`}
        onClick={(e) => e.stopPropagation()}
        style={
          isClosing && dragY > 0
            ? {
                transform: "translateY(100%)",
                transition: "transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)",
                animation: "none",
              }
            : dragY > 0
              ? {
                  transform: `translateY(${dragY}px)`,
                  transition: "none",
                  animation: "none",
                }
              : undefined
        }
      >
        {/* drag handle (mobile only) */}
        <div
          className="sheet__handle"
          style={{ touchAction: "none" }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          role="slider"
          aria-label="Drag down to close drawer"
        />

        {/* hero image */}
        <div className="sheet__hero">
          <img
            src={item.image || logoFallback}
            alt={item.name}
            onError={(e) => {
              e.target.src = logoFallback;
            }}
          />
          <button
            className="sheet__x"
            onClick={triggerClose}
            aria-label="Close"
          >
            ✕
          </button>
          {!item.isAvailable && (
            <div className="sheet__oos-film">Currently Unavailable</div>
          )}
        </div>

        {/* content */}
        <div className="sheet__body">
          {/* title + price */}
          <div className="sheet__title-row">
            <div className="sheet__title-left">
              <VegDot />
              <h2 className="sheet__title">{item.name}</h2>
            </div>
            {price != null && <span className="sheet__price">₹{price}</span>}
          </div>

          <p className="sheet__desc">{item.description}</p>

          {/* tags */}
          {item.tags?.length > 0 && (
            <div className="sheet__tags">
              {item.tags.map((t, i) => (
                <span key={i} className="sheet__tag-pill">
                  #{t.replace(/\s+/g, "")}
                </span>
              ))}
            </div>
          )}

          {/* variants table */}
          {item.variants?.length > 0 && (
            <div className="sheet__variants">
              <p className="sheet__variants-label">Available sizes & prices</p>
              <table className="variant-table">
                <thead>
                  <tr>
                    <th>Size / Quantity</th>
                    <th>Price</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {item.variants.map((v) => (
                    <tr key={v._id}>
                      <td className="variant-table__size">{v.name}</td>
                      <td className="variant-table__price">₹{v.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

/* ════════════════════════════════════════════════════
   MAIN PAGE
════════════════════════════════════════════════════ */
const PublicStore = ({ slug }) => {
  const [storeData, setStoreData] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTheme, setActiveTheme] = useState(getTheme());
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const categoryRefs = useRef({});

  /* fetch */
  const fetchStore = useCallback(async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const refParam = urlParams.get("ref");
      const queryStr = refParam ? `?ref=${encodeURIComponent(refParam)}` : "";

      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/public/store/${slug}${queryStr}`,
      );
      if (!res.ok) throw new Error();
      const json = await res.json();
      const store = json.data.store;

      // Check if store slug has changed while customer used an old link with ref
      if (store.slug && store.slug !== slug) {
        const host = window.location.hostname;
        const parts = host.split(".");
        let newHost = host;
        if (parts.length > 2) {
          // e.g. oldslug.maitripos.com -> newslug.maitripos.com
          parts[0] = store.slug;
          newHost = parts.join(".");
        } else if (host.endsWith(".localhost")) {
          parts[0] = store.slug;
          newHost = parts.join(".");
        }

        // Redirect to new subdomain without keeping the ref in address bar once resolved
        const newUrl = `${window.location.protocol}//${newHost}${window.location.port ? `:${window.location.port}` : ""
          }${window.location.pathname}`;

        // Seamless redirection to current slug without breaking
        window.location.replace(newUrl);
        return;
      }

      // If we are already on the proper slug and ?ref was in the URL, clean it from the address bar
      if (refParam && window.history && window.history.replaceState) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("ref");
        window.history.replaceState(
          window.history.state,
          "",
          cleanUrl.pathname + (cleanUrl.search ? cleanUrl.search : "") + cleanUrl.hash,
        );
      }

      const storeThemeKey = store.theme;
      let loadedTheme = getTheme(); // Default theme

      if (storeThemeKey && THEMES[storeThemeKey]) {
        loadedTheme =
          typeof THEMES[storeThemeKey] === "function"
            ? THEMES[storeThemeKey]()
            : THEMES[storeThemeKey];
      }

      setActiveTheme(loadedTheme);
      applyTheme(loadedTheme);

      setStoreData(json.data);
      if (json.data.categories?.length > 0)
        setActiveTab(json.data.categories[0]._id);
    } catch {
      setError("Store not found");
    }
  }, [slug]);

  /* apply theme + viewport meta on first mount */
  useEffect(() => {
    let vp = document.querySelector("meta[name='viewport']");
    if (!vp) {
      vp = document.createElement("meta");
      vp.name = "viewport";
      document.head.appendChild(vp);
    }
    vp.content = "width=device-width, initial-scale=1, viewport-fit=cover";

    fetchStore();

    return () => {
      document.body.classList.remove("theme-light", "theme-dark");
    };
  }, [fetchStore]);

  /* Escape key closes sheet */
  useEffect(() => {
    const h = (e) => e.key === "Escape" && setSelectedItem(null);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* scroll spy — update active tab */
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const offset = window.innerWidth >= 768 ? 170 : 150;
          const y = window.scrollY + offset;
          let cur = null;
          Object.entries(categoryRefs.current).forEach(([id, el]) => {
            if (el && el.offsetTop <= y) cur = id;
          });
          if (cur) setActiveTab((prev) => (prev !== cur ? cur : prev));
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [storeData]);

  /* browser tab title + favicon */
  useEffect(() => {
    if (!storeData) return;
    const { store } = storeData;

    document.title = store.name ? `${store.name} — Menu` : "Menu";

    if (store.logo) {
      document
        .querySelectorAll("link[rel~='icon'], link[rel='apple-touch-icon']")
        .forEach((el) => el.remove());

      const fav = document.createElement("link");
      fav.rel = "icon";
      fav.type = "image/png";
      fav.href = store.logo;
      document.head.appendChild(fav);

      const apple = document.createElement("link");
      apple.rel = "apple-touch-icon";
      apple.href = store.logo;
      document.head.appendChild(apple);
    }

    return () => {
      document.title = "MaitriPOS";
    };
  }, [storeData]);

  /* filtered categories for search */
  const filtered = useMemo(() => {
    if (!storeData) return [];
    if (!searchQuery) return storeData.categories;
    const q = searchQuery.toLowerCase();
    return storeData.categories
      .map((cat) => ({
        ...cat,
        subCategories: cat.subCategories
          .map((sub) => ({
            ...sub,
            items: sub.items.filter(
              (i) =>
                i.name.toLowerCase().includes(q) ||
                i.description?.toLowerCase().includes(q) ||
                i.tags?.some((t) => t.toLowerCase().includes(q)),
            ),
          }))
          .filter((sub) => sub.items.length > 0),
      }))
      .filter((cat) => cat.subCategories.length > 0);
  }, [storeData, searchQuery]);

  const shareUrl = useMemo(() => {
    if (!storeData?.store) return "";
    const url = new URL(window.location.href);
    if (storeData.store.storeRef) {
      url.searchParams.set("ref", storeData.store.storeRef);
    }
    return url.toString();
  }, [storeData?.store?.storeRef]);

  /* ── states ── */
  if (error)
    return (
      <div className="state-screen">
        <span className="state-screen__icon">🔍</span>
        <h2>Store not found</h2>
        <p>The link may be wrong or the store is offline.</p>
      </div>
    );

  if (!storeData)
    return (
      <div className="state-screen">
        <Oval
          color={activeTheme.accent}
          secondaryColor={activeTheme.cardBorder}
          strokeWidth={3}
          width={44}
          height={44}
        />
      </div>
    );

  const { store } = storeData;

  const handleShareClick = async () => {
    const sharePayload = {
      title: store.name,
      text: `View online menu of ${store.name} on MaitriPOS!`,
      url: shareUrl,
    };

    // If native Web Share API is supported and can share, trigger system sheet
    // (This shows the user's installed apps: WhatsApp, Instagram, Telegram, Messages, etc.)
    if (navigator.share && navigator.canShare && navigator.canShare(sharePayload)) {
      try {
        await navigator.share(sharePayload);
        return;
      } catch (err) {
        if (err.name !== "AbortError") {
          setShareModalOpen(true);
        }
      }
    } else {
      setShareModalOpen(true);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback copy
      const input = document.createElement("input");
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="ps-page">
      {/* floating particles */}
      <ParticleLayer activeTheme={activeTheme} />

      {/* festival banner */}
      <FestivalBanner activeTheme={activeTheme} />

      {/* header */}
      <header className="ps-header">
        <div className="ps-header__row">
          <img
            src={store.logo || logoFallback}
            alt={store.name}
            className="ps-header__logo"
            onError={(e) => {
              e.target.src = logoFallback;
            }}
          />
          <div className="ps-header__meta">
            <div className="ps-header__title-row">
              <h1 className="ps-header__name">{store.name}</h1>
              <button
                type="button"
                className="ps-share-btn"
                onClick={handleShareClick}
                title="Share store"
                aria-label="Share store"
              >
                <Share2 size={16} />
                <span>Share</span>
              </button>
            </div>
            {store.address && (
              <p className="ps-header__address">📍 {store.address}</p>
            )}
            {store.license?.licenseType && store.license?.licenseNumber && (
              <p className="ps-header__address">
                {store.license.licenseType}: {store.license.licenseNumber}
              </p>
            )}
            <div className="ps-header__chips">
              <a href={`tel:${store.contact.phone}`} className="chip">
                📞 Call
              </a>
              <a href={`mailto:${store.contact.email}`} className="chip">
                ✉️ Email
              </a>
              {store.isOnline && (
                <span className="chip chip--live">● Open</span>
              )}
            </div>
          </div>
        </div>

        {/* search */}
        <div className="ps-search">
          <span className="ps-search__ico">🔍</span>
          <input
            type="search"
            placeholder={
              activeTheme.banner?.show
                ? `Search ${store.name}...`
                : "Search anything..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="ps-search__clr"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </header>

      {/* category tabs */}
      <nav className="ps-tabs" role="navigation" aria-label="Categories">
        {filtered.map((c) => (
          <button
            key={c._id}
            className={`ps-tab${activeTab === c._id ? " ps-tab--on" : ""}`}
            onClick={() => {
              setActiveTab(c._id);
              const el = categoryRefs.current[c._id];
              if (el) {
                const offset = window.innerWidth >= 768 ? 155 : 125;
                window.scrollTo({
                  top: el.offsetTop - offset,
                  behavior: "smooth",
                });
              }
            }}
          >
            {c.name}
          </button>
        ))}
      </nav>

      {/* menu */}
      <main className="ps-menu">
        {filtered.length === 0 ? (
          <div className="state-empty">
            <span>🔍</span>
            <h3>Nothing found</h3>
            <p>Try a different keyword</p>
            <button onClick={() => setSearchQuery("")}>Clear search</button>
          </div>
        ) : (
          filtered.map((cat) => (
            <section
              key={cat._id}
              ref={(el) => (categoryRefs.current[cat._id] = el)}
              className="ps-section"
            >
              <h2 className="ps-section__title">{cat.name}</h2>

              {cat.subCategories.map((sub) => (
                <div key={sub._id} className="ps-sub">
                  {sub.name !== cat.name && (
                    <h3 className="ps-sub__title">{sub.name}</h3>
                  )}
                  <div className="ps-grid">
                    {sub.items.map((item, idx) => (
                      <ProductCard
                        key={item._id}
                        item={item}
                        onOpen={setSelectedItem}
                        index={idx}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))
        )}
      </main>

      {/* footer */}
      <footer className="ps-footer">
        <p>
          Powered by{" "}
          <a href="https://maitripos.com" target="_blank" rel="noreferrer">
            MaitriPOS
          </a>
        </p>
      </footer>

      {/* item detail sheet */}
      {selectedItem && (
        <ItemSheet item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}

      {/* Share Store Modal (Fallback for Desktop or unsupported devices) */}
      {shareModalOpen && (
        <div
          className="ps-share-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target.classList.contains("ps-share-backdrop")) {
              setShareModalOpen(false);
            }
          }}
        >
          <div className="ps-share-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ps-share-header">
              <h3>Share Store</h3>
              <button
                type="button"
                className="ps-share-close"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="ps-share-desc">
              Share this link with your customers:
            </p>

            <div className="ps-share-url-box">
              <span className="ps-share-url-text">{shareUrl}</span>
              <button
                type="button"
                className={`ps-share-copy-btn ${copied ? "copied" : ""}`}
                onClick={copyToClipboard}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? "Copied!" : "Copy"}</span>
              </button>
            </div>

            <div className="ps-share-grid">
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `Check out ${store.name} menu online: ${shareUrl}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ps-share-option whatsapp"
              >
                <div className="ps-share-opt-icon">
                  <MessageCircle size={22} />
                </div>
                <span>WhatsApp</span>
              </a>

              <a
                href={`https://www.instagram.com/`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  copyToClipboard();
                }}
                className="ps-share-option instagram"
              >
                <div className="ps-share-opt-icon">
                  <Instagram size={22} />
                </div>
                <span>Instagram (Copy)</span>
              </a>

              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                  `Order from ${store.name} online:`,
                )}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ps-share-option twitter"
              >
                <div className="ps-share-opt-icon">
                  <ExternalLink size={20} />
                </div>
                <span>X / Twitter</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicStore;
