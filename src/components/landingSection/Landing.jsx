import React, { useEffect } from "react";
import NavbarLayout from "../navbar/Navbar.jsx";
import Footer from "../footer/Footer.jsx";
import "./style.css";

const HIGHLIGHTS = [
  { label: "Setup Time", value: "2 Min" },
  { label: "App Required", value: "Zero" },
  { label: "QR Storefront", value: "Instant" },
  { label: "Starting Plan", value: "₹0" },
];

const CAPABILITIES = [
  {
    icon: "📱",
    tag: "QR Menu & Catalog",
    title: "Digital Catalog & Storefront",
    keywords: "Categories • Variants • Public Store Link",
    description:
      "Publish an SEO-ready online catalog with product photos, categories, and multiple price variants.",
  },
  {
    icon: "📦",
    tag: "POS & Fulfillment",
    title: "Order & Inventory Management",
    keywords: "Accepted → Packed → Shipped → Delivered",
    description:
      "Control stock availability and track every customer order from placement to delivery.",
  },
  {
    icon: "📊",
    tag: "Finance & Insights",
    title: "Payments, Analytics & Expenses",
    keywords: "Revenue Trends • Paid/Pending • Expense Tracker",
    description:
      "Monitor sales analytics, payment statuses, and daily business expenses in one dashboard.",
  },
];

const USE_CASES = [
  {
    badge: "Retail & Kirana",
    title: "Local Shops & Supermarkets",
    description:
      "Replace printed price lists with a searchable digital catalog and instant stock updates.",
  },
  {
    badge: "Food & Beverage",
    title: "Cafes, Bakeries & Sweet Shops",
    description:
      "Showcase weight or size variants (250g, 500g, 1kg) with QR menus at every counter.",
  },
  {
    badge: "D2C & Boutiques",
    title: "Independent Brands & Studios",
    description:
      "Share a clean public storefront link on WhatsApp and Instagram with zero commission.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create Store",
    description: "Add categories, products, images, and pricing variants.",
  },
  {
    step: "02",
    title: "Share QR / Link",
    description: "Customers browse your digital catalog from any browser.",
  },
  {
    step: "03",
    title: "Track & Grow",
    description: "Manage orders, payments, expenses, and revenue analytics.",
  },
];

const PLANS = [
  {
    title: "ARAMBH",
    price: "₹0",
    subtitle: "Free Digital Catalog • 1 Store",
    features: [
      "Public store link & QR-ready browsing",
      "Categories, sub-categories & images",
      "Product variants (sizes & prices)",
    ],
  },
  {
    title: "PRAVAH",
    price: "₹299",
    subtitle: "Ordering + POS Analytics",
    features: [
      "Everything in ARAMBH",
      "Order & payment status tracking",
      "Revenue analytics & expense tracker",
    ],
  },
];

export default function Landing() {
  useEffect(() => {
    document.title =
      "maitriPOS™ | Digital Catalog, QR Menu & POS Order Management";
    const metaDesc = document.querySelector('meta[name="description"]');
    const content =
      "maitriPOS™ is a digital catalog, QR code menu, inventory management, order tracking, and business analytics platform for retail stores and restaurants.";
    if (metaDesc) {
      metaDesc.setAttribute("content", content);
    } else {
      const meta = document.createElement("meta");
      meta.name = "description";
      meta.content = content;
      document.head.appendChild(meta);
    }
  }, []);

  return (
    <>
      <NavbarLayout />
      <main className="mp-home">
        <header className="mp-home-hero">
          <div className="mp-home-container mp-home-hero-grid">
            <div className="mp-home-hero-copy">
              <span className="mp-home-eyebrow">
                Digital Catalog • QR Menu • POS Software
              </span>
              <h1 className="mp-home-title">
                Your complete digital catalog, order management, and business
                POS.
              </h1>
              <p className="mp-home-lead">
                Built for retail stores, cafes, and restaurants to publish QR
                menus, manage inventory, track orders & payments, and monitor
                revenue analytics.
              </p>
              <div className="mp-home-stats">
                {HIGHLIGHTS.map((item) => (
                  <div key={item.label} className="mp-home-stat">
                    <strong>{item.value}</strong>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mp-home-preview" aria-hidden="true">
              <div className="mp-preview-window">
                <div className="mp-preview-bar">
                  <span className="mp-dot" />
                  <span className="mp-dot" />
                  <span className="mp-dot" />
                  <span className="mp-preview-url">store.maitripos.com</span>
                </div>
                <div className="mp-preview-body">
                  <div className="mp-preview-kpis">
                    <div className="mp-kpi">
                      <span>Today&apos;s Revenue</span>
                      <strong>₹14,850</strong>
                    </div>
                    <div className="mp-kpi">
                      <span>Active Orders</span>
                      <strong>18</strong>
                    </div>
                  </div>
                  <div className="mp-preview-list">
                    <div className="mp-preview-row">
                      <div>
                        <strong>Classic T-Shirt</strong>
                        <span>Apparel • 3 Variants</span>
                      </div>
                      <span className="mp-pill green">Available</span>
                    </div>
                    <div className="mp-preview-row">
                      <div>
                        <strong>Order #1042</strong>
                        <span>₹640 • Paid</span>
                      </div>
                      <span className="mp-pill dark">Packed</span>
                    </div>
                    <div className="mp-preview-row">
                      <div>
                        <strong>Cold Brew Coffee</strong>
                        <span>Beverages • ₹180</span>
                      </div>
                      <span className="mp-pill green">Available</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="mp-home-section" aria-label="Core Features">
          <div className="mp-home-container">
            <h2 className="mp-home-heading">Everything your store needs</h2>
            <div className="mp-home-grid-3">
              {CAPABILITIES.map((item) => (
                <article key={item.title} className="mp-home-card">
                  <div className="mp-home-card-top">
                    <span className="mp-home-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="mp-home-tag">{item.tag}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <span className="mp-home-keywords">{item.keywords}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="mp-home-section mp-home-section-alt"
          aria-label="Built For"
        >
          <div className="mp-home-container">
            <h2 className="mp-home-heading">Built for modern local businesses</h2>
            <div className="mp-home-grid-3">
              {USE_CASES.map((item) => (
                <article key={item.title} className="mp-home-card">
                  <span className="mp-home-tag">{item.badge}</span>
                  <h3 style={{ marginTop: "12px" }}>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mp-home-section" aria-label="How It Works">
          <div className="mp-home-container">
            <h2 className="mp-home-heading">How maitriPOS™ works</h2>
            <div className="mp-home-grid-3">
              {WORKFLOW_STEPS.map((item) => (
                <article key={item.step} className="mp-home-card">
                  <span className="mp-home-step">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="mp-home-section mp-home-section-alt"
          aria-label="Plans Overview"
        >
          <div className="mp-home-container">
            <h2 className="mp-home-heading">Plans overview</h2>
            <div className="mp-home-grid-2">
              {PLANS.map((plan) => (
                <article key={plan.title} className="mp-home-card">
                  <div className="mp-home-plan-head">
                    <div>
                      <h3>{plan.title}</h3>
                      <span className="mp-home-plan-sub">{plan.subtitle}</span>
                    </div>
                    <span className="mp-home-plan-price">{plan.price}</span>
                  </div>
                  <ul className="mp-home-plan-list">
                    {plan.features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
