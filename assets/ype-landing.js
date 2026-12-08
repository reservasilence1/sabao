const KITS = [
  { id: "kit1", qty: 1, title: "OMO Lavanderia 7L", headline: "OMO Lavanderia 7L · 1 unidade · 7L", unitsLabel: "1 galão de 7 litros", pickerLabel: "1 galão de 7 litros", subtitle: "7 litros no total · frete grátis", badge: "", badgeTone: "try", price: 39.9, compare: 79.8, image: "/lojas/omo/produtos/produto1/imagens/kit1-poster.jpg", note: "7 litros para cuidar das roupas e economizar", dosers: 1, spec: "1 galão de 7 litros", volume: "7 litros" },
  { id: "kit3", qty: 3, title: "Pague 2, Leve 3", headline: "Pague 2, Leve 3 · 3 unidades · 21L", unitsLabel: "3 galões de 7 litros", pickerLabel: "Pague 2, leve 3", subtitle: "21 litros no total · frete grátis", badge: "MAIS VENDIDO", badgeTone: "hot", price: 79.8, compare: 159.6, featured: true, image: "/lojas/omo/produtos/produto1/imagens/hero-tres-galoes.jpg", note: "21 litros no kit para cuidar das roupas e economizar", dosers: 3, spec: "3 galões de 7 litros (21 litros)", volume: "21 litros" },
  { id: "kit5", qty: 5, title: "Kit 5 Galões de 7L", headline: "Kit 5 Galões · 5 unidades · 35L", unitsLabel: "5 galões de 7 litros", pickerLabel: "5 galões de 7 litros", subtitle: "35 litros no total · frete grátis", badge: "MAIOR ECONOMIA", badgeTone: "save", price: 129.9, compare: 259.8, image: "/lojas/omo/produtos/produto1/imagens/kit5-poster-square.jpg", note: "35 litros no kit para cuidar das roupas e economizar", dosers: 5, spec: "5 galões de 7 litros (35 litros)", volume: "35 litros" },
];

const UPSELL = {
  id: "comfort-7l",
  name: "Galão de amaciante Comfort 7L",
  description: "1 galão de 7 litros para adicionar neste pedido.",
  image: "/assets/omo/comfort-oferta.png",
  originalPrice: 99.9,
  promoPrice: 27.9,
  offLabel: "70% OFF",
};

const SHIPPING = [
  { id: "free", name: "Frete Grátis", days: "Entrega em 10 a 12 dias", price: 0, logo: "/images/checkout/ship-full.jpeg" },
  { id: "jadlog", name: "JADLOG", days: "Entrega em 2 a 5 dias corridos", price: 15.9, logo: "/images/checkout/ship-jadlog.jpeg" },
  { id: "sedex", name: "SEDEX 12", days: "Entrega de 12h a 24h", price: 29.9, logo: "/images/checkout/ship-sedex.png" },
];

const RESERVE_SECONDS = 14 * 60 + 59;
const UTM_STORAGE = "omo_utms";
const FORM_STORAGE = "omo_checkout_form";
const KIT_STORAGE = "omo_selected_kit";
const FRUITFY_PRODUCT_ID = "a1fc8b48-808c-45e3-b3a1-05fddf3a5173";
const COMPLETION_FEE = 19.9;
const UPSELL_PATH = "/pagamento-completar/index.html";
const POLL_MS = 1000;
const PAID_ORDER_KEY = "omo:paid_order";

