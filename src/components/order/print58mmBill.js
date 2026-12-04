const formatINR = (n = 0) =>
  `Rs.${Number(n || 0).toFixed(2).replace(/\.00$/, "")}`;

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function print58mmBill(order) {
  if (!order) return;

  const store = order.store || {};
  const storeName = store.name || "maitriPOS";
  const storeAddress = store.address || "";
  const storePhone =
    store.contact?.phone ||
    store.contactPhone ||
    store.phone ||
    store.contactNumber ||
    "";
  const storeEmail =
    store.contact?.email || store.contactEmail || store.email || "";
  const storeLicenseType = store.license?.licenseType || "";
  const storeLicenseNumber = store.license?.licenseNumber || "";
  const storeLicense =
    storeLicenseType && storeLicenseNumber
      ? `${storeLicenseType}: ${storeLicenseNumber}`
      : "";
  const storeLogo = store.logo || "";

  const orderNo =
    order.orderNumber ||
    (order._id ? String(order._id).slice(-6).toUpperCase() : "POS");
  const createdAt = order.createdAt ? new Date(order.createdAt) : new Date();
  const dateStr = createdAt.toLocaleDateString("en-IN");
  const timeStr = createdAt.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const items = Array.isArray(order.items)
    ? order.items
    : Array.isArray(order.products)
      ? order.products
      : [];
  const estHeightMm = Math.max(135, 118 + items.length * 14);
  const pricing = order.pricing || {};
  const subtotal = pricing.subtotal ?? order.subtotal ?? 0;
  const discount = pricing.discount ?? order.discount ?? 0;
  const tax = pricing.tax ?? order.tax ?? 0;
  const totalAmount =
    pricing.totalAmount ?? order.totalAmount ?? subtotal - discount + tax;

  const customerName = order.customer?.name || "Walk-in Customer";
  const customerPhone = order.customer?.phone || "";
  const payMethod = (order.payment?.method || "cash").toUpperCase();
  const payStatus = (order.payment?.paymentStatus || "pending").toUpperCase();

  const rowsHtml = items
    .map((it) => {
      const name = escapeHtml(it.name || it.item?.name || "Item");
      const rawVariant =
        it.variantName || it.selectedVariantName || it.variant?.name || "";
      const variant = rawVariant ? ` (${escapeHtml(rawVariant)})` : "";
      const qty = Number(it.quantity || 1);
      const unitPrice = Number(it.unitPrice ?? it.price ?? 0);
      const lineTotal = Number(it.totalPrice ?? unitPrice * qty);
      return `
        <tr>
          <td class="col-item">${name}${variant}<br/><span class="muted">${qty} x ${formatINR(unitPrice)}</span></td>
          <td class="col-amt">${formatINR(lineTotal)}</td>
        </tr>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(orderNo)}</title>
  <style>
    @page {
      size: 58mm ${estHeightMm}mm;
      margin: 1mm;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      width: 56mm;
      margin: 0 auto;
      padding: 0;
      font-family: "Courier New", Courier, monospace;
      font-size: 11px;
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center {
      text-align: center;
    }
    .bold {
      font-weight: 700;
    }
    .title {
      font-size: 14px;
      font-weight: 700;
      margin-bottom: 2px;
    }
    .divider {
      border-top: 1px dashed #000;
      margin: 6px 0;
    }
    .meta {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      padding: 3px 0;
      vertical-align: top;
      font-size: 11px;
    }
    .col-item {
      text-align: left;
      width: 68%;
      word-break: break-word;
    }
    .col-amt {
      text-align: right;
      width: 32%;
      white-space: nowrap;
    }
    .muted {
      font-size: 10px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin: 2px 0;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 700;
      margin: 4px 0;
    }
    .footer {
      text-align: center;
      font-size: 10px;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="center">
    ${storeLogo ? `<img src="${escapeHtml(storeLogo)}" alt="${escapeHtml(storeName)}" style="max-width:48mm;max-height:26mm;object-fit:contain;filter:grayscale(100%) contrast(140%);display:block;margin:0 auto -4px;" />` : ""}
    <div class="title">${escapeHtml(storeName)}</div>
    ${storeAddress ? `<div class="muted">${escapeHtml(storeAddress)}</div>` : ""}
    ${storePhone ? `<div class="muted">Ph: ${escapeHtml(storePhone)}</div>` : ""}
    ${storeEmail ? `<div class="muted">Email: ${escapeHtml(storeEmail)}</div>` : ""}
    <div class="bold" style="margin-top:6px;padding:3px 6px;border:1px solid #000;display:inline-block;">TOKEN #${escapeHtml(orderNo)}</div>
    ${storeLicense ? `<div class="center muted" style="margin-top:5px;"><div class="bold">License Details</div><div>${escapeHtml(storeLicense)}</div></div>` : ""}
  </div>
  <div class="divider"></div>
  <div class="meta"><span>Date: ${escapeHtml(dateStr)}</span><span>${escapeHtml(timeStr)}</span></div>
  <div class="meta"><span>Cust: ${escapeHtml(customerName)}</span></div>
  ${customerPhone ? `<div class="meta"><span>Ph: ${escapeHtml(customerPhone)}</span></div>` : ""}
  <div class="divider"></div>
  <table>
    <thead>
      <tr>
        <th class="col-item">Item</th>
        <th class="col-amt">Amt</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  <div class="divider"></div>
  <div class="summary-row"><span>Subtotal</span><span>${formatINR(subtotal)}</span></div>
  ${discount > 0 ? `<div class="summary-row"><span>Discount</span><span>-${formatINR(discount)}</span></div>` : ""}
  ${tax > 0 ? `<div class="summary-row"><span>Tax</span><span>${formatINR(tax)}</span></div>` : ""}
  <div class="divider"></div>
  <div class="total-row"><span>TOTAL</span><span>${formatINR(totalAmount)}</span></div>
  <div class="divider"></div>
  <div class="summary-row"><span>Payment</span><span>${escapeHtml(payMethod)} (${escapeHtml(payStatus)})</span></div>
  <div class="footer">Thank you! Visit again.</div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const prevTitle = document.title;
  const cleanup = () => {
    document.title = prevTitle;
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };

  if (iframe.contentWindow) {
    let printed = false;
    const doPrint = () => {
      if (printed) return;
      printed = true;
      document.title = orderNo;
      iframe.contentWindow.onafterprint = cleanup;
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(cleanup, 60000);
    };

    const img = doc.querySelector("img");
    if (img && !img.complete) {
      img.onload = doPrint;
      img.onerror = doPrint;
      setTimeout(doPrint, 800);
    } else {
      doPrint();
    }
  } else {
    cleanup();
  }
}
