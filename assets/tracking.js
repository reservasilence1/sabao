(function () {
  const SITE_ID = "omo";
  const UTMIFY_PIXEL_ID = "1873375960285125";
  const PRODUCT_ID = "a1fc8b48-808c-45e3-b3a1-05fddf3a5173";
  const UTM_STORAGE = `${SITE_ID}:utms`;
  const FIRST_TOUCH_KEY = `${SITE_ID}:utms:first`;
  const FIRST_VISIT_KEY = `${SITE_ID}:first_visit`;
  const LANDING_KEY = `${SITE_ID}:landing`;
  const LEAD_KEY = `${SITE_ID}:lead`;
  const NATIVE_LEAD_KEY = "lead";
  const META_PREFIX = `${SITE_ID}:purchase:meta:`;
  const UTMIFY_PREFIX = `${SITE_ID}:purchase:utmify:`;
  const COOKIE_DAYS = 90;

  const UTM_KEYS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "utm_id",
    "src",
    "sck",
    "fbclid",
    "gclid",
    "campaign_id",
    "adset_id",
    "ad_id",
    "campaign_name",
    "adset_name",
    "ad_name",
  ];

  function roundMoney(value) {
    return Number(Number(value || 0).toFixed(2));
  }

  function readCookie(name) {
    const match = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : "";
  }

  function writeCookie(name, value, days) {
    const maxAge = Math.floor(days * 24 * 60 * 60);
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
  }

  function splitNameId(raw) {
    const value = String(raw || "").trim();
    if (!value.includes("|")) return { name: value, id: "" };
    const idx = value.lastIndexOf("|");
    return { name: value.slice(0, idx).trim(), id: value.slice(idx + 1).trim() };
  }

  function parseQuery(query) {
    if (!query) return {};
    const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
    const out = {};
    for (const key of UTM_KEYS) {
      const value = params.get(key);
      if (value && value.trim()) out[key] = value.trim();
    }
    if (out.utm_campaign) {
      const parts = splitNameId(out.utm_campaign);
      if (parts.id && !out.campaign_id) out.campaign_id = parts.id;
      if (parts.name && !out.campaign_name) out.campaign_name = parts.name;
    }
    if (out.utm_medium) {
      const parts = splitNameId(out.utm_medium);
      if (parts.id && !out.adset_id) out.adset_id = parts.id;
      if (parts.name && !out.adset_name) out.adset_name = parts.name;
    }
    if (out.utm_content) {
      const parts = splitNameId(out.utm_content);
      if (parts.id && !out.ad_id) out.ad_id = parts.id;
      if (parts.name && !out.ad_name) out.ad_name = parts.name;
    }
    return out;
  }

  function readPersisted() {
    try {
      const raw = localStorage.getItem(UTM_STORAGE);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      const out = {};
      for (const key of UTM_KEYS) {
        if (typeof parsed[key] === "string" && parsed[key].trim()) out[key] = parsed[key].trim();
      }
      return out;
    } catch {
      return {};
    }
  }

  function writePersisted(utms) {
    try {
      localStorage.setItem(UTM_STORAGE, JSON.stringify(utms));
      writeCookie(UTM_STORAGE, JSON.stringify(utms), COOKIE_DAYS);
    } catch (_) {}
  }

  function persistFirstVisit() {
    try {
      if (!localStorage.getItem(FIRST_VISIT_KEY)) {
        localStorage.setItem(FIRST_VISIT_KEY, new Date().toISOString());
      }
      if (!localStorage.getItem(LANDING_KEY)) {
        localStorage.setItem(LANDING_KEY, location.pathname + location.search);
      }
    } catch (_) {}
  }

  function readFirstTouch() {
    try {
      const raw = localStorage.getItem(FIRST_TOUCH_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      const out = {};
      for (const key of UTM_KEYS) {
        if (typeof parsed[key] === "string" && parsed[key].trim()) out[key] = parsed[key].trim();
      }
      return out;
    } catch {
      return {};
    }
  }

  function writeFirstTouch(utms) {
    try {
      if (!localStorage.getItem(FIRST_TOUCH_KEY) && Object.keys(utms).length) {
        localStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(utms));
      }
    } catch (_) {}
  }

  function persist() {
    persistFirstVisit();
    const fromUrl = parseQuery(location.search);
    const stored = readPersisted();
    let last = stored;

    if (Object.keys(fromUrl).length) {
      last = { ...stored, ...fromUrl };
      writePersisted(last);
      writeFirstTouch(fromUrl);
    } else if (Object.keys(stored).length === 0) {
      const first = readFirstTouch();
      if (Object.keys(first).length) {
        last = first;
        writePersisted(first);
      }
    }

    ensureFbc(last.fbclid || fromUrl.fbclid);
    syncNativeLead();
    return last;
  }

  function ensureFbc(fbclid) {
    if (!fbclid || readCookie("_fbc")) return;
    writeCookie("_fbc", `fb.1.${Date.now()}.${fbclid}`, COOKIE_DAYS);
  }

  function log(message, extra) {
    try {
      if (extra) console.info("[OMO tracking]", message, extra);
      else console.info("[OMO tracking]", message);
    } catch (_) {}
  }

  function getUtms() {
    persist();
    const lead = getLead();
    const fromLead = parseQuery(lead && lead.parameters ? lead.parameters : "");
    const first = readFirstTouch();
    const last = readPersisted();
    return { ...fromLead, ...first, ...last };
  }

  function fruitfyPayload() {
    const utms = getUtms();
    const lead = getLead();
    log("fruitfy payload", {
      source: utms.utm_source,
      campaign: utms.utm_campaign || utms.campaign_id,
      adset: utms.adset_id,
      ad: utms.ad_id,
    });
    return {
      ...utms,
      fbc: lead.fbc,
      fbp: lead.fbp,
      tracking: {
        source: utms.utm_source,
        medium: utms.utm_medium,
        campaign: utms.utm_campaign || utms.campaign_id,
        term: utms.utm_term || utms.adset_id,
        content: utms.utm_content || utms.ad_id,
        campaign_id: utms.campaign_id,
        adset_id: utms.adset_id,
        ad_id: utms.ad_id,
        fbclid: utms.fbclid,
        fbc: lead.fbc,
        fbp: lead.fbp,
      },
      utm: utms,
    };
  }

  function parseLead(raw) {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function syncNativeLead() {
    const native = parseLead(localStorage.getItem(NATIVE_LEAD_KEY));
    if (!native || (!native._id && !native.parameters && !native.fbc && !native.fbp)) return;
    const scoped = parseLead(localStorage.getItem(LEAD_KEY)) || {};
    const merged = {
      ...native,
      ...scoped,
      siteId: SITE_ID,
      _id: native._id || scoped._id,
      pixelId: UTMIFY_PIXEL_ID || scoped.pixelId || native.pixelId || window.pixelId,
      parameters: scoped.parameters || native.parameters,
      fbc: scoped.fbc || native.fbc || readCookie("_fbc"),
      fbp: scoped.fbp || native.fbp || readCookie("_fbp"),
    };
    try {
      localStorage.setItem(LEAD_KEY, JSON.stringify(merged));
    } catch (_) {}
  }

  let sessionPii = {};

  function getLead() {
    syncNativeLead();
    const native = parseLead(localStorage.getItem(NATIVE_LEAD_KEY)) || {};
    const scoped = parseLead(localStorage.getItem(LEAD_KEY)) || {};
    return {
      ...native,
      ...scoped,
      ...sessionPii,
      siteId: SITE_ID,
      _id: native._id || scoped._id,
      pixelId: UTMIFY_PIXEL_ID || scoped.pixelId || native.pixelId || window.pixelId,
      parameters: scoped.parameters || native.parameters,
      fbc: scoped.fbc || native.fbc || readCookie("_fbc"),
      fbp: scoped.fbp || native.fbp || readCookie("_fbp"),
    };
  }

  function saveLeadPii(data) {
    sessionPii = {
      email: data.email || sessionPii.email,
      firstName: data.firstName || sessionPii.firstName,
      lastName: data.lastName || sessionPii.lastName,
      phone: data.phone || sessionPii.phone,
    };
    const lead = getLead();
    const parameters = new URLSearchParams(getUtms()).toString();
    try {
      localStorage.setItem(
        LEAD_KEY,
        JSON.stringify({
          ...lead,
          siteId: SITE_ID,
          pixelId: UTMIFY_PIXEL_ID,
          parameters: parameters ? `?${parameters}` : lead.parameters || location.search,
          userAgent: navigator.userAgent,
        }),
      );
    } catch (_) {}
  }

  function sessionOnce(key) {
    try {
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, "1");
      return true;
    } catch {
      return true;
    }
  }

  function wasMarked(prefix, orderId) {
    try {
      return localStorage.getItem(prefix + orderId) === "1";
    } catch {
      return false;
    }
  }

  function markOnce(prefix, orderId) {
    try {
      localStorage.setItem(prefix + orderId, "1");
    } catch (_) {}
  }

  function purchaseEventId(orderId) {
    return `purchase_${orderId}`;
  }

  function trackMeta(eventName, params, eventId) {
    if (typeof window.fbq !== "function") return;
    const payload = {};
    Object.keys(params || {}).forEach((key) => {
      if (params[key] !== undefined && params[key] !== "") payload[key] = params[key];
    });
    if (eventId) {
      payload.event_id = eventId;
      window.fbq("track", eventName, payload, { eventID: eventId });
      return;
    }
    window.fbq("track", eventName, payload);
  }

  async function sendUtmify(type, payload) {
    const lead = getLead();
    const pixelId = lead.pixelId || UTMIFY_PIXEL_ID || window.pixelId;
    if (!pixelId && !lead._id) return false;
    const amount = payload.value !== undefined ? roundMoney(payload.value) : undefined;
    const parameters = new URLSearchParams(getUtms()).toString();
    try {
      const res = await fetch("https://tracking.utmify.com.br/tracking/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          lead: {
            ...lead,
            pixelId,
            userAgent: navigator.userAgent,
            parameters: parameters ? `?${parameters}` : lead.parameters || location.search,
          },
          event: {
            sourceUrl: `${location.protocol}//${location.hostname}${location.pathname}`.replace(/\/+$/, ""),
            pageTitle: document.title || null,
          },
          purchase:
            type === "Purchase" && amount !== undefined
              ? { value: amount, currency: "BRL", order_id: payload.orderId }
              : undefined,
          checkout:
            type !== "Purchase" && amount !== undefined
              ? {
                  value: amount,
                  currency: "BRL",
                  content_name: payload.contentName,
                  order_id: payload.orderId,
                }
              : undefined,
        }),
      });
      log("utmify", { type, order_id: payload.orderId, status: res.status, ok: res.ok });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function sendCapi(body) {
    log("capi send", {
      event: body.event_name,
      event_id: body.event_id,
      order_id: body.order_id,
      value: body.value,
    });
    try {
      const res = await fetch("/api/meta/capi", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      log("capi response", { event_id: body.event_id, status: res.status });
    } catch (_) {
      log("capi network error", { event_id: body.event_id });
    }
  }

  function trackViewContent(params) {
    if (!sessionOnce(`${SITE_ID}:view`)) return;
    trackMeta("ViewContent", {
      content_name: params.contentName,
      content_ids: params.contentIds,
      content_type: "product",
      value: roundMoney(params.value),
      currency: "BRL",
    });
  }

  function trackAddToCart(params) {
    trackMeta("AddToCart", {
      content_name: params.contentName,
      content_ids: [params.contentId],
      content_type: "product",
      value: roundMoney(params.value),
      currency: "BRL",
      num_items: params.numItems || 1,
    });
  }

  function trackInitiateCheckout(params) {
    if (!sessionOnce(`${SITE_ID}:ic`)) return;
    const eventId = `ic_${SITE_ID}`;
    trackMeta(
      "InitiateCheckout",
      {
        content_name: params.contentName,
        content_ids: [params.contentId],
        content_type: "product",
        value: roundMoney(params.value),
        currency: "BRL",
        num_items: params.numItems || 1,
      },
      eventId,
    );
    const lead = getLead();
    void sendCapi({
      event_name: "InitiateCheckout",
      event_id: eventId,
      event_source_url: location.href,
      value: roundMoney(params.value),
      currency: "BRL",
      content_name: params.contentName,
      content_ids: [params.contentId],
      content_type: "product",
      num_items: params.numItems || 1,
      fbc: lead.fbc,
      fbp: lead.fbp,
      fbclid: getUtms().fbclid,
    });
    void sendUtmify("InitiateCheckout", { value: params.value, contentName: params.contentName });
  }

  function trackAddPaymentInfo(params) {
    saveLeadPii({
      firstName: params.firstName,
      lastName: params.lastName,
      email: params.email,
      phone: params.phone,
    });
    trackMeta(
      "AddPaymentInfo",
      {
        content_name: params.contentName,
        content_type: "product",
        value: roundMoney(params.value),
        currency: "BRL",
        order_id: params.orderId,
      },
      params.orderId ? `api_${params.orderId}` : undefined,
    );
    if (params.orderId) {
      const lead = getLead();
      void sendCapi({
        event_name: "AddPaymentInfo",
        event_id: `api_${params.orderId}`,
        event_source_url: location.href,
        value: roundMoney(params.value),
        currency: "BRL",
        order_id: params.orderId,
        content_name: params.contentName,
        content_type: "product",
        email: params.email || lead.email,
        phone: params.phone || lead.phone,
        first_name: params.firstName || lead.firstName,
        last_name: params.lastName || lead.lastName,
        fbc: lead.fbc,
        fbp: lead.fbp,
        fbclid: getUtms().fbclid,
      });
    }
    log("AddPaymentInfo", { order_id: params.orderId, value: roundMoney(params.value) });
    void sendUtmify("AddPaymentInfo", {
      value: params.value,
      orderId: params.orderId,
      contentName: params.contentName,
    });
  }

  async function trackOrderPaid(params) {
    const orderId = String(params.orderId || "").trim();
    if (!orderId) return false;
    const metaDone = wasMarked(META_PREFIX, orderId);
    const utmifyDone = wasMarked(UTMIFY_PREFIX, orderId);
    if (metaDone && utmifyDone) return true;

    const eventId = purchaseEventId(orderId);
    const lead = getLead();
    const value = roundMoney(params.value);

    if (!metaDone) {
      log("Purchase", {
        order_id: orderId,
        event_id: eventId,
        value,
        source: getUtms().utm_source,
        campaign: getUtms().utm_campaign || getUtms().campaign_id,
        adset: getUtms().adset_id,
        ad: getUtms().ad_id,
      });
      trackMeta(
        "Purchase",
        {
          value,
          currency: "BRL",
          content_type: "product",
          order_id: orderId,
          content_name: params.contentName,
          content_ids: [params.contentId || PRODUCT_ID],
          num_items: params.numItems || 1,
        },
        eventId,
      );
      void sendCapi({
        event_name: "Purchase",
        event_id: eventId,
        event_source_url: location.href,
        value,
        currency: "BRL",
        order_id: orderId,
        content_name: params.contentName,
        content_ids: [params.contentId || PRODUCT_ID],
        content_type: "product",
        num_items: params.numItems || 1,
        email: params.email || lead.email,
        phone: params.phone || lead.phone,
        first_name: params.firstName || lead.firstName,
        last_name: params.lastName || lead.lastName,
        fbc: lead.fbc,
        fbp: lead.fbp,
        fbclid: getUtms().fbclid,
      });
      markOnce(META_PREFIX, orderId);
    }

    if (!utmifyDone) {
      const sent = await sendUtmify("Purchase", { value, orderId });
      if (sent) markOnce(UTMIFY_PREFIX, orderId);
    }

    try {
      localStorage.setItem(`${SITE_ID}:conversion_at`, new Date().toISOString());
      localStorage.setItem(`${SITE_ID}:conversion_order`, orderId);
    } catch (_) {}

    return wasMarked(META_PREFIX, orderId);
  }

  persist();

  window.OmoTracking = {
    persist,
    getUtms,
    fruitfyPayload,
    trackMeta,
    trackViewContent,
    trackAddToCart,
    trackInitiateCheckout,
    trackAddPaymentInfo,
    trackOrderPaid,
    productId: PRODUCT_ID,
    getFirstTouch: readFirstTouch,
  };
})();