const state = {
  kitId: "kit1",
  coupon: "",
  couponLock: false,
  qty: 1,
  inCart: false,
  upsellPo: false,
  shippingId: "free",
  productId: "",
  fruitfyOk: false,
  submitting: false,
  cepResolved: false,
  cepLoading: false,
  lastCep: "",
  reserveSeconds: RESERVE_SECONDS,
  pix: null,
  customer: null,
  ckStep: 1,
  cartOpen: true,
  pixSeconds: 600,
  shopQty: {},
  shopCat: "",
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function money(n) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function onlyDigits(v) {
  return String(v || "").replace(/\D/g, "");
}

function formatCpf(v) {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function formatPhone(v) {
  const d = onlyDigits(v).slice(0, 11);
  if (!d) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function formatCep(v) {
  const d = onlyDigits(v).slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}

function applyMask(input, formatter) {
  const digitsBefore = onlyDigits(input.value.slice(0, input.selectionStart || 0)).length;
  const next = formatter(input.value);
  input.value = next;
  let seen = 0;
  let pos = next.length;
  for (let i = 0; i < next.length; i += 1) {
    if (/\d/.test(next[i])) {
      seen += 1;
      if (seen >= digitsBefore) {
        pos = i + 1;
        break;
      }
    }
  }
  if (digitsBefore === 0) pos = 0;
  input.setSelectionRange(pos, pos);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function deliveryLine(values) {
  const extra = values.complement ? ` / ${values.complement}` : "";
  return `${values.street}, ${values.number}${extra}, ${values.neighborhood} — ${values.city} / ${values.state}`;
}

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function cpfMessage(value, blur) {
  const digits = onlyDigits(value);
  if (!digits) return blur ? "Informe seu CPF." : "";
  if (digits.length < 11) return blur ? "CPF incompleto. Informe os 11 dígitos." : "";
  if (!validCpf(value)) return "CPF inválido. Verifique os números digitados.";
  return "";
}

function syncCpf(blur) {
  const input = $("#cpf");
  if (!input) return "";
  const message = cpfMessage(input.value, blur);
  const valid = !message && validCpf(input.value);
  input.classList.toggle("is-valid", valid);
  setFieldError("cpf", message);
  const ok = $("#cpf-ok");
  if (ok) ok.hidden = !valid;
  return message;
}

function validCpf(value) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  const calc = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i += 1) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

function selectedKit() {
  return KITS.find((k) => k.id === state.kitId) || null;
}

function currentKit() {
  return selectedKit() || KITS[1];
}

function currentShipping() {
  return SHIPPING.find((s) => s.id === state.shippingId) || SHIPPING[0];
}

function kitSubtotal() {
  return currentKit().price * state.qty;
}

function kitCompare() {
  return currentKit().compare * state.qty;
}

const SHOP = [
  { id: "omo-pro", group: "reco", cat: "roupa", name: "Lava Roupas Líquido Profissional Omo Pro 7L", price: 39.9, image: "/lojas/mixmor/omo-pro.webp", flags: "Full Oficial", rating: "5.0", sold: "40mil+ Vendido(s)", pix: true },
  { id: "omo-white", group: "reco", cat: "roupa", name: "Lava Roupas Líquido Omo White 7L", price: 39.9, image: "/lojas/mixmor/omo-white.webp", flags: "Oficial", rating: "5.0", sold: "10mil+ Vendido(s)", pix: true },
  { id: "omo-po", group: "reco", cat: "roupa", name: "OMO em Pó 4kg", price: 36.95, image: "/lojas/mixmor/omo-po.webp", flags: "Full Oficial", rating: "5.0", sold: "8mil+ Vendido(s)", pix: true },
  { id: "ola-bebe", group: "preco", cat: "casa", name: "Sabão Líquido Ola Bebê", price: 25, image: "/lojas/mixmor/ola-bebe.webp", off: "-59%", rating: "4.9", sold: "" },
  { id: "pinho-ori", group: "preco", cat: "casa", name: "Desinfetante Pinho Sol Original", price: 21.7, image: "/lojas/mixmor/pinho.webp", off: "-38%", rating: "4.9", sold: "" },
  { id: "ola-orig", group: "preco", cat: "casa", name: "Sabão Líquido Ola Original", price: 25, image: "/lojas/mixmor/ola-orig.webp", off: "-51%", rating: "4.9", sold: "" },
  { id: "ola-lav", group: "preco", cat: "roupa", name: "Lava Roupas Líquido Ola", price: 34.7, image: "/lojas/mixmor/ola-lav.webp", off: "-45%", rating: "4.9", sold: "" },
  { id: "ola-coco", group: "preco", cat: "casa", name: "Sabão Ola Coco", price: 34.7, image: "/lojas/mixmor/ola-coco.webp", off: "-43%", rating: "4.9", sold: "" },
  { id: "pinho-cit", group: "preco", cat: "casa", name: "Desinfetante Pinho Sol Citrus", price: 21.7, image: "/lojas/mixmor/pinho-cit.webp", off: "-38%", rating: "4.9", sold: "" },
  { id: "colgate", group: "vendas", cat: "saude", name: "Creme Dental Colgate Total", price: 5.35, image: "/lojas/mixmor/colgate.webp", off: "-64%", rating: "4.9", sold: "" },
  { id: "fio", group: "vendas", cat: "saude", name: "Fio Dental Colgate Total", price: 11.5, image: "/lojas/mixmor/fio.webp", off: "-39%", rating: "4.9", sold: "" },
  { id: "escova", group: "vendas", cat: "saude", name: "Escova Dental Elétrica Colgate", price: 65.79, image: "/lojas/mixmor/escova.webp", off: "-70%", rating: "4.9", sold: "" },
  { id: "valvula", group: "same", cat: "casa", name: "Válvula pump", price: 28.9, image: "/lojas/mixmor/valvula.webp", rating: "4.9", sold: "1mil+ Vendido(s)" },
  { id: "alecrim", group: "same", cat: "casa", name: "Limpador Alecrim", price: 16.15, image: "/lojas/mixmor/alecrim.webp", rating: "4.9", sold: "214 Vendido(s)" },
  { id: "kit-lav", group: "same", cat: "roupa", name: "Kit Lava Roupas", price: 54.59, image: "/lojas/mixmor/kit-lava.webp", rating: "5.0", sold: "12 Vendido(s)" },
];

function shopEntries() {
  return SHOP.filter((item) => (state.shopQty[item.id] || 0) > 0).map((item) => ({ ...item, qty: state.shopQty[item.id] }));
}

function shopExtraCount() {
  return shopEntries().reduce((sum, item) => sum + item.qty, 0);
}

function shopExtraCents() {
  return shopEntries().reduce((sum, item) => sum + Math.round(item.price * 100) * item.qty, 0);
}

function shopExtraTotal() {
  return shopExtraCents() / 100;
}

function persistShop() {
  try { sessionStorage.setItem("omo_shop_qty", JSON.stringify(state.shopQty)); } catch (_) {}
}

function restoreShop() {
  try {
    const saved = JSON.parse(sessionStorage.getItem("omo_shop_qty") || "{}");
    if (saved && typeof saved === "object") state.shopQty = saved;
  } catch (_) {}
}

function shopCard(item) {
  const qty = state.shopQty[item.id] || 0;
  const photo = item.image
    ? `<img src="${item.image}" alt="">`
    : `<span class="mx-art ${item.tone || "bag"}" aria-hidden="true"></span>`;
  return `<article class="mx-card" data-cat="${item.cat}">
    <div class="mx-photo">
      ${item.off ? `<i class="mx-off">${item.off}</i>` : ""}
      ${photo}
      <button type="button" class="mx-plus" data-shop-add="${item.id}" aria-label="Adicionar ${escapeHtml(item.name)}"><span>+</span>${qty ? `<b>${qty}</b>` : ""}</button>
    </div>
    ${item.flags ? `<span class="mx-flags">${item.flags}</span>` : ""}
    <p>${escapeHtml(item.name)}</p>
    <strong>${money(item.price)}${item.pix ? " <small>no Pix</small>" : ""}</strong>
    <em><u>★ ${item.rating}</u>${item.sold ? ` | ${item.sold}` : ""}</em>
  </article>`;
}

function paintShop() {
  $$("[data-shop-group]").forEach((host) => {
    const group = host.dataset.shopGroup;
    const items = group === "all" ? SHOP : SHOP.filter((item) => item.group === group);
    host.innerHTML = items.map(shopCard).join("");
  });
  const all = document.querySelector('[data-shop-group="all"]');
  all?.querySelectorAll(".mx-card").forEach((card) => {
    card.hidden = Boolean(state.shopCat) && card.dataset.cat !== state.shopCat;
  });
  document.querySelectorAll(".mx-same [data-shop-add]").forEach((btn) => {
    const qty = state.shopQty[btn.dataset.shopAdd] || 0;
    let badge = btn.querySelector("b");
    if (!qty) {
      badge?.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("b");
      btn.appendChild(badge);
    }
    badge.textContent = String(qty);
  });
  const title = $("#shop-filter-title");
  if (title) title.textContent = state.shopCat ? ({ roupa: "Cuidados com a roupa", casa: "Cuidados com a casa", saude: "Saúde bucal" }[state.shopCat] || "Produtos") : "Produtos";
}

function openFind() {
  const sheet = $("#shp-find");
  if (!sheet) return;
  sheet.hidden = false;
  const input = $("#shp-find-input");
  if (input) {
    input.value = "";
    paintFind("");
    input.focus();
  }
}

function closeFind() {
  const sheet = $("#shp-find");
  if (sheet) sheet.hidden = true;
}

function paintFind(value) {
  const box = $("#shp-find-results");
  if (!box) return;
  const query = value.trim();
  if (!query) {
    box.innerHTML = "";
    return;
  }
  box.innerHTML = `<button type="button" class="shp-find-hit" data-find-mix>
    <img src="/lojas/mixmor/logo.webp" alt="">
    <span><b>Mix Mor</b><small>Loja</small></span>
  </button>`;
}

function shopToast(message) {
  const el = $("#shop-toast");
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(shopToast._t);
  shopToast._t = setTimeout(() => { el.hidden = true; }, 1600);
}

function addShop(id, delta) {
  const item = SHOP.find((entry) => entry.id === id);
  if (!item) return;
  const next = Math.max(0, (state.shopQty[id] || 0) + delta);
  if (next) state.shopQty[id] = next;
  else delete state.shopQty[id];
  persistShop();
  renderOffer();
  paintShop();
  if (!$("#cart-drawer").hidden) renderCart();
  if (!$("#checkout").hidden) renderCheckout();
  if (delta > 0) shopToast(`${item.name} adicionado`);
}

function showShopTab(name) {
  $$("[data-shop-tab]").forEach((btn) => btn.classList.toggle("on", btn.dataset.shopTab === name));
  $$("[data-shop-panel]").forEach((panel) => { panel.hidden = panel.dataset.shopPanel !== name; });
  const shop = $("#shop-view");
  if (shop) shop.scrollTop = 0;
}

function shopDrawerHtml() {
  return shopEntries().map((item) => `
    <div class="mx-line">
      ${item.image ? `<img src="${item.image}" alt="">` : `<span class="mx-art ${item.tone || "bag"}"></span>`}
      <div><strong>${escapeHtml(item.name)}</strong><b>${money(item.price)}</b></div>
      <div class="mx-line-qty">
        <button type="button" data-shop-dec="${item.id}" aria-label="Diminuir ${escapeHtml(item.name)}">−</button>
        <span>${item.qty}</span>
        <button type="button" data-shop-add="${item.id}" aria-label="Adicionar ${escapeHtml(item.name)}">+</button>
      </div>
    </div>`).join("");
}

function cartTotal() {
  return kitSubtotal() + (state.upsellPo ? UPSELL.promoPrice : 0);
}

const COUPONS = [
  { code: "OMO5", amount: 5, min: 15 },
  { code: "PIX7", amount: 7, min: 50 },
  { code: "PROMO15", amount: 15, min: 100 },
];

function couponOff() {
  return discountFor(cartTotal());
}

function payable() {
  return Math.max(0, round2(cartTotal() - couponOff()));
}

function couponForKit(kit) {
  const amount = kit.price * (state.qty || 1);
  const chosen = COUPONS.find((item) => item.code === state.coupon && !item.off);
  if (chosen && amount >= chosen.min) return chosen;
  return null;
}

function discountFor(amount) {
  const coupon = COUPONS.find((item) => item.code === state.coupon && !item.off);
  if (!coupon || amount < coupon.min) return 0;
  return coupon.amount;
}

function saleOf(price) {
  const value = Math.max(0, Number(price) - discountFor(price));
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function paintCoupons() {
  const sub = currentKit().price * (state.qty || 1);
  const current = COUPONS.find((item) => item.code === state.coupon);
  if (current && sub < current.min) state.coupon = "";
  $$(".coupon[data-coupon]").forEach((btn) => {
    const coupon = COUPONS.find((item) => item.code === btn.dataset.coupon);
    if (!coupon) return;
    const eligible = !coupon.off && sub >= coupon.min;
    const on = state.coupon === coupon.code && eligible;
    btn.disabled = !eligible;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const action = btn.querySelector(".coupon-action");
    if (action) action.textContent = coupon.off ? "Esgotado" : eligible ? (on ? "Aplicado" : "Pegar") : "Indisp.";
  });
}

function chargeBreakdown() {
  const kit = currentKit();
  const qty = Math.max(1, Math.min(20, Number(state.qty) || 1));
  const kitCents = state.inCart ? Math.round(kit.price * 100) * qty : 0;
  const upsellCents = state.upsellPo ? Math.round(UPSELL.promoPrice * 100) : 0;
  const extraCents = shopExtraCents();
  const shipCents = Math.round(currentShipping().price * 100);
  const sub = kitCents + upsellCents + extraCents;
  const coupon = COUPONS.find((item) => item.code === state.coupon && !item.off);
  const off = coupon && sub >= Math.round(coupon.min * 100) ? Math.round(coupon.amount * 100) : 0;
  return { sub, off, shipCents, total: Math.max(0, sub + shipCents - off) };
}

function catalogChargeCents() {
  return chargeBreakdown().total;
}

function orderTotal() {
  return catalogChargeCents() / 100;
}

function savings() {
  return Math.max(kitCompare() - kitSubtotal(), 0);
}

function trackingFromPage() {
  if (window.OmoTracking) return window.OmoTracking.getUtms();
  const params = new URLSearchParams(location.search);
  const out = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck", "fbclid"].forEach((key) => {
    const value = params.get(key);
    if (value) out[key] = value.trim();
  });
  return out;
}

function persistUtms() {
  if (window.OmoTracking) return window.OmoTracking.persist();
  try {
    const stored = JSON.parse(sessionStorage.getItem(UTM_STORAGE) || "{}");
    const merged = { ...stored, ...trackingFromPage() };
    sessionStorage.setItem(UTM_STORAGE, JSON.stringify(merged));
    return merged;
  } catch {
    return trackingFromPage();
  }
}

function trackingPayload() {
  if (window.OmoTracking) return window.OmoTracking.fruitfyPayload();
  try {
    return { ...JSON.parse(sessionStorage.getItem(UTM_STORAGE) || "{}"), ...trackingFromPage() };
  } catch {
    return trackingFromPage();
  }
}

function persistKit() {
  try {
    sessionStorage.setItem(KIT_STORAGE, JSON.stringify({ kitId: state.kitId, qty: state.qty, inCart: state.inCart }));
  } catch (_) {}
}

function restoreKit() {
  try {
    const raw = sessionStorage.getItem(KIT_STORAGE);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.kitId && KITS.some((k) => k.id === saved.kitId)) state.kitId = saved.kitId;
    if (Number(saved.qty) >= 1) state.qty = Number(saved.qty);
    if (saved.inCart) state.inCart = true;
  } catch (_) {}
}

function persistForm() {
  try {
    if (!$("#name")) return;
    sessionStorage.setItem(FORM_STORAGE, JSON.stringify(formValues()));
  } catch (_) {}
}

function restoreForm() {
  try {
    const raw = sessionStorage.getItem(FORM_STORAGE);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const map = ["name", "email", "phone", "cpf", "cep", "street", "number", "complement", "neighborhood", "city", "state"];
    const ids = { cep: "cep", name: "name", email: "email", phone: "phone", cpf: "cpf", street: "street", number: "number", complement: "complement", neighborhood: "neighborhood", city: "city", state: "state" };
    const values = {
      name: saved.name,
      email: saved.email,
      phone: saved.phone,
      cpf: saved.cpf,
      cep: saved.zipCode,
      street: saved.street,
      number: saved.number,
      complement: saved.complement,
      neighborhood: saved.neighborhood,
      city: saved.city,
      state: saved.state,
    };
    for (const key of map) {
      const el = document.getElementById(ids[key]);
      const next = String(values[key] || "").trim();
      if (el && next) el.value = next;
    }
    if (onlyDigits(values.cep || "").length === 8) {
      const fields = $("#address-fields");
      if (fields) fields.hidden = false;
      state.cepResolved = Boolean(values.street && values.city);
    }
  } catch (_) {}
  ["name", "email", "phone", "cpf", "cep", "street", "number", "complement", "neighborhood"].forEach((id) => {
    const el = document.getElementById(id);
    if (el && !String(el.value || "").trim()) el.value = "";
  });
}

function track(event, payload = {}, eventId) {
  if (window.OmoTracking) {
    window.OmoTracking.trackMeta(event, payload, eventId);
    return;
  }
  try {
    if (typeof window.fbq === "function") window.fbq("track", event, payload);
  } catch (_) {}
}

function trackCustom(event, payload = {}) {
  try {
    if (typeof window.fbq === "function") window.fbq("trackCustom", event, payload);
  } catch (_) {}
}

function setFieldError(id, message) {
  const input = document.getElementById(id);
  const err = document.querySelector(`[data-error-for="${id}"]`);
  if (input) {
    input.setAttribute("aria-invalid", message ? "true" : "false");
    input.classList.toggle("is-invalid", Boolean(message));
    input.classList.toggle("tt-error", Boolean(message));
  }
  if (err) {
    err.hidden = !message;
    err.textContent = message || "";
  }
}

function clearFieldErrors() {
  $$("[data-error-for]").forEach((el) => {
    el.hidden = true;
    el.textContent = "";
  });
  $$(".tt-input, .ck-field input").forEach((el) => {
    el.removeAttribute("aria-invalid");
    el.classList.remove("is-invalid");
    el.classList.remove("tt-error");
  });
}

function firstInvalidField(values) {
  if (!values.name.trim()) return { id: "name", message: "Informe o nome." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return { id: "email", message: "E-mail inválido." };
  if (onlyDigits(values.phone).length < 10) return { id: "phone", message: "Telefone incompleto." };
  const cpfError = cpfMessage(values.cpf, true);
  if (cpfError) return { id: "cpf", message: cpfError };
  if (onlyDigits(values.zipCode).length !== 8) return { id: "cep", message: "CEP deve ter 8 dígitos." };
  if (state.cepLoading) return { id: "cep", message: "Aguarde a busca do CEP." };
  if (!state.cepResolved) return { id: "cep", message: "Verifique o CEP informado." };
  if (!values.street) return { id: "street", message: "Preencha o endereço (rua/av.) ou verifique o CEP." };
  if (!values.number) return { id: "number", message: "Informe o número do endereço." };
  if (!values.neighborhood) return { id: "neighborhood", message: "Informe o bairro." };
  if (!values.city) return { id: "city", message: "Informe a cidade." };
  if (!values.state) return { id: "state", message: "Selecione o estado (UF)." };
  return null;
}

function lockScroll(on) {
  document.documentElement.classList.toggle("scroll-lock", on);
  document.body.style.overflow = on ? "hidden" : "";
}

function selectedKitHtml() {
  return KITS.map((kit) => {
    const on = selectedKit() && kit.id === state.kitId ? " on" : "";
    const hot = kit.featured ? " hot" : "";
      const offer = couponForKit(kit);
      const sale = offer ? round2(kit.price - offer.amount) : kit.price;
      return `<button type="button" class="kit${on}${hot}" data-kit="${kit.id}">
      ${kit.badge ? `<span class="badge badge-${kit.badgeTone || "hot"}">${kit.badge}</span>` : ""}
      <span><strong>${kit.title}</strong><br><small>${kit.subtitle}</small></span>
      <span><span class="old">${money(kit.compare)}</span><b>${money(sale)}</b></span>
    </button>`;
  }).join("");
}

function renderOffer() {
  const kit = selectedKit() || KITS[1];
  paintCoupons();
  const sale = saleOf(kit.price);
  const off = kit.compare > 0 ? Math.round(((kit.compare - sale) / kit.compare) * 100) : 0;
  $$("[data-kit]").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.kit === kit.id ? "true" : "false");
  });
  $$("[data-live-price]").forEach((el) => {
    el.textContent = money(sale);
  });
  $$("[data-live-compare]").forEach((el) => {
    el.textContent = money(kit.compare);
  });
  $$("[data-live-off]").forEach((el) => {
    el.textContent = String(off);
  });
  $$("[data-live-title]").forEach((el) => {
    el.textContent = kit.headline || kit.title;
  });
  $$("[data-live-note]").forEach((el) => {
    el.textContent = kit.note || "";
  });
  $$("[data-live-dosers]").forEach((el) => {
    el.textContent = String(kit.dosers || kit.qty);
  });
  $$("[data-live-spec]").forEach((el) => {
    el.textContent = kit.spec || kit.unitsLabel;
  });
  $$("[data-live-volume]").forEach((el) => {
    el.textContent = kit.volume || "";
  });
  const anchor = KITS[0];
  const anchorOff = anchor.compare > 0 ? Math.round(((anchor.compare - anchor.price) / anchor.compare) * 100) : 0;
  $$("[data-anchor-price]").forEach((el) => {
    el.textContent = money(anchor.price);
  });
  $$("[data-anchor-compare]").forEach((el) => {
    el.textContent = money(anchor.compare);
  });
  $$("[data-anchor-off]").forEach((el) => {
    el.textContent = String(anchorOff);
  });
  $$("[data-anchor-save]").forEach((el) => {
    el.textContent = `Economize ${money(round2(anchor.compare - anchor.price))}`;
  });
  $$("[data-buy-line]").forEach((el) => {
    el.textContent = `${money(anchor.price)} | Frete grátis`;
  });
  $$("[data-kit-sale]").forEach((el) => {
    const item = KITS.find((kitItem) => kitItem.id === el.dataset.kitSale);
    if (!item) return;
    const offer = couponForKit(item);
    el.textContent = money(offer ? round2(item.price - offer.amount) : item.price);
  });
  $$("[data-kit-save]").forEach((el) => {
    const item = KITS.find((kitItem) => kitItem.id === el.dataset.kitSave);
    if (!item) return;
    const offer = couponForKit(item);
    const sale = offer ? round2(item.price - offer.amount) : item.price;
    el.textContent = `Economize ${money(Math.max(0, round2(item.compare - sale)))}`;
  });
  $$("[data-kit-unit]").forEach((el) => {
    const item = KITS.find((kitItem) => kitItem.id === el.dataset.kitUnit);
    if (!item?.qty) return;
    const offer = couponForKit(item);
    const sale = offer ? round2(item.price - offer.amount) : item.price;
    const cents = Math.round(sale * 100);
    el.hidden = cents % item.qty !== 0;
    if (!el.hidden) el.textContent = `${money(cents / item.qty / 100)} por galão`;
  });
  $$("[data-kit-off]").forEach((el) => {
    const item = KITS.find((kitItem) => kitItem.id === el.dataset.kitOff);
    const offer = item ? couponForKit(item) : null;
    el.hidden = !offer;
    el.textContent = offer ? `${offer.code} − ${money(offer.amount)}` : "";
  });
  $$("[data-kit-image]").forEach((img) => {
    if (!kit.image || img.hasAttribute("data-gallery-hero")) return;
    img.src = kit.image;
    img.alt = kit.headline || kit.title;
  });
  $$("[data-cart-total]").forEach((el) => {
    el.textContent = state.inCart ? money(payable()) : money(sale);
  });
  const count = (state.inCart ? state.qty : 0) + shopExtraCount();
  $$(".bag-count").forEach((bag) => {
    bag.textContent = String(count);
    bag.hidden = count < 1;
  });
  $$("[data-shop-buy-label]").forEach((el) => {
    el.textContent = count > 0 ? "Ver sacola" : "Compre agora";
  });
}

