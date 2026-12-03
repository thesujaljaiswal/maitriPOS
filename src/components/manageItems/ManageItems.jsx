import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./style.css";
import NavbarLayout from "../navbar/Navbar";
import { Oval } from "react-loader-spinner";
import fallbackImg from "../../assets/maitriPOS ICON 2.jpg";
import Footer from "../footer/Footer";

const compressImageToWebp = (file, maxDimension = 1200, quality = 0.85) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Failed to compress image"));
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, "") || "item-image";
          resolve(new File([blob], `${baseName}.webp`, { type: "image/webp" }));
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image"));
    };

    img.src = objectUrl;
  });

const ManageItems = () => {
  const navigate = useNavigate();
  const [storeId, setStoreId] = useState(null);
  const ITEMS_PER_PAGE = 10;
  const [items, setItems] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [filterCategories, setFilterCategories] = useState([]);
  const [filterSubCategories, setFilterSubCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState("category");
  const [draftCategories, setDraftCategories] = useState([]);
  const [draftSubCategories, setDraftSubCategories] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [availableSubs, setAvailableSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    subCategory: "",
    tags: "",
    isAvailable: true,
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [variants, setVariants] = useState([]);

  const showMsg = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3000);
  };

  const fetchItems = async (
    id,
    pageNum = currentPage,
    catIds = filterCategories,
    subCatIds = filterSubCategories,
    query = searchQuery
  ) => {
    const params = new URLSearchParams({
      page: String(pageNum),
      limit: String(ITEMS_PER_PAGE),
    });
    if (catIds?.length) params.set("category", catIds.join(","));
    if (subCatIds?.length) params.set("subCategory", subCatIds.join(","));
    if (query && query.trim()) params.set("search", query.trim());

    const res = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/item/${id}?${params.toString()}`,
      { credentials: "include" }
    );
    const data = await res.json();
    const payload = data.data;
    if (Array.isArray(payload)) {
      setItems(payload);
      setTotalItems(payload.length);
      setTotalPages(1);
      setCurrentPage(1);
    } else if (payload) {
      setItems(payload.items || []);
      setTotalItems(payload.totalItems ?? 0);
      setTotalPages(payload.totalPages ?? 1);
      setCurrentPage(payload.currentPage ?? pageNum);
    }
  };

  useEffect(() => {
    if (!storeId) return;
    const timer = setTimeout(() => {
      fetchItems(storeId, 1, filterCategories, filterSubCategories, searchQuery);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const openFilterModal = () => {
    setDraftCategories(filterCategories);
    setDraftSubCategories(filterSubCategories);
    setActiveFilterTab("category");
    setIsFilterModalOpen(true);
  };

  const toggleDraftCategory = (catId) => {
    setDraftCategories((prev) => {
      const next = prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : [...prev, catId];
      if (next.length > 0) {
        const validSubIds = new Set(
          categories
            .filter((c) => next.includes(c._id))
            .flatMap((c) => (c.subcategories || []).map((s) => s._id))
        );
        setDraftSubCategories((subs) => subs.filter((id) => validSubIds.has(id)));
      }
      return next;
    });
  };

  const toggleDraftSubCategory = (subId) => {
    setDraftSubCategories((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    );
  };

  const handleApplyFilter = async () => {
    setFilterCategories(draftCategories);
    setFilterSubCategories(draftSubCategories);
    setIsFilterModalOpen(false);
    if (!storeId) return;
    setActionLoading(true);
    try {
      await fetchItems(storeId, 1, draftCategories, draftSubCategories, searchQuery);
    } catch {
      showMsg("Failed to filter items", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleClearFilter = async () => {
    setDraftCategories([]);
    setDraftSubCategories([]);
    setFilterCategories([]);
    setFilterSubCategories([]);
    setIsFilterModalOpen(false);
    if (!storeId) return;
    setActionLoading(true);
    try {
      await fetchItems(storeId, 1, [], [], searchQuery);
    } catch {
      showMsg("Failed to clear filters", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const availableFilterSubCategories = (
    draftCategories.length > 0
      ? categories.filter((c) => draftCategories.includes(c._id))
      : categories
  ).flatMap((c) => c.subcategories || []);

  const activeFilterCount = filterCategories.length + filterSubCategories.length;

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    if (openMenuId) {
      document.addEventListener("click", closeMenu);
    }
    return () => document.removeEventListener("click", closeMenu);
  }, [openMenuId]);

  const openEditModal = (item) => {
    setSelectedItemId(item._id);
    setVariants(item.variants || []);
    setImagePreview(item.image);
    setIsEditMode(true);
    setIsModalOpen(true);
    setFormData({
      name: item.name,
      description: item.description || "",
      price: item.price || "",
      category: item.category?._id || "",
      subCategory: item.subCategory?._id || "",
      tags: item.tags?.join(", ") || "",
      isAvailable: item.isAvailable,
    });
  };

  const handleToggleStock = async (item) => {
    setOpenMenuId(null);
    setActionLoading(true);
    try {
      const data = new FormData();
      data.append("isAvailable", String(item.isAvailable === false));
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/item/update/${item._id}`,
        {
          method: "PATCH",
          body: data,
          credentials: "include",
        }
      );
      if (!res.ok) throw new Error("Failed to update stock status");
      showMsg(
        item.isAvailable === false ? "Marked as In Stock" : "Marked as Out of Stock"
      );
      await fetchItems(storeId);
    } catch (err) {
      showMsg(err.message || "Update failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickDelete = async (item) => {
    setOpenMenuId(null);
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    setActionLoading(true);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/item/delete/${item._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      if (!res.ok) throw new Error("Delete failed");
      showMsg("Product Deleted");
      await fetchItems(storeId);
    } catch (err) {
      showMsg(err.message || "Delete failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePageChange = async (newPage) => {
    if (!storeId || newPage < 1 || newPage > totalPages || newPage === currentPage) {
      return;
    }
    setActionLoading(true);
    try {
      await fetchItems(storeId, newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      showMsg("Failed to load page", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const fetchCategoriesAndSubs = async (id) => {
    const res = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/categories/${id}`,
      { credentials: "include" },
    );
    const data = await res.json();
    setCategories(data.data || []);
  };

  const init = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/store/me`, {
        credentials: "include",
      });
      const result = await res.json();
      if (!res.ok || !result.data?.length) return navigate("/create/store");
      const id = result.data[0]._id;
      setStoreId(id);
      await Promise.all([fetchItems(id, 1), fetchCategoriesAndSubs(id)]);
    } catch {
      showMsg("Connection Error", "error");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (formData.category) {
      const selectedCat = categories.find((c) => c._id === formData.category);
      setAvailableSubs(selectedCat?.subcategories || []);
    } else {
      setAvailableSubs([]);
    }
  }, [formData.category, categories]);

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      category: "",
      subCategory: "",
      tags: "",
      isAvailable: true,
    });
    setVariants([]);
    setImageFile(null);
    setImagePreview(null);
    setIsModalOpen(false);
    setIsEditMode(false);
    setSelectedItemId(null);
  };

  // Immediate image update for Edit Mode only
  const handleImageUpdate = async (file) => {
    if (!isEditMode || !selectedItemId) return;
    setActionLoading(true);
    try {
      const data = new FormData();
      data.append("image", file);
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL
        }/item/update/${selectedItemId}/image`,
        {
          method: "PATCH",
          body: data,
          credentials: "include",
        },
      );
      if (!res.ok) throw new Error("Image update failed");
      showMsg("Image updated");
      fetchItems(storeId);
    } catch (err) {
      showMsg(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAction = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const data = new FormData();
      data.append("storeId", storeId);
      data.append("name", formData.name);
      data.append("description", formData.description);
      data.append("category", formData.category);
      data.append("subCategory", formData.subCategory);
      data.append("isAvailable", String(formData.isAvailable));

      // CRITICAL FIX: Append the image file here for creation
      if (imageFile) {
        data.append("image", imageFile);
      }

      data.append(
        "tags",
        JSON.stringify(formData.tags.split(",").map((t) => t.trim())),
      );

      if (variants.length > 0) {
        data.append("variants", JSON.stringify(variants));
      } else {
        data.append("price", formData.price);
      }

      const url = isEditMode
        ? `${import.meta.env.VITE_API_BASE_URL}/item/update/${selectedItemId}`
        : `${import.meta.env.VITE_API_BASE_URL}/item/${storeId}`;

      const res = await fetch(url, {
        method: isEditMode ? "PATCH" : "POST",
        body: data,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Operation Failed");

      showMsg(isEditMode ? "Product Updated" : "Product Created");
      resetForm();
      fetchItems(storeId);
    } catch (err) {
      showMsg(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading)
    return (
      <div className="ps-status">
        <Oval color="#000" />
      </div>
    );

  return (
    <>
      <NavbarLayout />
      <div className="mi-page">
        {msg.text && <div className={`mi-toast ${msg.type}`}>{msg.text}</div>}
        <div className="mi-container">
          <header className="mi-header">
            <div>
              <h1>Inventory</h1>
              <p className="mi-sub-count">{totalItems} Products</p>
            </div>
          </header>
          <div className="mi-toolbar">
            <div className="mi-search-box">
              <input
                type="text"
                className="mi-search-input"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <svg
                className="mi-search-icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <button
              type="button"
              className="mi-filter-btn"
              onClick={openFilterModal}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
              <span>Filter By</span>
              {activeFilterCount > 0 && (
                <span className="mi-filter-badge">{activeFilterCount}</span>
              )}
            </button>
            <button
              className="mi-btn-add mi-toolbar-add"
              onClick={() => {
                resetForm();
                setIsModalOpen(true);
              }}
            >
              + Add Product
            </button>
          </div>
          <div className="mi-grid">
            {items.map((item) => (
              <div
                key={item._id}
                className="mi-card"
              >
                <img
                  className="mi-card-img"
                  src={item.image || fallbackImg}
                  alt={item.name}
                />
                <div className="mi-card-content">
                  <span className="mi-card-cat">
                    {item.category?.name}{" "}
                    {item.subCategory?.name && `> ${item.subCategory.name}`}
                  </span>
                  <h3 className="mi-card-title">{item.name}</h3>
                  {item.description && (
                    <p className="mi-card-desc">{item.description}</p>
                  )}
                </div>
                <div className="mi-card-meta">
                  <span
                    className={`mi-status-badge ${item.isAvailable !== false ? "available" : "unavailable"
                      }`}
                  >
                    {item.isAvailable !== false ? "Available" : "Unavailable"}
                  </span>
                  <span className="mi-card-price">
                    {item.variants?.length > 0
                      ? `${item.variants.length} Variants`
                      : `₹${item.price}`}
                  </span>
                  <div
                    className="mi-row-menu-wrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="mi-row-menu-btn"
                      aria-label="Item actions"
                      onClick={() =>
                        setOpenMenuId(openMenuId === item._id ? null : item._id)
                      }
                    >
                      &#8942;
                    </button>
                    {openMenuId === item._id && (
                      <div className="mi-row-menu">
                        <button
                          type="button"
                          className="mi-row-menu-item"
                          onClick={() => {
                            setOpenMenuId(null);
                            openEditModal(item);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="mi-row-menu-item"
                          onClick={() => handleToggleStock(item)}
                        >
                          {item.isAvailable === false
                            ? "Mark In Stock"
                            : "Mark Out of Stock"}
                        </button>
                        <button
                          type="button"
                          className="mi-row-menu-item danger"
                          onClick={() => handleQuickDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mi-pagination">
              <button
                type="button"
                className="mi-page-btn"
                disabled={currentPage <= 1 || actionLoading}
                onClick={() => handlePageChange(currentPage - 1)}
              >
                Previous
              </button>
              <div className="mi-page-numbers">
                {(() => {
                  const pages = [];
                  for (let p = 1; p <= totalPages; p += 1) {
                    if (
                      p === 1 ||
                      p === totalPages ||
                      (p >= currentPage - 1 && p <= currentPage + 1)
                    ) {
                      pages.push(p);
                    } else if (pages[pages.length - 1] !== "...") {
                      pages.push("...");
                    }
                  }
                  return pages.map((item, idx) =>
                    item === "..." ? (
                      <span key={`ellipsis-${idx}`} className="mi-page-ellipsis">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={`mi-page-btn ${item === currentPage ? "active" : ""}`}
                        disabled={actionLoading}
                        onClick={() => handlePageChange(item)}
                      >
                        {item}
                      </button>
                    )
                  );
                })()}
              </div>
              <span className="mi-page-mobile-info">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                className="mi-page-btn"
                disabled={currentPage >= totalPages || actionLoading}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {isFilterModalOpen && (
          <div className="mi-modal-overlay">
            <div className="mi-filter-modal">
              <div className="mi-filter-modal-head">
                <h2>Filter By</h2>
                <button
                  type="button"
                  className="mi-filter-close-btn"
                  onClick={() => setIsFilterModalOpen(false)}
                >
                  &times;
                </button>
              </div>
              <div className="mi-filter-modal-body">
                <div className="mi-filter-sidebar">
                  <button
                    type="button"
                    className={`mi-filter-tab ${activeFilterTab === "category" ? "active" : ""}`}
                    onClick={() => setActiveFilterTab("category")}
                  >
                    Category
                  </button>
                  <button
                    type="button"
                    className={`mi-filter-tab ${activeFilterTab === "subCategory" ? "active" : ""}`}
                    onClick={() => setActiveFilterTab("subCategory")}
                  >
                    Subcategory
                  </button>
                </div>
                <div className="mi-filter-panel">
                  {activeFilterTab === "category" ? (
                    <div className="mi-filter-options">
                      <label className="mi-filter-option">
                        <input
                          type="checkbox"
                          checked={draftCategories.length === 0}
                          onChange={() => setDraftCategories([])}
                        />
                        <span>All Categories</span>
                      </label>
                      {categories.map((cat) => (
                        <label key={cat._id} className="mi-filter-option">
                          <input
                            type="checkbox"
                            checked={draftCategories.includes(cat._id)}
                            onChange={() => toggleDraftCategory(cat._id)}
                          />
                          <span>{cat.name}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="mi-filter-options">
                      <label className="mi-filter-option">
                        <input
                          type="checkbox"
                          checked={draftSubCategories.length === 0}
                          onChange={() => setDraftSubCategories([])}
                        />
                        <span>All Subcategories</span>
                      </label>
                      {availableFilterSubCategories.map((sub) => (
                        <label key={sub._id} className="mi-filter-option">
                          <input
                            type="checkbox"
                            checked={draftSubCategories.includes(sub._id)}
                            onChange={() => toggleDraftSubCategory(sub._id)}
                          />
                          <span>{sub.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="mi-filter-modal-foot">
                <button
                  type="button"
                  className="mi-filter-clear-btn"
                  onClick={handleClearFilter}
                >
                  Clear Filter
                </button>
                <button
                  type="button"
                  className="mi-filter-apply-btn"
                  onClick={handleApplyFilter}
                >
                  Apply Filter
                </button>
              </div>
            </div>
          </div>
        )}

        {isModalOpen && (
          <div className="mi-modal-overlay">
            <form className="mi-modal" onSubmit={handleAction}>
              <div className="mi-modal-head">
                <h2>{isEditMode ? "Edit Product" : "New Product"}</h2>
                <button
                  type="button"
                  className="mi-close-icon"
                  onClick={resetForm}
                >
                  &times;
                </button>
              </div>
              <div className="mi-modal-body">
                <div className="mi-image-section">
                  <div
                    className="mi-image-label"
                    style={{
                      border: "2px dashed #ddd",
                      borderRadius: "16px",
                      minHeight: "180px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                      cursor: "pointer",
                      background: "#fafafa",
                    }}
                    onClick={() => document.getElementById("itemImg").click()}
                  >
                    <input
                      type="file"
                      id="itemImg"
                      accept="image/*"
                      hidden
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (file) {
                          try {
                            const webpFile = await compressImageToWebp(file);
                            setImageFile(webpFile);
                            setImagePreview(URL.createObjectURL(webpFile));
                            // If editing, we update immediately. If creating, we wait for handleAction.
                            if (isEditMode) {
                              handleImageUpdate(webpFile);
                            }
                          } catch (err) {
                            console.error("Image compression failed:", err);
                            showMsg("Could not process image", true);
                          }
                        }
                      }}
                    />
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <div style={{ textAlign: "center" }}>
                        <span style={{ fontSize: "24px", color: "#888" }}>
                          +
                        </span>
                        <p style={{ fontSize: "12px", color: "#888" }}>
                          Upload Photo
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="mi-details-section">
                  <div className="mi-input-box">
                    <label>Name</label>
                    <input
                      placeholder="e.g. Cappuccino"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="mi-input-box">
                    <label>Description</label>
                    <textarea
                      placeholder="Ingredients, Notes, etc.."
                      rows="2"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="mi-grid-2">
                    <div className="mi-input-box">
                      <label>Category</label>
                      <select
                        required
                        value={formData.category}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            category: e.target.value,
                            subCategory: "",
                          })
                        }
                      >
                        <option value="">Select</option>
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mi-input-box">
                      <label>Sub-Category</label>
                      <select
                        disabled={!formData.category}
                        value={formData.subCategory}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            subCategory: e.target.value,
                          })
                        }
                      >
                        <option value="">Select</option>
                        {availableSubs.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mi-grid-2">
                    <div className="mi-input-box">
                      <label>Base Price</label>
                      <input
                        placeholder="0.00"
                        type="number"
                        disabled={variants.length > 0}
                        value={formData.price}
                        onChange={(e) =>
                          setFormData({ ...formData, price: e.target.value })
                        }
                      />
                    </div>
                    <div className="mi-input-box">
                      <label>Tags</label>
                      <input
                        placeholder="Coffee, Hot, Latte"
                        value={formData.tags}
                        onChange={(e) =>
                          setFormData({ ...formData, tags: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="mi-variants-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <label style={{ fontSize: "12px", fontWeight: "700" }}>
                        Variants
                      </label>
                      <button
                        type="button"
                        className="mi-btn-variant-add"
                        onClick={() =>
                          setVariants([...variants, { name: "", price: "" }])
                        }
                      >
                        + Add
                      </button>
                    </div>
                    <div className="mi-v-list">
                      {variants.map((v, i) => (
                        <div key={i} className="mi-v-row">
                          <input
                            placeholder="Size"
                            value={v.name}
                            required
                            onChange={(e) => {
                              const n = [...variants];
                              n[i].name = e.target.value;
                              setVariants(n);
                            }}
                          />
                          <input
                            placeholder="Price"
                            type="number"
                            value={v.price}
                            required
                            onChange={(e) => {
                              const n = [...variants];
                              n[i].price = e.target.value;
                              setVariants(n);
                            }}
                          />
                          <button
                            type="button"
                            className="mi-btn-v-del"
                            onClick={() =>
                              setVariants(
                                variants.filter((_, idx) => idx !== i),
                              )
                            }
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mi-modal-foot">
                <div />
                <div className="mi-btn-group">
                  <button
                    type="button"
                    className="mi-btn-ghost"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="mi-btn-save"
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Saving..." : "Save Product"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
};

export default ManageItems;
