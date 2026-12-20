import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import NavbarLayout from "../navbar/Navbar.jsx";
import Footer from "../footer/Footer.jsx";
import "./style.css";

const STEPS = [
  { title: "Register / Login", description: "Create your account in seconds." },
  { title: "Create Your Shop", description: "Add your shop details and products." },
  { title: "Share Your Link", description: "Send it on WhatsApp or put up a QR so customers find you." },
  { title: "Start Selling", description: "Accept payments easily and securely." },
];

const WHO = [
  ["🛒", "Grocery Store"],
  ["👗", "Boutique"],
  ["🍰", "Bakery & Cafe"],
  ["💊", "Medical Store"],
  ["📱", "Electronics"],
  ["🎁", "Gift Shop"],
];

const FEATURES = [
  { icon: "📦", title: "Digital Catalog & Categories", description: "Showcase products in a beautiful, searchable catalog your customers will love." },
  { icon: "🗂", title: "Inventory Management", description: "Track stock in real time and never oversell again." },
  { icon: "🔒", title: "Secure Payments with PRAVAH", description: "Accept UPI, cards and wallets with bank-grade security." },
];

const STATS = [
  ["10K+", "Products Listed"],
  ["2 min", "Setup Time"],
  ["₹0", "To Get Started"],
  ["24/7", "Store Always Online"],
];

const FAQS = [
  { q: "What is MatriPOS?", a: "MatriPOS – The Digital Store is an online store builder where you create your shop, manage stock and accept payments." },
  { q: "Is it really free?", a: "Yes! The ARAMBH plan is free forever, with a public store link and QR code." },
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
        <div className="mp-home-strip">
          🎉 Take your shop live – the ARAMBH plan is free forever!
        </div>
        <div className="mp-home-wrap">
          <header className="mp-home-hero">
            <div>
              <span className="mp-home-pill">
                ✦ The Digital Store · Har Dukaan Ka Apna Digital Ghar
              </span>
              <h1 className="mp-home-title">
                Apni Dukan, Ab <span>Digital Duniya</span> Mein
              </h1>
              <p className="mp-home-lead">
                <b>MatriPOS – The Digital Store.</b> 2 minute mein apni online
                dukan banao, stock ka hisaab rakho aur payment seedha pao. Sab
                kuch ek jagah, ekdum aasaan!
                <small>
                  Create your online shop, manage inventory and accept secure
                  payments — all in one place.
                </small>
              </p>
              <div className="mp-home-cta">
                <Link to="/register" className="mp-home-btn dark">
                  Get Started Free →
                </Link>
                <Link to="/login" className="mp-home-btn ghost">
                  Login
                </Link>
              </div>
              <div className="mp-home-trust">
                🛒 From grocery stores to boutiques &nbsp;·&nbsp; No credit card
                needed
              </div>
            </div>

            <div className="mp-home-mock" aria-hidden="true">
              <div className="mp-home-screen">
                <div className="mp-home-dots">
                  <b />
                  <b />
                  <b />
                </div>
                <div className="mp-home-prods">
                  {[0, 1, 2].map((n) => (
                    <div key={n} className="mp-home-prod">
                      <div />
                      <u />
                      <u style={{ width: "60%" }} />
                    </div>
                  ))}
                </div>
                <div className="mp-home-chart">
                  {[30, 45, 40, 65, 55, 85, 100].map((h, n) => (
                    <b key={n} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="mp-home-badge tr">✅ Your Shop Live!</div>
              <div className="mp-home-badge bl">📈 +120% Growth</div>
            </div>
          </header>

          <section className="mp-home-section" id="how" aria-label="How It Works">
            <div className="mp-home-sec">
              <span className="mp-home-pill">How It Works?</span>
              <h2>Get Started in 4 Simple Steps</h2>
            </div>
            <div className="mp-home-steps">
              {STEPS.map((item, n) => (
                <article key={item.title} className="mp-home-step">
                  <em>{n + 1}</em>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="mp-home-section tight" aria-label="Who Is It For">
            <div className="mp-home-sec">
              <span className="mp-home-pill">Who Is It For?</span>
              <h2>From Small Shops to Big Brands — MatriPOS Fits Everyone</h2>
            </div>
            <div className="mp-home-who">
              {WHO.map(([icon, label]) => (
                <div key={label}>
                  <span>{icon}</span>
                  {label}
                </div>
              ))}
            </div>
          </section>

          <section className="mp-home-section" id="features" aria-label="Features">
            <div className="mp-home-sec">
              <span className="mp-home-pill">Powerful Features</span>
              <h2>Everything You Need to Grow Your Business</h2>
            </div>
            <div className="mp-home-feat">
              {FEATURES.map((item) => (
                <article key={item.title} className="mp-home-f">
                  <i aria-hidden="true">{item.icon}</i>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </section>

          <div className="mp-home-statbar">
            {STATS.map(([value, label]) => (
              <div key={label}>
                <b>{value}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <section className="mp-home-section" id="pricing" aria-label="Pricing">
            <div className="mp-home-sec">
              <span className="mp-home-pill">Plans &amp; Pricing</span>
              <h2>Simple, Transparent Pricing</h2>
            </div>
            <div className="mp-home-plans">
              <div className="mp-home-plan">
                <h3>ARAMBH</h3>
                <div className="mp-home-plan-price">
                  ₹0<small> /month</small>
                </div>
                <ul>
                  <li>Free digital catalog</li>
                  <li>1 store</li>
                  <li>Public store link &amp; QR</li>
                </ul>
                <Link to="/register" className="mp-home-btn">
                  Start Free
                </Link>
              </div>
              <div className="mp-home-plan pop">
                <span className="mp-home-plan-tag">⭐ Most Popular</span>
                <h3>PRAVAH</h3>
                <div className="mp-home-plan-price">
                  ₹299<small> /month</small>
                </div>
                <ul>
                  <li>Everything in ARAMBH</li>
                  <li>Online Orders + POS billing</li>
                  <li>Sales analytics &amp; reports</li>
                </ul>
                <Link to="/upgrade" className="mp-home-btn">
                  Go Premium →
                </Link>
              </div>
            </div>
          </section>

          <section className="mp-home-section tight" id="faq" aria-label="FAQ">
            <div className="mp-home-sec">
              <span className="mp-home-pill">FAQ</span>
              <h2>Frequently Asked Questions</h2>
            </div>
            <div className="mp-home-faq">
              {FAQS.map((item) => (
                <div key={item.q} className="mp-home-q">
                  <b>{item.q}</b>
                  <p>{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="mp-home-banner">
            <div>
              <h2>Ready to Take Your Business Online? 🎉</h2>
              <p>Join MatriPOS today — it's free, easy and secure.</p>
            </div>
            <Link to="/register" className="mp-home-btn">
              Get Started Free →
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