function upsellCardHtml(id) {
  return `<label class="upsell${state.upsellPo ? " on" : ""}">
    <input type="checkbox" id="${id}" ${state.upsellPo ? "checked" : ""} />
    <img src="${UPSELL.image}" alt="${UPSELL.name}" />
    <span>
      <em>Oferta exclusiva</em>
      <span class="off">${UPSELL.offLabel}</span>
      <strong>${UPSELL.name}</strong>
      <small>${UPSELL.description}</small>
      <span class="old">${money(UPSELL.originalPrice)}</span>
      <span class="now">${money(UPSELL.promoPrice)}</span>
    </span>
  </label>`;
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function sheetTitle(kit) {
  if (kit.id === "kit1") return "OMO Lavanderia Pro · 1 unidade · 7L";
  return kit.headline;
}

function unitCount() {
  return currentKit().qty * state.qty;
}

function itemLabel(count) {
  return `${count} ${count === 1 ? "item" : "itens"}`;
}

function deliveryWindow() {
  const fmt = (offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
  };
  return `Receba até ${fmt(1)} – ${fmt(2)}`;
}

function flashClock() {
  const now = Date.now();
  let until = 0;
  try { until = Number(sessionStorage.getItem("omo_flash_until") || 0); } catch (_) {}
  if (!until || until <= now) {
    until = now + 9 * 60 * 1000;
    try { sessionStorage.setItem("omo_flash_until", String(until)); } catch (_) {}
  }
  const left = Math.max(1, Math.ceil((until - now) / 1000));
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return `00:${mm}:${ss}`;
}

function priceBreak() {
  const kit = currentKit();
  const pay = round2(kit.price * state.qty);
  const compare = round2(kit.compare * state.qty);
  const beforePix = round2(pay / 0.95);
  const productOff = round2(Math.max(compare - beforePix, 0));
  const pixOff = round2(Math.max(beforePix - pay, 0));
  const saved = round2(Math.max(compare - pay, 0) + couponOff());
  const offFinal = compare > 0 ? Math.round(((compare - pay) / compare) * 100) : 0;
  const offProduct = compare > 0 ? Math.round((productOff / compare) * 100) : 0;
  return { pay, compare, beforePix, productOff, pixOff, saved, offFinal, offProduct };
}

function renderCart() {
  renderOffer();
  const body = $("#cart-body");
  const foot = $("#cart-foot");
  if (!body || !foot) return;

  if (!state.inCart && shopExtraCount() === 0) {
    foot.hidden = true;
    body.innerHTML = `<div class="cart-empty">
      <p><strong>Sua sacola está vazia</strong></p>
      <p>Escolha um kit de 7 litros e aproveite a oferta com frete grátis.</p>
      <button type="button" class="drawer-cta" data-open-kits="buy">Ver ofertas</button>
    </div>`;
    return;
  }

  if (!state.inCart) {
    foot.hidden = false;
    body.innerHTML = `<h2 class="sku-title">Sua sacola</h2>${shopDrawerHtml()}${omoKitOptionHtml()}${comfortOfferHtml()}`;
    foot.innerHTML = `
      <div class="sku-total"><span>Total (${itemLabel(shopExtraCount())})</span><b>${money(orderTotal())}</b></div>
      <button type="button" class="drawer-cta" data-go-checkout>Comprar agora</button>`;
    return;
  }

  const kit = currentKit();
  const brk = priceBreak();
  const units = unitCount();
  const thumbs = [
    { id: "kit1", label: "1 Galão · 7L" },
    { id: "kit3", label: "3 Galões · 21L" },
    { id: "kit5", label: "5 Galões · 35L" },
  ];
  foot.hidden = false;
  body.innerHTML = `
    <h2 class="sku-title" id="cart-title">${escapeHtml(sheetTitle(kit))}</h2>
    <div class="sku-top">
      <img src="${kit.image}" alt="${escapeHtml(kit.title)}" />
      <div>
        <p class="sku-flash"><b><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-14h-7l0-6z"/></svg> Oferta Relâmpago</b> <strong class="flash-timer">${flashClock()}</strong></p>
        <p class="sku-return"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 8.4 8 10 4.6-1.6 8-5 8-10V6l-8-4z"/></svg> Devolução gratuita</p>
        <p class="sku-price">${money(brk.pay)} <span>no PIX</span> <img src="/images/icons/pix-logo.webp" alt="" /></p>
        <p class="sku-was"><s>${money(brk.compare)}</s><em>-${brk.offFinal}%</em></p>
      </div>
      <div class="sku-qty">
        <button type="button" data-qty="-1" aria-label="Diminuir">−</button>
        <b>${state.qty}</b>
        <button type="button" data-qty="1" aria-label="Aumentar">+</button>
      </div>
    </div>
    <div class="sku-ship">
      <span>${deliveryWindow()}</span>
      <span class="sku-ship-right"><s>R$ 26,20</s><b>Grátis</b></span>
    </div>
    ${shopDrawerHtml()}
    ${shopExtraCount() ? comfortOfferHtml() : ""}
    <p class="sku-pick">OMO · Escolha seu kit e economize mais (3)</p>
    <div class="sku-thumbs">
      ${thumbs.map((thumb) => {
        const item = KITS.find((entry) => entry.id === thumb.id);
        return `<button type="button" class="${thumb.id === kit.id ? "on" : ""}" data-kit="${thumb.id}">
          <img src="${item.image}" alt="" />
          <span>${thumb.label}</span>
        </button>`;
      }).join("")}
    </div>
  `;

  foot.innerHTML = `
    <div class="sku-total"><span>Total (${itemLabel(shopExtraCount() ? units + shopExtraCount() : units)})</span><b>${money(orderTotal())}</b></div>
    <button type="button" class="drawer-cta" data-go-checkout>Comprar agora</button>
  `;
}

function addressCardHtml(open = false) {
  const values = state.customer;
  if (!values) return "";
  const ship = currentShipping();
  const name = escapeHtml(values.name);
  const cep = escapeHtml(formatCep(values.zipCode));
  const line = escapeHtml(deliveryLine(values));
  return `
    <details class="pix-addr" ${open ? "open" : ""}>
      <summary>
        <span class="pix-addr-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>
        </span>
        <span class="pix-addr-preview">
          <strong>Endereço de entrega</strong>
          <small>${name} · CEP ${cep}</small>
        </span>
      </summary>
      <div class="pix-addr-body">
        <div>
          <p class="pix-addr-label">Destinatário</p>
          <p>${name}</p>
        </div>
        <div>
          <p class="pix-addr-label">Endereço completo</p>
          <p>${line}</p>
          <span class="pix-addr-cep">CEP ${cep}</span>
        </div>
        <p class="pix-addr-ship"><b>Envio:</b> prazo estimado de ${ship.days} após a confirmação do pagamento.</p>
      </div>
    </details>
  `;
}

function summaryHtml() {
  const kit = currentKit();
  const ship = currentShipping();
  return `
    <div class="ck-card">
      <div class="ck-step" style="margin-bottom:14px"><span>5</span><h2>Resumo do valor</h2></div>
      <div class="sum-row">
        <img src="${kit.image || "/lojas/omo/produtos/produto1/imagens/kit3-600.webp"}" alt="" />
        <div>
          <strong>${kit.title}</strong>
          <small style="display:block;color:#6b7280;margin:4px 0">${kit.unitsLabel}</small>
          <span class="old">${money(kit.compare)}</span>
          <span class="now">${money(kit.price)}</span>
        </div>
      </div>
      ${state.upsellPo ? `<div class="sum-row" style="margin-top:12px;padding-top:12px;border-top:1px solid #f3f4f6">
        <img src="${UPSELL.image}" alt="" />
        <div>
          <strong>${UPSELL.name}</strong>
          <p class="now" style="margin:6px 0 0">${money(UPSELL.promoPrice)}</p>
        </div>
      </div>` : ""}
      <div class="lines" style="margin-top:14px">
        <div><span>Produto</span><b>${kit.title}</b></div>
        <div><span>Subtotal</span><b>${money(cartTotal())}</b></div>
        ${couponOff() ? `<div><span>Cupom ${state.coupon}</span><b>− ${money(couponOff())}</b></div>` : ""}
        <div><span>Frete</span><b style="color:#047857">${ship.price === 0 ? "R$ 0,00" : money(ship.price)}</b></div>
        <div class="total"><span>Total</span><b>${money(orderTotal())}</b></div>
      </div>
    </div>
  `;
}

function couponMarkup(code, amount, min, description) {
  const spec = COUPONS.find((item) => item.code === code);
  const soldOut = Boolean(spec?.off);
  const belowMin = currentKit().price * (state.qty || 1) < Number(min);
  const disabled = !spec || soldOut || belowMin;
  const on = state.coupon === code && !disabled;
  const action = soldOut ? "Esgotado" : belowMin ? "Indisp." : on ? "Aplicado" : "Pegar";
  const detail = soldOut ? "Cupom esgotado" : description;
  const label = soldOut ? `Cupom ${code} esgotado` : `Cupom ${code}`;
  const minimumLabel = Number(min) > 0 ? `min. R$ ${min}` : "qualquer kit";
  return `<button class="coupon${soldOut ? " is-soldout" : ""}" type="button" ${disabled ? "disabled" : `data-coupon="${code}"`} aria-pressed="${on ? "true" : "false"}" aria-label="${label}">
    <span class="coupon-value"><span class="coupon-amount"><small>R$</small><strong>${amount}</strong></span><small class="coupon-minimum">${minimumLabel}</small></span>
    <span class="coupon-details"><span class="coupon-code"><strong>${code}</strong><span class="coupon-action">${action}</span></span><small class="coupon-description">${detail}</small></span>
  </button>`;
}

function renderOrderReview() {
  const host = $("#order-review");
  const dock = $("#ck-dock");
  if (!host || !dock) return;
  const kit = currentKit();
  const brk = priceBreak();
  const units = unitCount();
  const ship = currentShipping();
  const shipFree = ship.price === 0;
  host.innerHTML = `
    <section class="ord-card">
      <div class="ord-seller">
        <strong>OMO BRASIL <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#2b7fff"/><path d="m8 12 2.5 2.5L16.5 9" fill="none" stroke="#fff" stroke-width="2"/></svg></strong>
        <button type="button" data-change-product>Alterar produto &gt;</button>
      </div>
      <div class="ord-product">
        <img src="${kit.image}" alt="${escapeHtml(kit.title)}" />
        <div>
          <h3>${escapeHtml(kit.title)}</h3>
          <div class="ord-badges">
            <span class="flash"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-14h-7l0-6z"/></svg> Oferta Relâmpago <strong class="flash-timer">${flashClock()}</strong></span>
            <span><svg width="12" height="12" viewBox="0 0 24 24" fill="#c98a12" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 8.4 8 10 4.6-1.6 8-5 8-10V6l-8-4z"/></svg> Devolução gratuita</span>
          </div>
          <div class="ord-price">
            <div><em>-${brk.offProduct}%</em> <b>${money(brk.beforePix)}</b> <s>${money(brk.compare)}</s></div>
            <small>x${units}</small>
          </div>
        </div>
      </div>
    </section>
    <section class="ord-card">
      <div class="ord-ship">
        <span>${deliveryWindow()}</span>
        <span>${shipFree ? "<s>R$ 26,20</s> <b>Frete grátis</b>" : `<b>${money(ship.price)}</b>`}</span>
      </div>
    </section>
    <section class="ord-card">
      <div class="ord-off">
        <span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ee4d2d" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4Z"/></svg> Descontos do pedido</span>
        <div class="ord-off-right">${shipFree ? "<small>Frete grátis</small>" : ""}− ${money(brk.saved)}</div>
      </div>
    </section>
    <section class="ord-card ord-sum">
      <h3>Resumo do pedido</h3>
      <div class="ord-line"><span>Subtotal do produto</span><b>${money(brk.pay)}</b></div>
      <div class="ord-sub"><span>Preço original</span><span>${money(brk.compare)}</span></div>
      <div class="ord-sub"><span>Desconto no produto</span><b>− ${money(brk.productOff)}</b></div>
      <div class="ord-sub"><span>Desconto no PIX (5%)</span><b>− ${money(brk.pixOff)}</b></div>
      ${couponOff() ? `<div class="ord-sub"><span>Cupom ${escapeHtml(state.coupon)}</span><b>− ${money(couponOff())}</b></div>` : ""}
      ${state.upsellPo ? `<div class="ord-line"><span>${escapeHtml(UPSELL.name)}</span><b>${money(UPSELL.promoPrice)}</b></div>` : ""}
      ${shopEntries().map((item) => `<div class="ord-line"><span>${escapeHtml(item.name)} × ${item.qty}</span><b>${money(round2(item.price * item.qty))}</b></div>`).join("")}
      <div class="ord-line"><span>Subtotal do envio</span><b>${money(ship.price)}</b></div>
      <div class="ord-sub"><span>Taxa de envio</span><span>${money(ship.price)}</span></div>
      <div class="ord-total"><span>Total</span><b>${money(orderTotal())}</b></div>
    </section>
    <section class="ord-card">
      <h3 style="margin:0 0 12px;font-size:16px">Forma de pagamento</h3>
      <div class="ord-pay">
        <div class="ord-pay-main">
          <img src="/images/icons/pix-logo.webp" alt="" />
          <div>
            <strong>PIX <i>5% OFF</i></strong>
            <p>Pagamento instantâneo · Aprovação imediata</p>
            <small><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg> PIX oficial BCB · Sem taxas</small>
          </div>
        </div>
        <span class="ord-radio" aria-hidden="true"></span>
      </div>
    </section>
    <section class="ord-card coupons">
      <h2 class="coupons-header"><span class="coupons-heading">Cupons da loja</span><small>Toque para aplicar</small></h2>
      <div class="coupon-list">
        ${couponMarkup("OMO5", "5", "15", "A partir de R$ 15")}
        ${couponMarkup("PIX7", "7", "50", "A partir de R$ 50")}
        ${couponMarkup("PROMO15", "15", "100", "A partir de R$ 100")}
      </div>
    </section>
    <section class="ord-card ord-protect">
      <h3><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3 5 6v6c0 4.5 3.1 7.4 7 9 3.9-1.6 7-4.5 7-9V6l-7-3Z"/></svg> Proteções da compra</h3>
      <button type="button" class="ord-protect-row" data-open-sheet="protect-sheet">
        <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Pagamentos seguros</span>
        <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3 5 6v6c0 4.5 3.1 7.4 7 9 3.9-1.6 7-4.5 7-9V6l-7-3Z"/></svg>Privacidade de dados</span>
        <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16v10H4z"/><path d="M4 11h16"/></svg>Garantia de reembolso</span>
      </button>
    </section>
  `;
  dock.hidden = false;
  dock.innerHTML = `
    <p class="ck-save">Você está economizando ${money(brk.saved)} nesse pedido.</p>
    <div class="ck-dock-row"><span>Total (${itemLabel(shopExtraCount() ? state.qty + shopExtraCount() : units)})</span><b>${money(orderTotal())}</b></div>
    <button type="button" data-show-address>Adicionar endereço de envio</button>
  `;
}

function scrollCheckoutTop() {
  const active = document.activeElement;
  if (active && active !== document.body && active.closest && active.closest("#checkout")) active.blur();
  const reset = () => {
    ["#checkout", "#checkout-form-view", "#pix-view"].forEach((sel) => {
      const el = $(sel);
      if (el) el.scrollTop = 0;
    });
  };
  reset();
  requestAnimationFrame(reset);
  setTimeout(reset, 60);
}

function showCkStep(step) {
  state.ckStep = step;
  $$("[data-ck-step]").forEach((el) => {
    el.hidden = Number(el.dataset.ckStep) !== step;
  });
  scrollCheckoutTop();
}

function omoKitOptionHtml() {
  const kit = KITS.find((entry) => entry.id === "kit1");
  return `<div class="ttc-item">
        <img src="${kit.image}" alt="${escapeHtml(kit.title)}" />
        <div>
          <p>${escapeHtml(kit.headline || kit.title)}</p>
          <small>Garantia de 30 dias</small>
          <small>${escapeHtml(kit.unitsLabel)}</small>
          <small class="unit">${money(kit.price)} por kit</small>
        </div>
        <button type="button" class="mx-omo-add" data-add-omo="kit1" aria-label="Adicionar ${escapeHtml(kit.title)}">+</button>
      </div>`;
}

function comfortOfferHtml() {
  return `<label class="ttc-offer${state.upsellPo ? " on" : ""}">
        <span class="ttc-offer-kicker">OFERTA NO CARRINHO</span>
        <span class="ttc-offer-row">
          <img src="${UPSELL.image}" alt="${escapeHtml(UPSELL.name)}" />
          <span class="ttc-offer-copy">
            <strong>${escapeHtml(UPSELL.name)}</strong>
            <small>${escapeHtml(UPSELL.description)}</small>
            <b>${money(UPSELL.promoPrice)}</b>
            <em>Adicionar ao pedido</em>
          </span>
          <input type="checkbox" data-upsell-toggle ${state.upsellPo ? "checked" : ""} aria-label="Adicionar ${escapeHtml(UPSELL.name)} ao pedido" />
        </span>
      </label>`;
}

function checkoutCartHtml(mode) {
  const kit = currentKit();
  const ship = currentShipping();
  const charge = chargeBreakdown();
  const productSub = (state.inCart ? kit.price * state.qty : 0);
  const coupon = charge.off / 100;
  const upsell = state.upsellPo ? UPSELL.promoPrice : 0;
  const sub = charge.sub / 100;
  const total = charge.total / 100;
  const closed = state.cartOpen === false ? " is-closed" : "";
  const price = ship.price === 0 ? `<b class="is-free">Grátis</b>` : `<b>${money(ship.price)}</b>`;
  const qty = mode === "pay"
    ? `<b class="ttc-line-price">${money(productSub)}</b>`
    : `<div class="ttc-qty"><button class="minus" type="button" data-qty="-1" aria-label="Diminuir quantidade"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg></button><span>${state.qty}</span><button class="plus" type="button" data-qty="1" aria-label="Aumentar quantidade"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg></button></div>`;
  const showOffers = state.inCart || shopExtraCount() > 0;
  const offer = mode === "pay"
    ? (state.upsellPo ? `<div class="ttc-row ttc-offer-line"><span>${escapeHtml(UPSELL.name)}</span><b>${money(UPSELL.promoPrice)}</b></div>` : "")
    : (showOffers ? comfortOfferHtml() : "");
  const omoOption = mode !== "pay" && !state.inCart && shopExtraCount() > 0 ? omoKitOptionHtml() : "";
  const kitBlock = state.inCart ? `<div class="ttc-item">
        <img src="${kit.image}" alt="${escapeHtml(kit.title)}" />
        <div>
          <p>${escapeHtml(kit.headline || kit.title)}</p>
          <small>Garantia de 30 dias</small>
          <small>${escapeHtml(kit.unitsLabel)}</small>
          <small class="unit">${money(kit.price)} por kit</small>
        </div>
        ${qty}
      </div>` : "";
  const shopBlock = shopEntries().map((item) => `<div class="ttc-item">
        ${item.image ? `<img src="${item.image}" alt="">` : `<span class="mx-art ${item.tone || "bag"}"></span>`}
        <div>
          <p>${escapeHtml(item.name)}</p>
          <small class="unit">${money(item.price)}</small>
        </div>
        <div class="ttc-qty">
          <button class="minus" type="button" data-shop-dec="${item.id}" aria-label="Diminuir ${escapeHtml(item.name)}">−</button>
          <span>${item.qty}</span>
          <button class="plus" type="button" data-shop-add="${item.id}" aria-label="Adicionar ${escapeHtml(item.name)}">+</button>
        </div>
      </div>`).join("");
  return `<div class="ttc-cart${closed}">
    <button class="ttc-cart-toggle" type="button" data-ck-toggle>
      <span><h3>Seu carrinho</h3><span class="ttc-count">${(state.inCart ? state.qty : 0) + shopExtraCount()}</span></span>
      <svg class="chev" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
    </button>
    <div class="ttc-cart-body">
      ${kitBlock}
      ${omoOption}
      ${shopBlock}
      ${offer}
      <hr class="ttc-hr" />
      <div class="ttc-row"><span>Subtotal</span><b>${money(sub)}</b></div>
      ${coupon ? `<div class="ttc-row"><span>Cupom ${escapeHtml(state.coupon)}</span><b>− ${money(coupon)}</b></div>` : ""}
      <div class="ttc-row"><span>Frete (${escapeHtml(ship.name)})</span>${price}</div>
      <hr class="ttc-hr" />
      <div class="ttc-total"><span>Total</span><b>${money(total)}</b></div>
    </div>
  </div>`;
}

function renderCheckout() {
  $$("[data-ck-cart]").forEach((el) => {
    el.innerHTML = checkoutCartHtml(el.dataset.ckCart);
  });
  const ships = $("#ck-ships");
  if (ships) {
    ships.innerHTML = SHIPPING.map((opt) => {
      const on = opt.id === state.shippingId;
      const price = opt.price === 0 ? "Grátis" : money(opt.price);
      return `<button type="button" class="ttc-ship${on ? " on" : ""}" data-ship="${opt.id}">
        <span class="ttc-radio">${on ? "<i></i>" : ""}</span>
        <img src="${opt.logo}" alt="${escapeHtml(opt.name)}" />
        <span><strong>${escapeHtml(opt.name)}</strong><small>${escapeHtml(opt.days)}</small></span>
        <b>${price}</b>
      </button>`;
    }).join("");
  }
  const note = $("#ck-ship-note");
  if (note) {
    const ship = currentShipping();
    const days = /\.$/.test(ship.days) ? ship.days : `${ship.days}.`;
    note.innerHTML = `<strong>${escapeHtml(ship.name)}</strong> — ${escapeHtml(days)}`;
  }
  const inline = $("#lv-pix-total-inline");
  const big = $("#lv-pix-total-big");
  if (inline) inline.textContent = money(orderTotal());
  if (big) big.textContent = money(orderTotal());
  const pay = $("#pay-btn");
  if (pay && !state.submitting && !state.pix) pay.textContent = "IR PARA O PAGAMENTO";
}

let pickIntent = "buy";
let pickId = "";

function paintPicker() {
  $$("[data-pick]").forEach((btn) => {
    const on = btn.dataset.pick === pickId;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const go = $("#kit-picker-go");
  if (go) go.disabled = !pickId;
}

function openKitPicker(intent) {
  pickIntent = intent === "cart" ? "cart" : "buy";
  pickId = "";
  paintPicker();
  const root = $("#kit-picker");
  if (!root) return;
  closeCart();
  root.hidden = false;
  lockScroll(true);
  $("#kit-picker-title")?.focus();
}

function closeKitPicker() {
  const root = $("#kit-picker");
  if (!root) return;
  root.hidden = true;
  const checkout = $("#checkout");
  const cart = $("#cart-drawer");
  if ((!checkout || checkout.hidden) && (!cart || cart.hidden)) lockScroll(false);
}

function confirmKitPick() {
  if (!pickId || !KITS.some((kit) => kit.id === pickId)) return;
  state.kitId = pickId;
  persistKit();
  const intent = pickIntent;
  closeKitPicker();
  if (intent === "cart") {
    addToCart(pickId);
    return;
  }
  addToCart(pickId, { open: false });
  openCheckout();
}

function askKitFirst() {
  openKitPicker("buy");
}

function splitPersonName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { firstName: "", lastName: "" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") || parts[0] };
}

function addToCart(kitId, { open = true } = {}) {
  if (kitId) state.kitId = kitId;
  if (!selectedKit()) {
    askKitFirst();
    return;
  }
  state.inCart = true;
  state.qty = Math.max(1, state.qty || 1);
  state.reserveSeconds = RESERVE_SECONDS;
  persistKit();
  renderOffer();
  if (window.OmoTracking) {
    window.OmoTracking.trackAddToCart({
      contentName: currentKit().title,
      contentId: window.OmoTracking.productId,
      value: cartTotal(),
      numItems: state.qty,
    });
  } else {
    track("AddToCart", {
      value: cartTotal(),
      currency: "BRL",
      content_name: currentKit().title,
      num_items: state.qty,
    });
  }
  if (open) openCart();
}

function buyNow() {
  if (!selectedKit()) {
    askKitFirst();
    return;
  }
  addToCart(state.kitId, { open: true });
}

function openCart() {
  closeCheckout(false);
  renderCart();
  $("#cart-drawer").hidden = false;
  lockScroll(true);
  $("#cart-drawer .sheet-x")?.focus();
}

function closeCart() {
  $("#cart-drawer").hidden = true;
  if ($("#checkout").hidden) lockScroll(false);
}

function openCheckout() {
  if (!state.inCart && shopExtraCount() === 0) {
    askKitFirst();
    return;
  }
  closeCart();
  state.pix = null;
  state.pixSeconds = 600;
  showCheckoutForm();
  const form = $("#checkout-form");
  if (form) form.hidden = false;
  $("#checkout")?.classList.remove("is-address", "is-pix");
  renderCheckout();
  showCkStep(1);
  $("#checkout").hidden = false;
  lockScroll(true);
  if (window.OmoTracking) {
    window.OmoTracking.trackInitiateCheckout({
      contentName: currentKit().title,
      contentId: window.OmoTracking.productId,
      value: orderTotal(),
      numItems: state.qty,
    });
  } else {
    track("InitiateCheckout", { value: orderTotal(), currency: "BRL" });
  }
}

function closeCheckout(unlock = true) {
  $("#checkout").hidden = true;
  if (unlock && $("#cart-drawer").hidden) lockScroll(false);
}

function clearAddress() {
  state.cepResolved = false;
  state.lastCep = "";
  ["street", "number", "complement", "neighborhood", "city", "state"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const fields = $("#address-fields");
  if (fields) fields.hidden = true;
}

let cepToken = 0;
async function lookupCep(cep) {
  const digits = onlyDigits(cep);
  if (digits.length !== 8) return;
  const token = ++cepToken;
  state.cepLoading = true;
  state.cepResolved = false;
  const spin = $("#cep-spin");
  const status = $("#cep-status");
  if (spin) spin.hidden = false;
  if (status) status.hidden = false;
  setFieldError("cep", "");
  try {
    const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    const data = await res.json();
    if (token !== cepToken) return;
    if (!res.ok || data.erro) {
      clearAddress();
      setFieldError("cep", "CEP não encontrado.");
      return;
    }
    if ($("#street")) $("#street").value = data.logradouro || "";
    if ($("#neighborhood")) $("#neighborhood").value = data.bairro || "";
    if ($("#city")) $("#city").value = data.localidade || "";
    if ($("#state")) $("#state").value = data.uf || "";
    state.cepResolved = true;
    state.lastCep = digits;
    const fields = $("#address-fields");
    if (fields) fields.hidden = false;
    const next = data.logradouro ? $("#number") : $("#street");
    next?.focus();
  } catch (_) {
    if (token !== cepToken) return;
    clearAddress();
    setFieldError("cep", "Não foi possível buscar o CEP.");
  } finally {
    if (token === cepToken) {
      state.cepLoading = false;
      if (spin) spin.hidden = true;
      if (status) status.hidden = true;
    }
  }
}

function formValues() {
  return {
    name: $("#name").value.trim(),
    email: $("#email").value.trim().toLowerCase(),
    phone: $("#phone").value,
    cpf: $("#cpf").value,
    zipCode: $("#cep").value,
    street: $("#street").value.trim(),
    number: $("#number").value.trim(),
    complement: $("#complement").value.trim(),
    neighborhood: $("#neighborhood").value.trim(),
    city: $("#city").value.trim(),
    state: $("#state").value,
  };
}

function validate(values) {
  clearFieldErrors();
  const invalid = firstInvalidField(values);
  if (!invalid) return "";
  setFieldError(invalid.id, invalid.message);
  const field = document.getElementById(invalid.id);
  if (field) {
    if (invalid.id === "street" || invalid.id === "number" || invalid.id === "neighborhood") {
      $("#address-fields").hidden = false;
    }
    field.focus({ preventScroll: false });
  }
  return invalid.message;
}

function pickString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function parsePix(payload) {
  const root = payload && payload.data && typeof payload.data === "object" ? payload.data : payload || {};
  const order = root.order && typeof root.order === "object" ? root.order : {};
  const pix = root.pix && typeof root.pix === "object" ? root.pix : {};
  const code = pickString(
    pix.code,
    pix.copy_paste,
    pix.copyPaste,
    pix.emv,
    pix.qrcode,
    pix.qr_code,
    root.copyPaste,
    root.copy_paste,
    root.pixCode,
    payload && payload.pixCode,
    root.qrCode,
  );
  const orderId = pickString(
    root.order_id,
    root.order_uuid,
    root.orderId,
    order.id,
    order.uuid,
    root.uuid,
    root.id,
    payload && payload.orderId,
    payload && payload.order_id,
    payload && payload.id,
  );
  const qr =
    pix.qr_code_base64 ||
    pix.qrcode_base64 ||
    pix.qrcode_image ||
    pix.qr_code_image ||
    root.pixQrCode ||
    payload.pixQrCode ||
    "";
  return { code, orderId, qr };
}

function pixImageSrc(qr) {
  if (!qr) return "";
  if (qr.startsWith("data:") || qr.startsWith("http")) return qr;
  return `data:image/png;base64,${qr}`;
}

async function resolvePixQrSrc(pix) {
  const fromApi = pixImageSrc(pix.qr);
  if (fromApi && !fromApi.includes("qrserver.com")) return fromApi;
  if (pix.code && typeof window.generatePixQr === "function") {
    try {
      return await window.generatePixQr(pix.code);
    } catch (_) {}
  }
  if (pix.code) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=2&data=${encodeURIComponent(pix.code)}`;
  }
  return fromApi;
}

function showPixView() {
  const form = $("#checkout-form-view");
  const pix = $("#pix-view");
  const root = $("#checkout");
  if (form) form.hidden = true;
  if (pix) pix.hidden = false;
  if (root) root.classList.remove("is-pix");
  scrollCheckoutTop();
}

function showCheckoutForm() {
  const form = $("#checkout-form-view");
  const pix = $("#pix-view");
  const root = $("#checkout");
  if (pix) pix.hidden = true;
  if (form) form.hidden = false;
  if (root) root.classList.remove("is-pix");
  scrollCheckoutTop();
}

function preparePixScreen() {
  const loading = $("#lv-pix-loading");
  const img = $("#lv-pix-qr");
  const code = $("#lv-pix-code");
  const status = $("#lv-pix-status-text");
  if (loading) loading.hidden = false;
  if (img) {
    img.hidden = true;
    img.removeAttribute("src");
  }
  if (code) code.textContent = "Gerando código PIX...";
  if (status) status.textContent = "Aguardando pagamento";
  const timer = $("#lv-pix-timer");
  if (timer) timer.textContent = "10:00";
  renderCheckout();
}

async function renderPix(pix, total) {
  const qr = await resolvePixQrSrc(pix);
  state.pixSeconds = 600;
  const loading = $("#lv-pix-loading");
  const img = $("#lv-pix-qr");
  const code = $("#lv-pix-code");
  const timer = $("#lv-pix-timer");
  if (loading) loading.hidden = Boolean(qr);
  if (img) {
    if (qr) {
      img.src = qr;
      img.hidden = false;
    } else {
      img.hidden = true;
    }
  }
  if (code) code.textContent = pix.code || "QR Code indisponível. Tente gerar novamente.";
  if (timer) timer.textContent = formatTimer(state.pixSeconds);
  const inline = $("#lv-pix-total-inline");
  const big = $("#lv-pix-total-big");
  if (inline) inline.textContent = money(total);
  if (big) big.textContent = money(total);
  renderCheckout();
  showPixView();
}

async function renderPixLegacy(pix, total) {
  const qr = await resolvePixQrSrc(pix);
  const reserved = formatTimer(state.reserveSeconds);
  const panel = $("#pix-panel");
  if (!panel) return;
  panel.innerHTML = `
    <div class="pix-page">
      <div class="pix-hero">
        <strong>Falta só pagar no app do banco</strong>
        <p>Cole o código ou escaneie o QR — leva menos de 1 minuto</p>
      </div>
      <div class="pix-reserve" id="pix-reserve">
        <p>Seu pedido está reservado</p>
        <p>Restam <strong id="pix-timer">${reserved}</strong> para garantir o desconto de hoje.</p>
      </div>
      <div class="pix-box">
        <img src="/assets/omo/logo-omo.svg" alt="OMO" class="pix-logo" />
        <h2>Pague agora para garantir seu pedido</h2>
        <p class="pix-amount">${money(total)}</p>
        <div id="pix-qr-section" class="pix-qr-wrap">
          ${qr ? `<div class="pix-qr-card"><img id="pix-qr" src="${qr}" width="280" height="280" alt="QR Code PIX" /></div>` : `<p class="pix-qr-missing">QR Code indisponível. Use o código copia-e-cola abaixo.</p>`}
          <p>Abra o app do banco → PIX → Ler QR Code</p>
        </div>
        <div class="pix-copy">
          <p><strong>Ou copie o código PIX abaixo</strong></p>
          <div class="pix-copy-row">
            <textarea id="pix-code" readonly>${escapeHtml(pix.code)}</textarea>
            <button class="ck-pay" id="copy-pix" type="button" title="Copiar código PIX">Copiar</button>
          </div>
          <p class="pix-copied" id="pix-copied" hidden>Código copiado!</p>
        </div>
        <ol class="timeline">
          <li><i class="dot ok"></i> Pedido criado</li>
          <li><i class="dot on"></i> Aguardando pagamento</li>
          <li><i class="dot"></i> Pagamento confirmado</li>
          <li><i class="dot"></i> Pedido enviado</li>
        </ol>
        <ol class="pix-how">
          <li>Copie ou escaneie o PIX</li>
          <li>Realize o pagamento no seu banco</li>
          <li>A confirmação ocorre em até 1 minuto</li>
          <li>Seu pedido será separado automaticamente</li>
        </ol>
        <div class="pix-check">
          <p id="pix-status">Verificando pagamento automaticamente...</p>
          ${pix.orderId ? `<p class="pix-order">Pedido: ${escapeHtml(pix.orderId)}</p>` : ""}
        </div>
        <button class="ck-pay" id="already-paid" type="button">✓ Já paguei</button>
        <button class="ghost-cta" id="edit-order" type="button">Editar dados do pedido</button>
      </div>
      ${addressCardHtml(true)}
    </div>
  `;
  const html = summaryHtml();
  const summaryPix = $("#ck-summary-pix");
  if (summaryPix) summaryPix.innerHTML = html;
  showPixView();
}

function pixErrorMessage(data) {
  const base = (data && (data.message || data.error)) || "Não foi possível gerar o PIX.";
  const errors = data && data.errors;
  if (!errors || typeof errors !== "object") return base;
  const details = [];
  for (const [key, value] of Object.entries(errors)) {
    const list = Array.isArray(value) ? value : [value];
    for (const item of list) {
      if (item) details.push(String(item));
    }
    if (!list.length && key) details.push(key);
  }
  if (!details.length) return base;
  if (base === "Erro de validação") return details.join(" ");
  return `${base} ${details.join(" ")}`;
}

async function createPix(ev) {
  ev.preventDefault();
  if (state.submitting) return;
  const values = formValues();
  const error = validate(values);
  const errEl = $("#form-error");
  if (errEl) errEl.textContent = error;
  if (error) {
    const invalid = firstInvalidField(values);
    if (invalid && ["name", "email", "phone", "cpf"].includes(invalid.id)) showCkStep(1);
    else showCkStep(2);
    return;
  }

  state.customer = values;
  const kit = currentKit();
  const chargeCents = catalogChargeCents();
  const total = chargeCents / 100;
  const productId = state.productId || FRUITFY_PRODUCT_ID;
  const products = [
    {
      id: kit.id,
      name: kit.title,
      quantity: state.qty,
      priceInCents: Math.round(kit.price * 100),
    },
  ];
  const bumps = [];
  if (state.upsellPo) {
    products.push({
      id: UPSELL.id,
      name: UPSELL.name,
      quantity: 1,
      priceInCents: Math.round(UPSELL.promoPrice * 100),
    });
    bumps.push({
      id: UPSELL.id,
      name: UPSELL.name,
      value: UPSELL.promoPrice,
      quantity: 1,
    });
  }
  const ship = currentShipping();
  if (ship.price > 0) {
    products.push({
      id: "shipping-express",
      name: ship.name,
      quantity: 1,
      priceInCents: Math.round(ship.price * 100),
    });
  }
  const items = [{ id: productId, value: chargeCents, quantity: 1 }];

  state.submitting = true;
  const payBtn = $("#pay-btn");
  if (payBtn) payBtn.textContent = "GERANDO PIX...";
  preparePixScreen();
  showPixView();

  try {
    const res = await fetch("/api/pix/charge", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: values.name,
        email: values.email,
        phone: onlyDigits(values.phone).length <= 11 ? `55${onlyDigits(values.phone)}` : onlyDigits(values.phone),
        cpf: onlyDigits(values.cpf),
        zipCode: onlyDigits(values.zipCode),
        street: values.street,
        number: values.number,
        complement: values.complement,
        neighborhood: values.neighborhood,
        city: values.city,
        state: values.state,
        kitName: kit.title,
        kitId: kit.id,
        quantity: state.qty,
        coupon: state.coupon || "",
        upsell: state.upsellPo,
        chargeKind: "order",
        items,
        products,
        bumps,
        shippingMethod: ship.id,
        shippingPrice: ship.price,
        ...trackingPayload(),
      }),
    });
    const raw = await res.text();
    let data = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error("Resposta inválida da API PIX.");
    }
    if (!res.ok) throw new Error(pixErrorMessage(data));
    const pix = parsePix(data);
    if (!pix.code) throw new Error("PIX gerado, mas o código não veio da Fruitfy.");
    state.pix = pix;
    await renderPix(pix, total);
    const person = splitPersonName(values.name);
    if (window.OmoTracking) {
      window.OmoTracking.trackAddPaymentInfo({
        contentName: kit.title,
        value: total,
        orderId: pix.orderId,
        firstName: person.firstName,
        lastName: person.lastName,
        email: values.email,
        phone: values.phone,
      });
    } else {
      track("AddPaymentInfo", { value: total, currency: "BRL" });
    }
    if (pix.orderId) startPaymentPoll(pix.orderId, total);
  } catch (err) {
    if (errEl) errEl.textContent = err instanceof Error ? err.message : "Erro ao gerar o PIX.";
    showCheckoutForm();
    showCkStep(2);
  } finally {
    state.submitting = false;
    const pay = $("#pay-btn");
    if (pay && !state.pix) pay.textContent = "IR PARA O PAGAMENTO";
  }
}

const PAID_STATUS = new Set([
  "paid",
  "approved",
  "pago",
  "completed",
  "confirmed",
  "payment_received",
  "payment_approved",
  "paid_out",
  "succeeded",
  "authorized",
  "autorizado",
]);
const FAILED_STATUS = new Set([
  "refused",
  "rejected",
  "cancelled",
  "canceled",
  "refunded",
  "chargeback",
  "failed",
  "expired",
]);

let paymentPollTimer = 0;
let paymentPollInFlight = false;
let paidRedirectStarted = false;
let activePollOrderId = "";
let activePollValue = 0;
let paymentWatchBound = false;

function persistPendingPix(orderId, value) {
  try {
    sessionStorage.setItem(
      "omo:pending_pix",
      JSON.stringify({ orderId, value, kitTitle: currentKit().title, qty: state.qty }),
    );
  } catch (_) {}
}

function clearPendingPix() {
  try {
    sessionStorage.removeItem("omo:pending_pix");
  } catch (_) {}
}

function isPaidStatusValue(value) {
  return typeof value === "string" && PAID_STATUS.has(value.trim().toLowerCase());
}

function isFailedStatusValue(value) {
  return typeof value === "string" && FAILED_STATUS.has(value.trim().toLowerCase());
}

function payloadHasPaidSignal(value, depth = 0) {
  if (!value || typeof value !== "object" || Array.isArray(value) || depth > 6) return false;
  const paidAmount = Number(value.total_paid_amount ?? value.totalPaidAmount ?? 0);
  if (
    value.is_paid === true ||
    value.paid === true ||
    value.payment_confirmed === true ||
    value.event === "order_paid" ||
    value.paid_at ||
    value.paidAt ||
    value.payment_confirmed_at ||
    (Number.isFinite(paidAmount) && paidAmount > 0)
  ) {
    return true;
  }
  const keys = ["status", "payment_status", "paymentStatus", "order_status", "transaction_status"];
  for (const key of keys) {
    if (isPaidStatusValue(value[key])) return true;
  }
  for (const child of Object.values(value)) {
    if (payloadHasPaidSignal(child, depth + 1)) return true;
  }
  return false;
}

function payloadHasFailedSignal(value, depth = 0) {
  if (!value || typeof value !== "object" || Array.isArray(value) || depth > 6) return false;
  if (payloadHasPaidSignal(value, depth)) return false;
  const keys = ["status", "payment_status", "paymentStatus", "order_status", "transaction_status"];
  for (const key of keys) {
    if (isFailedStatusValue(value[key])) return true;
  }
  for (const child of Object.values(value)) {
    if (payloadHasFailedSignal(child, depth + 1)) return true;
  }
  return false;
}

function stopPaymentPoll() {
  if (paymentPollTimer) {
    window.clearInterval(paymentPollTimer);
    paymentPollTimer = 0;
  }
}

function confirmPaidAndRedirect(orderId, value) {
  if (paidRedirectStarted || !orderId) return;
  paidRedirectStarted = true;
  stopPaymentPoll();
  const customer = state.customer || {};
  const amount = Number(value) || catalogChargeCents() / 100;
  const person = splitPersonName(customer.name || "");
  const payload = {
    orderId,
    orderNumber: String(orderId).slice(0, 8).toUpperCase(),
    productName: currentKit().title,
    productPrice: amount,
    amountPaid: amount,
    feeAmount: COMPLETION_FEE,
    feeReason: "processamento",
    paymentUrl: "#pagamento",
    productId: state.productId || FRUITFY_PRODUCT_ID,
    qty: state.qty,
    kitId: currentKit().id,
    status: "paid",
    createdAt: Date.now(),
    customer: {
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      cpf: customer.cpf || "",
      zipCode: customer.zipCode || "",
      street: customer.street || "",
      number: customer.number || "",
      complement: customer.complement || "",
      neighborhood: customer.neighborhood || "",
      city: customer.city || "",
      state: customer.state || "",
    },
    tracking: {},
  };
  try {
    payload.tracking = trackingPayload();
  } catch (_) {}
  try {
    const raw = JSON.stringify(payload);
    sessionStorage.setItem(PAID_ORDER_KEY, raw);
    localStorage.setItem(PAID_ORDER_KEY, raw);
    const formRaw = JSON.stringify(payload.customer);
    sessionStorage.setItem(FORM_STORAGE, formRaw);
    localStorage.setItem(FORM_STORAGE, formRaw);
  } catch (_) {}
  clearPendingPix();
  const statusEl = $("#lv-pix-status-text") || $("#pix-status");
  if (statusEl) statusEl.textContent = "Pagamento confirmado. Abrindo a próxima etapa…";
  try {
    if (window.OmoTracking) {
      void window.OmoTracking.trackOrderPaid({
        orderId,
        value: amount,
        contentName: currentKit().title,
        contentId: window.OmoTracking.productId,
        numItems: state.qty,
        email: customer.email,
        phone: customer.phone,
        firstName: person.firstName,
        lastName: person.lastName,
      });
    } else {
      track("Purchase", { value: amount, currency: "BRL" });
    }
  } catch (_) {}
  const params = new URLSearchParams(location.search);
  params.set("parent_order", orderId);
  params.set("order", orderId);
  params.set("status", "paid");
  if (person.firstName) params.set("first_name", person.firstName);
  window.location.replace(`${UPSELL_PATH}?${params.toString()}`);
}

function primaryOrderStatus(data) {
  const root = data && typeof data === "object" ? data : {};
  const nested = root.data && typeof root.data === "object" ? root.data : {};
  const order =
    (nested.order && typeof nested.order === "object" && nested.order) ||
    (root.order && typeof root.order === "object" && root.order) ||
    nested;
  return pickString(order.status, order.payment_status, nested.status, root.status).toLowerCase();
}

async function fetchOrderPayload(orderId) {
  const urls = [
    `/api/order/${encodeURIComponent(orderId)}`,
    `/.netlify/functions/order?id=${encodeURIComponent(orderId)}`,
  ];
  let last = {};
  for (const url of urls) {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "Cache-Control": "no-store" },
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    last = data;
    if (res.ok) return data;
    const message = String((data && data.message) || "");
    if (/n[aã]o informado/i.test(message)) continue;
    if (!message) continue;
    return data;
  }
  return last;
}

async function checkPaymentOnce(orderId, value) {
  if (!orderId || paidRedirectStarted) return false;
  const data = await fetchOrderPayload(orderId);
  const statusEl = $("#lv-pix-status-text") || $("#pix-status");
  const status = primaryOrderStatus(data);
  if (isFailedStatusValue(status)) {
    if (statusEl) statusEl.textContent = "Pagamento não confirmado.";
    stopPaymentPoll();
    return false;
  }
  if (isPaidStatusValue(status) || payloadHasPaidSignal(data)) {
    confirmPaidAndRedirect(orderId, value);
    return true;
  }
  if (statusEl) statusEl.textContent = "Aguardando pagamento · verificação a cada 1 segundo";
  return false;
}

function kickPaymentCheck() {
  if (!activePollOrderId || paidRedirectStarted || paymentPollInFlight) return;
  paymentPollInFlight = true;
  void checkPaymentOnce(activePollOrderId, activePollValue)
    .catch(() => {})
    .finally(() => {
      paymentPollInFlight = false;
    });
}

function bindPaymentWatch() {
  if (paymentWatchBound) return;
  paymentWatchBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") kickPaymentCheck();
  });
  window.addEventListener("focus", kickPaymentCheck);
  window.addEventListener("pageshow", kickPaymentCheck);
}

function startPaymentPoll(orderId, value) {
  if (!orderId || paidRedirectStarted) return;
  stopPaymentPoll();
  activePollOrderId = orderId;
  activePollValue = value;
  persistPendingPix(orderId, value);
  bindPaymentWatch();
  const tick = async () => {
    if (paidRedirectStarted || paymentPollInFlight || activePollOrderId !== orderId) return;
    paymentPollInFlight = true;
    try {
      await checkPaymentOnce(orderId, value);
    } catch (_) {}
    paymentPollInFlight = false;
  };
  void tick();
  paymentPollTimer = window.setInterval(tick, POLL_MS);
}

function bindUpsell(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("change", () => {
    state.upsellPo = el.checked;
    renderCart();
    renderCheckout();
  });
}

function shopeeMobileCaptions() {
  const h2 = document.querySelector("#avaliacoes .reviews-heading h2");
  if (h2) h2.textContent = "Avaliações do produto (24,4mil)";
  const sub = document.querySelector("#avaliacoes .reviews-heading p");
  if (sub) sub.hidden = true;
  const ver = document.querySelector("#avaliacoes .reviews-verified");
  if (ver) ver.textContent = "Ver mais";

  const reviews = document.getElementById("avaliacoes");
  if (reviews && !reviews.querySelector(".shp-chips")) {
    const chips = document.createElement("div");
    chips.className = "shp-chips";
    chips.innerHTML = "<span>Ótimo produto (15)</span><span>Entrega rápida (10)</span><span>Chegou no prazo (7)</span>";
    reviews.querySelector(".reviews-heading")?.after(chips);
  }

  const photos = reviews?.querySelector(".reviews-module__rkvcnq__photoSection");
  if (photos && reviews) {
    const title = photos.querySelector("h3");
    if (title) title.textContent = "Galeria do Comprador";
    const pager = reviews.querySelector(".pagination");
    if (pager) pager.after(photos);
    else reviews.appendChild(photos);
  }

  document.querySelectorAll("#avaliacoes .review-card").forEach((card) => {
    const btn = card.querySelector(".review-meta button");
    const header = card.querySelector(".review-card-header");
    if (btn && header && !btn.classList.contains("shp-util")) {
      btn.classList.add("shp-util");
      btn.textContent = "Útil";
      header.appendChild(btn);
    }
    const item = card.querySelector(".review-meta span");
    if (item) item.hidden = true;
  });

  const about = document.querySelector("main .product-about");
  const mix = document.getElementById("mixmor");
  if (about && mix) mix.after(about);
  document.querySelectorAll(".product-about-section").forEach((details) => {
    details.addEventListener("toggle", () => {
      if (details.open) return;
      requestAnimationFrame(() => {
        const summary = details.querySelector("summary");
        const bar = document.getElementById("buybar");
        if (!summary || !bar) return;
        const limit = bar.getBoundingClientRect().top - 12;
        const rect = summary.getBoundingClientRect();
        const overlap = rect.bottom - limit;
        if (overlap > 0 && rect.top < window.innerHeight) {
          window.scrollBy({ top: overlap, behavior: "auto" });
        }
      });
    });
  });

  document.querySelector(".shp-heart")?.addEventListener("click", () => {
    document.querySelector("[data-save]")?.click();
  });
  document.querySelector(".shp-back")?.addEventListener("click", () => {
    if (history.length > 1) history.back();
  });
}

async function boot() {
  shopeeMobileCaptions();
  persistUtms();
  restoreKit();
  restoreShop();
  paintShop();
  restoreForm();
  renderOffer();
  renderCart();
  if (window.OmoTracking) {
    window.OmoTracking.trackViewContent({
      contentName: "OMO Lavanderia Profissional 7L",
      contentIds: [window.OmoTracking.productId],
      value: currentKit().price,
    });
  } else {
    track("ViewContent", {
      content_name: "OMO Lavanderia Profissional 7L",
      value: currentKit().price,
      currency: "BRL",
    });
  }

  try {
    const pending = JSON.parse(sessionStorage.getItem("omo:pending_pix") || "null");
    if (pending && pending.orderId) startPaymentPoll(pending.orderId, pending.value);
  } catch (_) {}

  window.setInterval(() => {
    if (state.reserveSeconds > 0 && (state.inCart || state.pix)) {
      state.reserveSeconds -= 1;
      const clock = $(".timer-clock");
      const bar = $(".timer-bar i");
      const pixClock = $("#pix-timer");
      if (clock) clock.textContent = formatTimer(state.reserveSeconds);
      if (bar) bar.style.width = `${Math.max((state.reserveSeconds / RESERVE_SECONDS) * 100, 8)}%`;
      if (pixClock) pixClock.textContent = formatTimer(state.reserveSeconds);
    }
    if (state.pix && state.pixSeconds > 0) {
      state.pixSeconds -= 1;
      const pixLeft = $("#lv-pix-timer");
      if (pixLeft) pixLeft.textContent = formatTimer(state.pixSeconds);
    }
  }, 1000);

  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    const lightbox = $("#lightbox");
    if (lightbox && !lightbox.hidden) {
      lightbox.hidden = true;
      return;
    }
    if (!$("#shp-find")?.hidden) {
      closeFind();
      return;
    }
    if (!$("#kit-picker")?.hidden) {
      closeKitPicker();
      return;
    }
    if (!$("#checkout").hidden) {
      closeCheckout();
      return;
    }
    if (!$("#shop-view")?.hidden) {
      $("#shop-view").hidden = true;
      document.body.classList.remove("shop-open");
      return;
    }
    if (!$("#cart-drawer").hidden) closeCart();
  });

  $("#shp-find-input")?.addEventListener("input", (ev) => paintFind(ev.target.value));
  $("#checkout-form")?.addEventListener("input", persistForm);
  $("#checkout-form")?.addEventListener("change", persistForm);

  document.addEventListener("click", (ev) => {
    const openChat = ev.target.closest("[data-open-sheet='chat-sheet']");
    if (openChat) {
      const sheet = document.getElementById("chat-sheet");
      if (sheet) sheet.hidden = false;
    }
    if (ev.target.closest("[data-open-search]")) {
      openFind();
      return;
    }
    if (ev.target.closest("[data-close-search]")) {
      closeFind();
      return;
    }
    if (ev.target.closest("[data-find-mix]")) {
      closeFind();
      const shop = $("#shop-view");
      if (shop) {
        shop.hidden = false;
        shop.scrollTop = 0;
        document.body.classList.add("shop-open");
      }
      return;
    }
    const live = ev.target.closest("[data-shop-live]");
    if (live) {
      if (live.classList.contains("on")) {
        shopToast("Você já está inscrito");
        return;
      }
      live.classList.add("on");
      live.textContent = "Inscrito";
      const note = live.closest(".mx-live")?.querySelector("small");
      if (note) note.textContent = "Você foi inscrito";
      shopToast("Você foi inscrito nas ofertas do dia");
      return;
    }
    const shopBuy = ev.target.closest("[data-shop-buy]");
    if (shopBuy) {
      const count = (state.inCart ? state.qty : 0) + shopExtraCount();
      if (count > 0) openCart();
      else shopToast("Adicione um produto na sacola");
      return;
    }
    const follow = ev.target.closest("[data-shop-follow]");
    if (follow) {
      follow.classList.toggle("on");
      follow.textContent = follow.classList.contains("on") ? "Seguindo" : "+ Seguir";
      return;
    }
    const shopAdd = ev.target.closest("[data-shop-add]");
    if (shopAdd) {
      addShop(shopAdd.dataset.shopAdd, 1);
      return;
    }
    const shopDec = ev.target.closest("[data-shop-dec]");
    if (shopDec) {
      addShop(shopDec.dataset.shopDec, -1);
      return;
    }
    const shopTab = ev.target.closest("[data-shop-tab]");
    if (shopTab) {
      state.shopCat = "";
      showShopTab(shopTab.dataset.shopTab);
      paintShop();
      return;
    }
    const shopCat = ev.target.closest("[data-shop-cat]");
    if (shopCat) {
      state.shopCat = shopCat.dataset.shopCat || "";
      showShopTab("produtos");
      paintShop();
      return;
    }
    if (ev.target.closest("[data-open-shop]")) {
      const shop = $("#shop-view");
      if (shop) {
        shop.hidden = false;
        shop.scrollTop = 0;
        document.body.classList.add("shop-open");
      }
      return;
    }
    if (ev.target.closest("[data-close-shop]")) {
      const shop = $("#shop-view");
      if (shop) shop.hidden = true;
      document.body.classList.remove("shop-open");
      if (!ev.target.closest("[data-buy-now]") && !ev.target.closest("[data-add-cart]")) return;
    }
    const kitBtn = ev.target.closest("[data-kit]");
    if (kitBtn) {
      state.kitId = kitBtn.dataset.kit;
      persistKit();
      renderOffer();
      trackCustom("SelectKit", { content_name: currentKit().title, value: currentKit().price, currency: "BRL" });
      if (!$("#cart-drawer").hidden) renderCart();
      if (!$("#checkout").hidden) renderCheckout();
      return;
    }
    const couponBtn = ev.target.closest("[data-coupon]");
    if (couponBtn && !couponBtn.disabled) {
      const code = couponBtn.dataset.coupon;
      state.couponLock = true;
      state.coupon = state.coupon === code ? "" : code;
      $$("[data-coupon]").forEach((btn) => {
        const on = btn.dataset.coupon === state.coupon;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        const action = btn.querySelector(".coupon-action");
        if (action && !btn.disabled) action.textContent = on ? "Aplicado" : "Pegar";
      });
      renderOffer();
      renderCart();
      renderCheckout();
      const exit = $("#exit-coupon");
      if (exit && couponBtn.closest("#exit-coupon")) exit.hidden = true;
      return;
    }
    const pickBtn = ev.target.closest("[data-pick]");
    if (pickBtn && pickBtn.closest("#kit-picker")) {
      pickId = pickBtn.dataset.pick || "";
      paintPicker();
      return;
    }
    if (ev.target.closest("[data-confirm-kit]")) {
      confirmKitPick();
      return;
    }
    if (ev.target.closest("[data-close-picker]")) {
      closeKitPicker();
      return;
    }
    if (ev.target.closest("[data-open-kits]")) {
      const intent = ev.target.closest("[data-open-kits]").dataset.openKits || "buy";
      openKitPicker(intent);
      return;
    }
    if (ev.target.closest("[data-buy-now]")) {
      openKitPicker("buy");
      return;
    }
    if (ev.target.closest("[data-add-cart]")) {
      openKitPicker("cart");
      return;
    }
    if (ev.target.closest("[data-open-cart]")) {
      openCart();
      return;
    }
    if (ev.target.closest("[data-close-cart]")) {
      closeCart();
      return;
    }
    if (ev.target.closest("[data-go-checkout]")) {
      openCheckout();
      return;
    }
    if (ev.target.closest("[data-change-product]")) {
      closeCheckout(false);
      openCart();
      return;
    }
    if (ev.target.closest("[data-ck-next]")) {
      const values = formValues();
      clearFieldErrors();
      const invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
        ? { id: "email", message: "E-mail inválido." }
        : onlyDigits(values.phone).length < 10
          ? { id: "phone", message: "Telefone incompleto." }
          : !values.name.trim()
            ? { id: "name", message: "Informe o nome." }
            : syncCpf(true)
              ? { id: "cpf", message: syncCpf(true) }
              : null;
      if (invalid) {
        setFieldError(invalid.id, invalid.message);
        document.getElementById(invalid.id)?.focus();
        return;
      }
      showCkStep(2);
      renderCheckout();
      return;
    }
    const back = ev.target.closest("[data-ck-back]");
    if (back) {
      showCheckoutForm();
      state.pix = null;
      showCkStep(Number(back.dataset.ckBack));
      const pay = $("#pay-btn");
      if (pay) pay.textContent = "IR PARA O PAGAMENTO";
      return;
    }
    if (ev.target.closest("[data-ck-toggle]")) {
      state.cartOpen = !state.cartOpen;
      $$(".ttc-cart").forEach((el) => el.classList.toggle("is-closed", !state.cartOpen));
      return;
    }
    if (ev.target.closest("[data-close-checkout]")) {
      if (state.ckStep > 1 && $("#pix-view")?.hidden) {
        showCkStep(state.ckStep - 1);
        return;
      }
      if ($("#pix-view") && !$("#pix-view").hidden) {
        showCheckoutForm();
        state.pix = null;
        showCkStep(2);
        return;
      }
      closeCheckout();
      return;
    }
    const addOmo = ev.target.closest("[data-add-omo]");
    if (addOmo) {
      state.kitId = addOmo.dataset.addOmo || "kit1";
      state.qty = 1;
      state.inCart = true;
      persistKit();
      renderOffer();
      renderCart();
      if (!$("#checkout").hidden) renderCheckout();
      return;
    }
    const qtyBtn = ev.target.closest("[data-qty]");
    if (qtyBtn) {
      const inCheckout = Boolean(qtyBtn.closest("#checkout"));
      const next = state.qty + Number(qtyBtn.dataset.qty);
      if (next < 1) {
        if (inCheckout) return;
        state.inCart = false;
        state.qty = 1;
      } else {
        state.qty = next;
      }
      persistKit();
      renderOffer();
      renderCart();
      if (!$("#checkout").hidden) renderCheckout();
      return;
    }
    const shipBtn = ev.target.closest("[data-ship]");
    if (shipBtn) {
      state.shippingId = shipBtn.dataset.ship;
      renderCheckout();
      return;
    }
    const copyBtn = ev.target.closest("#lv-copy-pix");
    if (copyBtn) {
      const code = ($("#lv-pix-code")?.textContent || "").trim();
      if (!code || code.startsWith("Gerando")) return;
      navigator.clipboard.writeText(code).then(() => {
        const label = copyBtn.querySelector("span");
        if (!label) return;
        const prev = label.textContent;
        label.textContent = "CÓDIGO COPIADO";
        window.setTimeout(() => {
          label.textContent = prev;
        }, 1800);
      });
      return;
    }
    if (ev.target.id === "copy-pix") {
      navigator.clipboard.writeText($("#pix-code").value);
      ev.target.textContent = "OK";
      const copied = $("#pix-copied");
      if (copied) copied.hidden = false;
      window.setTimeout(() => {
        ev.target.textContent = "Copiar";
        if (copied) copied.hidden = true;
      }, 1800);
    }
    const paidBtn = ev.target.closest && ev.target.closest("#lv-already-paid");
    if (paidBtn) {
      const orderId = state.pix?.orderId || activePollOrderId;
      if (!orderId) return;
      paidBtn.textContent = "Verificando pagamento...";
      void checkPaymentOnce(orderId, orderTotal()).finally(() => {
        if (!paidRedirectStarted) paidBtn.textContent = "JÁ PAGUEI — ABRIR PRÓXIMA ETAPA";
      });
      return;
    }
    if (ev.target.id === "already-paid" && state.pix?.orderId) {
      ev.target.textContent = "Verificando...";
      void checkPaymentOnce(state.pix.orderId, orderTotal()).finally(() => {
        if (!paidRedirectStarted) ev.target.textContent = "✓ Já paguei";
      });
    }
    if (ev.target.id === "edit-order") {
      state.pix = null;
      showCheckoutForm();
      $("#checkout-form").hidden = false;
      $("#checkout").classList.add("is-address");
      renderCheckout();
    }
  });

  document.addEventListener("change", (ev) => {
    if (ev.target.id === "cart-upsell" || ev.target.id === "ck-upsell-po" || ev.target.matches("[data-upsell-toggle]")) {
      state.upsellPo = ev.target.checked;
      if (state.upsellPo) {
        trackCustom("AcceptUpsell", { content_name: UPSELL.name, value: UPSELL.promoPrice, currency: "BRL" });
      }
      renderCart();
      renderCheckout();
    }
  });

  $("#cep").addEventListener("blur", (ev) => {
    const digits = onlyDigits(ev.target.value);
    if (digits.length === 8 && state.lastCep !== digits) lookupCep(ev.target.value);
    else if (digits.length !== 8) setFieldError("cep", digits ? "CEP deve ter 8 dígitos." : "");
  });
  $("#cep").addEventListener("input", (ev) => {
    applyMask(ev.target, formatCep);
    const digits = onlyDigits(ev.target.value);
    if (digits.length === 8) {
      if (state.lastCep !== digits) lookupCep(ev.target.value);
    } else {
      cepToken += 1;
      state.cepLoading = false;
      const spin = $("#cep-spin");
      const status = $("#cep-status");
      if (spin) spin.hidden = true;
      if (status) status.hidden = true;
      clearAddress();
      setFieldError("cep", "");
    }
  });
  $("#cpf").addEventListener("input", (ev) => {
    applyMask(ev.target, formatCpf);
    syncCpf(false);
  });
  $("#cpf").addEventListener("blur", () => syncCpf(true));
  $("#phone").addEventListener("input", (ev) => {
    applyMask(ev.target, formatPhone);
  });
  $("#checkout-form").addEventListener("submit", createPix);

  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    state.fruitfyOk = data.fruitfyConfigured === true;
    if (data.productId) state.productId = data.productId;
  } catch {
    state.fruitfyOk = false;
  }
}

boot();
