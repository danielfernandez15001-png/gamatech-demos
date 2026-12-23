(function () {
  const data = window.GAMATECH_DATA;
  if (!data || !data.store || !Array.isArray(data.products)) return;

  const store = data.store;
  const aliases = data.searchAliases || {};
  const categories = data.categories || [];
  const featuredIds = data.featuredIds || [];
  const products = data.products;
  const page = document.body.dataset.page || 'home';

  const STORAGE_KEY = 'gamatech_quote_cart_v3';
  const LEGACY_KEYS = ['gamatech_quote_cart_v1', 'gamatech_quote_cart_v2'];

  const useOptions = [
    { id: 'all', label: 'Cualquier uso' },
    { id: 'estudio', label: 'Estudio y oficina' },
    { id: 'gaming', label: 'Gaming' },
    { id: 'streaming', label: 'Streaming y audio' },
    { id: 'diseno', label: 'Diseño y edición' }
  ];

  const advisorUses = useOptions.filter((u) => u.id !== 'all');

  const advisorCaps = [
    { value: 350, label: 'Hasta $350' },
    { value: 600, label: 'Hasta $600' },
    { value: 1000, label: 'Hasta $1,000' },
    { value: 99999, label: 'Sin límite' }
  ];

  const advisorFormats = [
    { id: 'laptop', label: 'Laptop' },
    { id: 'pc', label: 'PC o torre' },
    { id: 'gear', label: 'Periféricos y consolas' }
  ];

  const comboTiers = [
    { id: 'esencial', label: 'Esencial' },
    { id: 'intermedio', label: 'Intermedio' },
    { id: 'pro', label: 'Pro' }
  ];

  const comboMatrix = {
    estudio: {
      esencial: ['hp-elitebook-445-g8', 'hyperx-solocast-usb', 'logitech-g305-lightspeed'],
      intermedio: ['hp-omnibook-16', 'hyperx-solocast-usb', 'logitech-mx-master-3s'],
      pro: ['msi-cyborg-15', 'fifine-k688-dinamico', 'logitech-mx-master-3s', 'teclado-mecanico-75']
    },
    gaming: {
      esencial: ['hp-victus-15', 'hyperx-solocast-usb', 'logitech-g305-lightspeed'],
      intermedio: ['pc-gamatech-i7-4060', 'hyperx-solocast-usb', 'razer-deathadder-v3', 'teclado-mecanico-75'],
      pro: ['ibuypower-element-9800x3d', 'fifine-k688-dinamico', 'razer-deathadder-v3', 'teclado-mecanico-75']
    },
    streaming: {
      esencial: ['pc-gamatech-i7-4060', 'hyperx-solocast-usb', 'logitech-g305-lightspeed'],
      intermedio: ['acer-predator-14', 'fifine-k688-dinamico', 'logitech-g305-lightspeed', 'audifonos-ath-m40x'],
      pro: ['ibuypower-element-9800x3d', 'shure-mv7-plus', 'logitech-mx-master-3s', 'audifonos-ath-m40x']
    },
    diseno: {
      esencial: ['hp-omnibook-16', 'logitech-mx-master-3s', 'audifonos-ath-m40x'],
      intermedio: ['msi-cyborg-15', 'logitech-mx-master-3s', 'teclado-mecanico-75', 'audifonos-ath-m40x'],
      pro: ['acer-predator-14', 'fifine-k688-dinamico', 'logitech-mx-master-3s', 'audifonos-ath-m40x']
    }
  };

  const state = {
    category: 'all',
    condition: 'all',
    use: 'all',
    search: '',
    sort: 'featured',
    advisorMode: 'combo',
    recUse: 'gaming',
    recBudgetMax: 1000,
    recFormat: 'laptop',
    comboUse: 'gaming',
    comboTier: 'intermedio',
    payment: store.paymentMethods[0],
    delivery: store.deliveryMethods[0],
    cart: loadCart(),
    confirmClear: false,
    isSeasonalClosed: false
  };

  const pageChrome = document.getElementById('pageChrome');
  const utilityStatus = document.getElementById('utilityStatus');
  const seasonalLine = document.getElementById('seasonalLine');
  const homeStoreStatus = document.getElementById('homeStoreStatus');
  const storeSectionStatus = document.getElementById('storeSectionStatus');
  const headerCartBtn = document.getElementById('headerCartBtn');
  const headerCartCount = document.getElementById('headerCartCount');
  const dockCartBtn = document.getElementById('dockCartBtn');
  const dockCartCount = document.getElementById('dockCartCount');
  const openMenuBtn = document.getElementById('openMenuBtn');
  const closeMenuBtn = document.getElementById('closeMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const productModal = document.getElementById('productModal');
  const productModalMeta = document.getElementById('productModalMeta');
  const productModalBody = document.getElementById('productModalBody');
  const closeProductModalBtn = document.getElementById('closeProductModalBtn');
  const cartDrawer = document.getElementById('cartDrawer');
  const closeCartBtn = document.getElementById('closeCartBtn');
  const cartItems = document.getElementById('cartItems');
  const cartPaymentChoices = document.getElementById('cartPaymentChoices');
  const cartDeliveryChoices = document.getElementById('cartDeliveryChoices');
  const cartClosureWarn = document.getElementById('cartClosureWarn');
  const cartTotals = document.getElementById('cartTotals');
  const sendCartWaBtn = document.getElementById('sendCartWaBtn');
  const copyCartBtn = document.getElementById('copyCartBtn');
  const clearCartBtn = document.getElementById('clearCartBtn');
  const footerCatLinks = document.getElementById('footerCatLinks');
  const toastEl = document.getElementById('toast');

  const overlayStack = [];
  let focusTimer = null;
  let toastTimer = null;
  let searchTimer = null;
  let clockTimer = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function normalizeText(value) {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function compactField(value) {
    return normalizeText(value).replace(/[^a-z0-9]/g, '');
  }

  const productById = new Map(products.map((p) => [p.id, p]));

  const searchIndex = new Map(
    products.map((item) => {
      const fields = [
        item.name,
        item.brand,
        item.sku,
        item.category,
        item.condition,
        item.conditionLabel,
        item.priceNote,
        typeof item.price === 'number' ? String(item.price) : '',
        typeof item.price === 'number' ? '$' + String(item.price) : '',
        item.description,
        ...item.uses,
        ...item.summaryChips,
        ...Object.values(item.specs)
      ];
      const norm = fields.map(normalizeText).join(' ');
      const compactFields = fields.map(compactField).filter(Boolean);
      const words = new Set(norm.split(/[^a-z0-9]+/).filter(Boolean));
      return [item.id, { norm, compactFields, words }];
    })
  );

  function loadCart() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const legacy of LEGACY_KEYS) {
          const prev = localStorage.getItem(legacy);
          if (prev) {
            raw = prev;
            break;
          }
        }
      }
    } catch {
      return [];
    }
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const merged = new Map();
      parsed.forEach((entry) => {
        if (!entry || typeof entry.id !== 'string') return;
        if (!products.some((p) => p.id === entry.id)) return;
        const qty = Math.floor(Number(entry.qty));
        if (!Number.isSafeInteger(qty) || qty <= 0) return;
        const nextQty = Math.min(99, (merged.get(entry.id) || 0) + qty);
        merged.set(entry.id, nextQty);
      });
      const list = Array.from(merged.entries()).map(([id, qty]) => ({ id, qty }));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
      } catch {
        return list;
      }
      return list;
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      return;
    }
  }

  function formatUsd(value) {
    if (typeof value !== 'number') return 'Por confirmar';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(value);
  }

  function buildWhatsAppUrl(text) {
    return 'https://wa.me/' + store.whatsappNumber + '?text=' + encodeURIComponent(text);
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2800);
  }

  async function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.style.position = 'fixed';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        const ok = document.execCommand('copy');
        temp.remove();
        if (!ok) throw new Error('copy-failed');
      }
      showToast(okMsg);
    } catch {
      showToast('No se pudo copiar. Selecciona el texto manualmente.');
    }
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function scrollToElement(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  function getCategoryLabel(id) {
    const found = categories.find((c) => c.id === id);
    return found ? found.label : id;
  }

  function getCartQty(id) {
    const entry = state.cart.find((item) => item.id === id);
    return entry ? entry.qty : 0;
  }

  function getCartTotals() {
    let confirmed = 0;
    let reference = 0;
    let consultCount = 0;
    let count = 0;
    state.cart.forEach((entry) => {
      const p = productById.get(entry.id);
      if (!p) return;
      count += entry.qty;
      if (typeof p.price !== 'number') {
        consultCount += entry.qty;
      } else if (p.isReference) {
        reference += p.price * entry.qty;
      } else {
        confirmed += p.price * entry.qty;
      }
    });
    return { confirmed, reference, consultCount, count };
  }

  function getCaracasNow() {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Caracas',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });
    const parts = fmt.formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type)?.value || '';
    const hour = Number(get('hour')) % 24;
    const minute = Number(get('minute'));
    const iso = get('year') + '-' + get('month') + '-' + get('day');
    return { iso, isSunday: get('weekday').startsWith('Sun'), minutes: hour * 60 + minute };
  }

  function updateStoreStatus() {
    const now = getCaracasNow();
    const notice = store.seasonalNotice;
    const noticeActive = Boolean(notice && now.iso >= notice.activeFrom && now.iso <= notice.activeUntil);
    state.isSeasonalClosed = Boolean(notice && now.iso >= notice.closedFrom && now.iso <= notice.closedUntil);

    if (seasonalLine) {
      seasonalLine.textContent = noticeActive ? notice.text : '';
      seasonalLine.hidden = !noticeActive;
    }

    let text = '';
    let isOpen = false;
    if (state.isSeasonalClosed) {
      text = 'Cerrado por temporada (reabre el ' + notice.reopenLabel + ')';
    } else {
      const openAt = now.isSunday ? store.hours.sunOpen : store.hours.monSatOpen;
      const closeAt = now.isSunday ? store.hours.sunClose : store.hours.monSatClose;
      if (now.minutes >= openAt && now.minutes < closeAt) {
        isOpen = true;
        text = 'Abierto hoy hasta las ' + (now.isSunday ? '3:00 p.m.' : '5:00 p.m.');
      } else if (now.minutes < openAt) {
        text = 'Cerrado · Abre hoy a las 9:30 a.m.';
      } else {
        text = 'Cerrado · Abre mañana a las 9:30 a.m.';
      }
    }

    if (utilityStatus) {
      utilityStatus.textContent = text;
      utilityStatus.classList.toggle('is-open', isOpen);
      utilityStatus.classList.toggle('is-closed', !isOpen);
    }
    if (homeStoreStatus) homeStoreStatus.textContent = text;
    if (storeSectionStatus) storeSectionStatus.textContent = text;
    updateCartClosureWarning();
  }

  function updateCartClosureWarning() {
    if (!cartClosureWarn) return;
    const pickupSelected = state.delivery === store.deliveryMethods[0];
    if (state.isSeasonalClosed && pickupSelected) {
      cartClosureWarn.textContent =
        'El Local ML-345 está cerrado por temporada hasta el ' +
        store.seasonalNotice.reopenLabel +
        '. Puedes elegir Delivery o confirmar fecha de retiro por WhatsApp.';
      cartClosureWarn.hidden = false;
    } else {
      cartClosureWarn.hidden = true;
    }
  }

  function hydrateStoreData() {
    const inStoreTotal = products.filter((p) => !p.isReference).length;
    const pricedTotal = products.filter((p) => !p.isReference && typeof p.price === 'number').length;

    document.querySelectorAll('[data-store-address-short]').forEach((el) => {
      el.textContent = store.addressShort;
    });
    document.querySelectorAll('[data-store-address-full]').forEach((el) => {
      el.textContent = store.addressFull;
    });
    document.querySelectorAll('[data-store-hours-summary]').forEach((el) => {
      el.textContent = store.hours.summary;
    });
    document.querySelectorAll('[data-store-catalog-summary]').forEach((el) => {
      el.textContent = products.length + ' artículos (' + pricedTotal + ' con precio en tienda)';
    });
    document.querySelectorAll('[data-wa-link="general"]').forEach((el) => {
      el.setAttribute(
        'href',
        buildWhatsAppUrl('Hola ' + store.name + ', vi su página y quiero consultar disponibilidad.')
      );
    });

    const mapsBtn = document.getElementById('storeMapsBtn');
    if (mapsBtn) mapsBtn.setAttribute('href', store.mapsUrl);

    const hoursList = document.getElementById('storeHoursList');
    if (hoursList) {
      hoursList.innerHTML = store.hours.schedule
        .map((row) => '<div class="hours-row"><dt>' + escapeHtml(row.day) + '</dt><dd>' + escapeHtml(row.time) + '</dd></div>')
        .join('') +
        '<div class="hours-row"><dt>Estado actual</dt><dd id="hoursCurrentDd">Verificando…</dd></div>';
      const currentDd = document.getElementById('hoursCurrentDd');
      if (currentDd && storeSectionStatus) currentDd.textContent = storeSectionStatus.textContent;
    }

    const homeAllLink = document.getElementById('homeAllCatalogLink');
    if (homeAllLink) {
      homeAllLink.textContent = 'Ver los ' + inStoreTotal + ' en tienda';
    }

    if (footerCatLinks) {
      footerCatLinks.innerHTML = categories
        .map((cat) => '<a href="catalogo.html?cat=' + encodeURIComponent(cat.id) + '">' + escapeHtml(cat.label) + '</a>')
        .join('');
    }
  }

  function renderConditionBadge(item) {
    const cls = item.condition === 'grado-a' ? 'tag-grade' : 'tag-new';
    const confirmTag = item.isReference ? '<span class="tag tag-confirm">Bajo confirmación</span>' : '';
    return '<span class="tag ' + cls + '">' + escapeHtml(item.conditionLabel) + '</span>' + confirmTag;
  }

  function renderProductCard(item) {
    const qty = getCartQty(item.id);
    const isConsult = typeof item.price !== 'number';
    const priceNote = item.isReference
      ? 'Confirmar existencia y precio'
      : isConsult
        ? 'Consultar por WhatsApp'
        : item.priceNote;
    const chips = item.summaryChips
      .map((chip) => '<span class="spec-chip">' + escapeHtml(chip) + '</span>')
      .join('');
    const addLabel = qty > 0 ? '+1 en lista (' + qty + ')' : '+ Cotizar';
    const addAria = qty > 0
      ? 'Agregar otra unidad de ' + item.name + ' a la lista (' + qty + ' en lista)'
      : 'Agregar ' + item.name + ' a la lista de cotización';

    return (
      '<article class="product-card' + (qty > 0 ? ' is-in-cart' : '') + '">' +
      '<button class="card-media" type="button" data-open-product="' + escapeHtml(item.id) + '" aria-label="Ver ficha de ' + escapeHtml(item.name) + '">' +
      '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.alt) + '" width="480" height="300" loading="lazy">' +
      (item.isSharedPhoto ? '<span class="photo-ref-note">Foto referencial</span>' : '') +
      '</button>' +
      '<div class="card-body">' +
      '<div class="card-badges">' + renderConditionBadge(item) + '</div>' +
      '<div>' +
      '<button class="card-title-btn" type="button" data-open-product="' + escapeHtml(item.id) + '">' + escapeHtml(item.name) + '</button>' +
      '<div class="card-sku" translate="no">' + escapeHtml(item.brand) + ' · Cód. ' + escapeHtml(item.sku) + '</div>' +
      '</div>' +
      '<div class="spec-list">' + chips + '</div>' +
      '<div class="card-foot">' +
      '<div class="price-block">' +
      '<span class="price-value' + (isConsult ? ' is-consult' : '') + '">' + escapeHtml(formatUsd(item.price)) + '</span>' +
      '<span class="price-note">' + escapeHtml(priceNote) + '</span>' +
      '</div>' +
      '<div class="card-actions">' +
      '<button class="btn btn-outline btn-sm" type="button" data-open-product="' + escapeHtml(item.id) + '" aria-label="Ver ficha de ' + escapeHtml(item.name) + '">Ver ficha</button>' +
      '<button class="add-btn' + (qty > 0 ? ' is-added' : '') + '" type="button" data-add-cart="' + escapeHtml(item.id) + '" aria-label="' + escapeHtml(addAria) + '">' + escapeHtml(addLabel) + '</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderHome() {
    const heroFeature = document.getElementById('heroFeature');
    const heroAnchors = document.getElementById('heroAnchors');
    const homeLinesGrid = document.getElementById('homeLinesGrid');
    const homeFeaturedGrid = document.getElementById('homeFeaturedGrid');

    const lead = productById.get(featuredIds[0]) || products[0];
    if (heroFeature && lead) {
      heroFeature.innerHTML =
        '<button class="card-media" type="button" data-open-product="' + escapeHtml(lead.id) + '" aria-label="Ver ficha de ' + escapeHtml(lead.name) + '">' +
        '<img src="' + escapeHtml(lead.image) + '" alt="' + escapeHtml(lead.alt) + '" width="640" height="360" fetchpriority="high">' +
        (lead.isSharedPhoto ? '<span class="photo-ref-note">Foto referencial</span>' : '') +
        '</button>' +
        '<div class="hero-feature-body">' +
        '<div>' +
        '<div class="card-badges">' + renderConditionBadge(lead) + '</div>' +
        '<h2 class="hero-feature-title">' + escapeHtml(lead.name) + '</h2>' +
        '<p class="hero-feature-spec">' + escapeHtml(lead.summaryChips.join(' / ')) + '</p>' +
        '</div>' +
        '<div class="hero-feature-price">' +
        '<strong>' + escapeHtml(formatUsd(lead.price)) + '</strong>' +
        '<span>' + escapeHtml(lead.priceNote) + '</span>' +
        '</div>' +
        '</div>';
    }

    if (heroAnchors) {
      const anchorIds = ['pc-gamatech-i7-4060', 'hp-omnibook-16', 'lenovo-thinkpad-t14-g3'];
      heroAnchors.innerHTML = anchorIds
        .map((id) => productById.get(id))
        .filter(Boolean)
        .map((item) => {
          const condClass = item.condition === 'grado-a' ? 'tag-grade' : 'tag-new';
          return (
            '<button class="anchor-row" type="button" data-open-product="' + escapeHtml(item.id) + '">' +
            '<span>' +
            '<span class="anchor-row-name">' + escapeHtml(item.name) + '</span>' +
            '<span class="anchor-row-meta"><span class="tag ' + condClass + '">' + escapeHtml(item.conditionLabel) + '</span><span>' + escapeHtml(item.summaryChips.slice(0, 2).join(' · ')) + '</span></span>' +
            '</span>' +
            '<span class="anchor-row-price">' + escapeHtml(formatUsd(item.price)) + '</span>' +
            '</button>'
          );
        })
        .join('');
    }

    if (homeLinesGrid) {
      homeLinesGrid.innerHTML = categories
        .map((cat) => {
          const count = products.filter((p) => p.category === cat.id).length;
          return (
            '<a class="line-card" href="catalogo.html?cat=' + encodeURIComponent(cat.id) + '">' +
            '<img class="line-card-img" src="' + escapeHtml(cat.image) + '" alt="' + escapeHtml(cat.alt) + '" width="480" height="270" loading="lazy">' +
            '<div class="line-card-body">' +
            '<div class="line-card-head"><h3>' + escapeHtml(cat.label) + '</h3><span class="line-card-count">' + count + ' art.</span></div>' +
            '<p>' + escapeHtml(cat.summary) + '</p>' +
            '</div>' +
            '</a>'
          );
        })
        .join('');
    }

    if (homeFeaturedGrid) {
      const items = featuredIds.map((id) => productById.get(id)).filter(Boolean);
      homeFeaturedGrid.innerHTML = items.map(renderProductCard).join('');
    }
  }

  function matchesQuery(item, rawQuery) {
    const clean = normalizeText(rawQuery).trim();
    if (!clean) return true;
    const entry = searchIndex.get(item.id);
    if (!entry) return false;
    const tokens = clean.split(/[^a-z0-9]+/).filter(Boolean);
    if (!tokens.length) return true;

    return tokens.every((tok) => {
      const mapped = aliases[tok];
      const targets = mapped ? [tok, mapped] : [tok];
      return targets.some((t) => {
        if (/^\d+$/.test(t)) {
          return entry.compactFields.some((f) => f === t || f.includes(t));
        }
        if (t.length <= 3) {
          return entry.words.has(t);
        }
        return entry.norm.includes(t) || entry.compactFields.some((f) => f.includes(t));
      });
    });
  }

  function syncCatalogUrl() {
    if (page !== 'catalog') return;
    const params = new URLSearchParams();
    if (state.category !== 'all') params.set('cat', state.category);
    if (state.condition !== 'all') params.set('cond', state.condition);
    if (state.use !== 'all') params.set('use', state.use);
    if (state.search.trim()) params.set('q', state.search.trim());
    if (state.sort !== 'featured') params.set('sort', state.sort);
    const qs = params.toString();
    const nextUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
    try {
      history.replaceState(null, '', nextUrl);
    } catch {
      return;
    }
  }

  function renderCatalogTabs(focusSelector) {
    const tabsEl = document.getElementById('categoryTabs');
    if (!tabsEl) return;
    const inStoreCount = products.filter((p) => !p.isReference).length;
    const tabs = [
      { id: 'all', label: 'Todo', count: products.length },
      { id: 'in-store', label: 'En tienda', count: inStoreCount },
      ...categories.map((cat) => ({
        id: cat.id,
        label: cat.label,
        count: products.filter((p) => p.category === cat.id).length
      }))
    ];

    tabsEl.innerHTML = tabs
      .map((tab) => {
        const active = state.category === tab.id;
        return (
          '<button class="tab-btn" type="button" role="tab" aria-selected="' + active + '" aria-controls="catalogPanel" tabindex="' + (active ? '0' : '-1') + '" data-cat="' + escapeHtml(tab.id) + '">' +
          '<span>' + escapeHtml(tab.label) + '</span>' +
          '<span class="tab-count">' + tab.count + '</span>' +
          '</button>'
        );
      })
      .join('');

    if (focusSelector) {
      const target = tabsEl.querySelector(focusSelector);
      if (target) target.focus();
    }
  }

  function renderUseChips(focusSelector) {
    const wrap = document.getElementById('useFilterChips');
    if (!wrap) return;
    wrap.innerHTML = useOptions
      .map((opt) => {
        const active = state.use === opt.id;
        return (
          '<button class="chip-btn' + (active ? ' is-active' : '') + '" type="button" aria-pressed="' + active + '" data-use="' + escapeHtml(opt.id) + '">' +
          escapeHtml(opt.label) +
          '</button>'
        );
      })
      .join('');

    if (focusSelector) {
      const target = wrap.querySelector(focusSelector);
      if (target) target.focus();
    }
  }

  function getFilteredProducts() {
    const list = products.filter((item) => {
      if (state.category === 'in-store' && item.isReference) return false;
      if (state.category !== 'all' && state.category !== 'in-store' && item.category !== state.category) return false;
      if (state.condition !== 'all' && item.condition !== state.condition) return false;
      if (state.use !== 'all' && !item.uses.includes(state.use)) return false;
      return matchesQuery(item, state.search);
    });

    const sorted = [...list];
    if (state.sort === 'price-asc') {
      sorted.sort((a, b) => (a.price ?? 999999) - (b.price ?? 999999));
    } else if (state.sort === 'price-desc') {
      sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    } else {
      sorted.sort((a, b) => a.featuredRank - b.featuredRank);
    }
    return sorted;
  }

  function renderCatalog() {
    const container = document.getElementById('catalogContainer');
    const statusEl = document.getElementById('catalogStatus');
    if (!container || !statusEl) return;

    const list = getFilteredProducts();
    const pricedCount = list.filter((p) => !p.isReference && typeof p.price === 'number').length;
    const consultCount = list.filter((p) => !p.isReference && typeof p.price !== 'number').length;

    if (state.category === 'in-store') {
      statusEl.textContent = list.length + ' en tienda (' + pricedCount + ' con precio USD' + (consultCount ? ', ' + consultCount + ' por consultar' : '') + ')';
    } else {
      statusEl.textContent = list.length + (list.length === 1 ? ' artículo mostrado' : ' artículos mostrados');
    }

    if (!list.length) {
      const activeParts = [];
      if (state.search.trim()) activeParts.push('búsqueda "' + state.search.trim() + '"');
      if (state.category !== 'all') activeParts.push('categoría ' + (state.category === 'in-store' ? 'En tienda' : getCategoryLabel(state.category)));
      if (state.condition !== 'all') activeParts.push('condición ' + (state.condition === 'grado-a' ? 'Usado · Grado A' : 'Nuevo'));
      if (state.use !== 'all') activeParts.push('uso ' + (useOptions.find((u) => u.id === state.use)?.label || state.use));

      const hasSearch = Boolean(state.search.trim());
      const waText =
        'Hola ' + store.name + ', no encontré resultados en el catálogo con: ' +
        (activeParts.length ? activeParts.join(', ') : 'mis filtros') +
        '. ¿Tienen algo similar o por encargo?';

      container.innerHTML =
        '<div class="empty-box">' +
        '<h2>Sin coincidencias</h2>' +
        '<p>' + (hasSearch ? 'No hay artículos para esa búsqueda con los filtros activos.' : 'No hay artículos que combinen los filtros seleccionados.') + ' Limpia los filtros o consúltanos por WhatsApp.</p>' +
        '<div class="empty-actions">' +
        '<button class="btn btn-outline" type="button" id="resetFiltersBtn">Limpiar filtros</button>' +
        '<a class="btn btn-wa" href="' + escapeHtml(buildWhatsAppUrl(waText)) + '" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>' +
        '</div>' +
        '</div>';

      const resetBtn = document.getElementById('resetFiltersBtn');
      if (resetBtn) resetBtn.addEventListener('click', resetCatalogFilters);
      return;
    }

    const splitByStore = state.category === 'all' && state.sort === 'featured';
    if (splitByStore) {
      const inStore = list.filter((p) => !p.isReference);
      const confirmList = list.filter((p) => p.isReference);
      let html = '';
      if (inStore.length) {
        const sub = inStore.filter((p) => typeof p.price === 'number').length + ' con precio USD divisa' +
          (inStore.some((p) => typeof p.price !== 'number') ? ' · ' + inStore.filter((p) => typeof p.price !== 'number').length + ' por consultar' : '');
        html +=
          '<section class="group-section">' +
          '<div class="group-head"><h2>En tienda</h2><span>' + escapeHtml(sub) + '</span></div>' +
          '<div class="products-grid">' + inStore.map(renderProductCard).join('') + '</div>' +
          '</section>';
      }
      if (confirmList.length) {
        html +=
          '<section class="group-section">' +
          '<div class="group-head"><h2>Bajo confirmación (periféricos y consolas)</h2><span>' + confirmList.length + ' artículos — confirmar existencia y precio</span></div>' +
          '<div class="products-grid">' + confirmList.map(renderProductCard).join('') + '</div>' +
          '</section>';
      }
      container.innerHTML = html;
      return;
    }

    const groupTitle = state.category === 'in-store'
      ? 'En tienda'
      : state.category === 'all'
        ? 'Resultados ordenados'
        : getCategoryLabel(state.category);
    const groupNote = state.category === 'in-store'
      ? pricedCount + ' con precio USD divisa' + (consultCount ? ' · ' + consultCount + ' por consultar' : '')
      : list.length + (list.length === 1 ? ' resultado' : ' resultados');

    container.innerHTML =
      '<section class="group-section">' +
      '<div class="group-head"><h2>' + escapeHtml(groupTitle) + '</h2><span>' + escapeHtml(groupNote) + '</span></div>' +
      '<div class="products-grid">' + list.map(renderProductCard).join('') + '</div>' +
      '</section>';
  }

  function resetCatalogFilters() {
    state.category = 'all';
    state.condition = 'all';
    state.use = 'all';
    state.search = '';
    state.sort = 'featured';
    const searchEl = document.getElementById('catalogSearch');
    const condEl = document.getElementById('conditionFilter');
    const sortEl = document.getElementById('sortSelect');
    if (searchEl) searchEl.value = '';
    if (condEl) condEl.value = 'all';
    if (sortEl) sortEl.value = 'featured';
    renderCatalogTabs();
    renderUseChips();
    renderCatalog();
    syncCatalogUrl();
  }

  function renderRadioGroup(name, options, selectedValue, dataAttr) {
    return options
      .map((opt) => {
        const val = String(opt.id ?? opt.value);
        const checked = val === String(selectedValue);
        return (
          '<label class="radio-option' + (checked ? ' is-checked' : '') + '">' +
          '<input type="radio" name="' + escapeHtml(name) + '" value="' + escapeHtml(val) + '"' +
          (checked ? ' checked' : '') +
          ' ' + dataAttr + '="' + escapeHtml(val) + '">' +
          '<span>' + escapeHtml(opt.label) + '</span>' +
          '</label>'
        );
      })
      .join('');
  }

  function renderBuilder(focusSelector) {
    const controlsEl = document.getElementById('advisorControls');
    const resultsEl = document.getElementById('advisorResults');
    const statusEl = document.getElementById('advisorStatus');
    const panelEl = document.getElementById('advisorPanel');
    if (!controlsEl || !resultsEl || !statusEl) return;

    const tabCombo = document.getElementById('tabCombo');
    const tabSingle = document.getElementById('tabSingle');
    const isCombo = state.advisorMode === 'combo';
    if (tabCombo) {
      tabCombo.setAttribute('aria-selected', String(isCombo));
      tabCombo.tabIndex = isCombo ? 0 : -1;
    }
    if (tabSingle) {
      tabSingle.setAttribute('aria-selected', String(!isCombo));
      tabSingle.tabIndex = !isCombo ? 0 : -1;
    }
    if (panelEl) {
      panelEl.setAttribute('aria-labelledby', isCombo ? 'tabCombo' : 'tabSingle');
    }

    if (isCombo) {
      controlsEl.innerHTML =
        '<fieldset class="radio-fieldset">' +
        '<legend class="radio-legend">Uso del setup</legend>' +
        '<div class="radio-grid">' + renderRadioGroup('combo-use', advisorUses, state.comboUse, 'data-combo-use') + '</div>' +
        '</fieldset>' +
        '<fieldset class="radio-fieldset">' +
        '<legend class="radio-legend">Nivel de presupuesto</legend>' +
        '<div class="radio-grid">' + renderRadioGroup('combo-tier', comboTiers, state.comboTier, 'data-combo-tier') + '</div>' +
        '</fieldset>';

      const ids = ((comboMatrix[state.comboUse] || comboMatrix.gaming)[state.comboTier] || comboMatrix.gaming.intermedio);
      const combo = ids.map((id) => productById.get(id)).filter(Boolean);
      const inStoreSum = combo.filter((p) => !p.isReference && typeof p.price === 'number').reduce((s, p) => s + p.price, 0);
      const confirmSum = combo.filter((p) => p.isReference && typeof p.price === 'number').reduce((s, p) => s + p.price, 0);
      const grandTotal = inStoreSum + confirmSum;

      const useLabel = advisorUses.find((u) => u.id === state.comboUse)?.label || state.comboUse;
      const tierLabel = comboTiers.find((t) => t.id === state.comboTier)?.label || state.comboTier;
      statusEl.textContent = 'Combo ' + useLabel + ' · ' + tierLabel + ' · ' + combo.length + ' artículos';

      resultsEl.innerHTML =
        '<div class="builder-results-head">' +
        '<h2>Setup sugerido (' + combo.length + ' artículos)</h2>' +
        '<p>Incluye equipo principal y periféricos compatibles para ese uso.</p>' +
        '</div>' +
        '<div class="advisor-rows">' +
        combo
          .map(
            (p) =>
              '<div class="advisor-row">' +
              '<img class="advisor-thumb" src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.alt) + '" width="64" height="44" loading="lazy">' +
              '<div>' +
              '<button class="advisor-item-title" type="button" data-open-product="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</button>' +
              '<div class="advisor-item-meta">' + renderConditionBadge(p) + '<span>' + escapeHtml(getCategoryLabel(p.category)) + '</span></div>' +
              '</div>' +
              '<span class="advisor-price">' + escapeHtml(formatUsd(p.price)) + '</span>' +
              '</div>'
          )
          .join('') +
        '</div>' +
        '<div class="combo-summary">' +
        '<div class="total-row"><span>En tienda (USD divisa)</span><strong>' + escapeHtml(formatUsd(inStoreSum)) + '</strong></div>' +
        '<div class="total-row"><span>Bajo confirmación (precio ref.)</span><strong>' + escapeHtml(formatUsd(confirmSum)) + '</strong></div>' +
        '<div class="total-row total-row-grand"><span>Total estimado del combo</span><strong>' + escapeHtml(formatUsd(grandTotal)) + '</strong></div>' +
        '<button class="btn btn-primary btn-full" type="button" data-add-combo="' + escapeHtml(combo.map((p) => p.id).join(',')) + '">Agregar combo (' + combo.length + ') a la lista</button>' +
        '</div>';
    } else {
      controlsEl.innerHTML =
        '<fieldset class="radio-fieldset">' +
        '<legend class="radio-legend">Uso principal</legend>' +
        '<div class="radio-grid">' + renderRadioGroup('rec-use', advisorUses, state.recUse, 'data-rec-use') + '</div>' +
        '</fieldset>' +
        '<fieldset class="radio-fieldset">' +
        '<legend class="radio-legend">Tope de presupuesto (USD divisa)</legend>' +
        '<div class="radio-grid">' + renderRadioGroup('rec-cap', advisorCaps, state.recBudgetMax, 'data-rec-cap') + '</div>' +
        '</fieldset>' +
        '<fieldset class="radio-fieldset">' +
        '<legend class="radio-legend">Formato</legend>' +
        '<div class="radio-grid">' + renderRadioGroup('rec-format', advisorFormats, state.recFormat, 'data-rec-format') + '</div>' +
        '</fieldset>';

      const allowedCats = state.recFormat === 'laptop'
        ? ['laptops']
        : state.recFormat === 'pc'
          ? ['pcs']
          : ['microfonos', 'ratones', 'consolas', 'accesorios'];

      const useLabel = advisorUses.find((u) => u.id === state.recUse)?.label || state.recUse;
      const fmtLabel = advisorFormats.find((f) => f.id === state.recFormat)?.label || state.recFormat;
      const capLabel = state.recBudgetMax >= 99999 ? 'sin límite' : formatUsd(state.recBudgetMax);

      const pool = products.filter((p) => allowedCats.includes(p.category) && typeof p.price === 'number');
      const withinCap = pool.filter((p) => p.price <= state.recBudgetMax);
      const exactMatches = withinCap
        .filter((p) => p.uses.includes(state.recUse))
        .sort((a, b) => b.price - a.price)
        .slice(0, 4);

      if (!exactMatches.length) {
        const useMatches = pool
          .filter((p) => p.uses.includes(state.recUse))
          .sort((a, b) => a.price - b.price);
        const closest = useMatches[0] || null;
        const delta = closest ? closest.price - state.recBudgetMax : 0;
        const generalAlts = withinCap.sort((a, b) => b.price - a.price).slice(0, 3);
        const waMsg = state.recFormat === 'gear'
          ? 'Hola ' + store.name + ', busco periféricos o consolas para ' + useLabel + ' con presupuesto ' + capLabel + '. ¿Qué opciones tienen?'
          : 'Hola ' + store.name + ', busco ' + fmtLabel + ' para ' + useLabel + ' con presupuesto ' + capLabel + '. ¿Qué opciones tienen?';

        statusEl.textContent = 'Sin coincidencias exactas para ' + useLabel + ' (' + capLabel + ')';
        resultsEl.innerHTML =
          '<div class="builder-results-head">' +
          '<h2>Sin opciones exactas dentro de ese tope</h2>' +
          '<p>No mostramos equipos de oficina como si fueran de ' + escapeHtml(useLabel) + '.</p>' +
          '</div>' +
          (closest && delta > 0
            ? '<div class="advisor-warn">La opción más cercana para <strong>' + escapeHtml(useLabel) + '</strong> es <strong>' + escapeHtml(closest.name) + '</strong> (' + escapeHtml(formatUsd(closest.price)) + ', +' + escapeHtml(formatUsd(delta)) + ' sobre tu tope).</div>'
            : '') +
          (generalAlts.length
            ? '<p class="advisor-note">Si buscas uso general u oficina dentro de ' + escapeHtml(capLabel) + ':</p><div class="advisor-rows">' +
              generalAlts
                .map((p) => {
                  const qty = getCartQty(p.id);
                  return (
                    '<div class="advisor-row">' +
                    '<img class="advisor-thumb" src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.alt) + '" width="64" height="44" loading="lazy">' +
                    '<div><button class="advisor-item-title" type="button" data-open-product="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</button>' +
                    '<div class="advisor-item-meta">' + renderConditionBadge(p) + '<span>' + escapeHtml(p.summaryChips.join(' / ')) + '</span></div></div>' +
                    '<div class="advisor-item-end"><span class="advisor-price">' + escapeHtml(formatUsd(p.price)) + '</span>' +
                    '<button class="add-btn' + (qty > 0 ? ' is-added' : '') + '" type="button" data-add-cart="' + escapeHtml(p.id) + '">' + escapeHtml(qty > 0 ? '+1 en lista (' + qty + ')' : '+ Cotizar') + '</button></div>' +
                    '</div>'
                  );
                })
                .join('') +
              '</div>'
            : '') +
          '<div class="advisor-actions">' +
          (closest ? '<button class="btn btn-outline" type="button" data-open-product="' + escapeHtml(closest.id) + '">Ver ' + escapeHtml(closest.name) + '</button>' : '') +
          '<a class="btn btn-wa" href="' + escapeHtml(buildWhatsAppUrl(waMsg)) + '" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>' +
          '</div>';
      } else {
        const showConsultNote = state.recFormat === 'laptop' && state.recUse === 'estudio';
        statusEl.textContent = exactMatches.length + (exactMatches.length === 1 ? ' opción exacta' : ' opciones exactas') + ' · ' + capLabel;
        resultsEl.innerHTML =
          '<div class="builder-results-head">' +
          '<h2>Opciones para ' + escapeHtml(useLabel) + '</h2>' +
          '<p>Filtradas dentro de tu tope (' + escapeHtml(capLabel) + ').</p>' +
          '</div>' +
          '<div class="advisor-rows">' +
          exactMatches
            .map((p) => {
              const qty = getCartQty(p.id);
              return (
                '<div class="advisor-row">' +
                '<img class="advisor-thumb" src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.alt) + '" width="64" height="44" loading="lazy">' +
                '<div>' +
                '<button class="advisor-item-title" type="button" data-open-product="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</button>' +
                '<div class="advisor-item-meta">' + renderConditionBadge(p) + '<span>' + escapeHtml(p.summaryChips.join(' / ')) + '</span></div>' +
                '</div>' +
                '<div class="advisor-item-end">' +
                '<span class="advisor-price">' + escapeHtml(formatUsd(p.price)) + '</span>' +
                '<button class="add-btn' + (qty > 0 ? ' is-added' : '') + '" type="button" data-add-cart="' + escapeHtml(p.id) + '">' + escapeHtml(qty > 0 ? '+1 en lista (' + qty + ')' : '+ Cotizar') + '</button>' +
                '</div>' +
                '</div>'
              );
            })
            .join('') +
          '</div>' +
          (showConsultNote ? '<p class="advisor-note">También tenemos equipos por confirmar precio en catálogo (como Dell Latitude 5580).</p>' : '');
      }
    }

    if (focusSelector) {
      const target = controlsEl.querySelector(focusSelector);
      if (target) target.focus();
    }
  }

  function addToCart(id, silent) {
    if (!productById.has(id)) return;
    const existing = state.cart.find((item) => item.id === id);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + 1);
    } else {
      state.cart.push({ id, qty: 1 });
    }
    state.confirmClear = false;
    saveCart();
    syncViews();
    if (!silent) {
      const p = productById.get(id);
      if (p) showToast('Agregado a la lista: ' + p.name + '.');
    }
  }

  function updateCartQty(id, delta, focusAttr) {
    const entry = state.cart.find((item) => item.id === id);
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) {
      state.cart = state.cart.filter((item) => item.id !== id);
    } else {
      entry.qty = Math.min(99, entry.qty);
    }
    state.confirmClear = false;
    saveCart();
    syncViews();
    if (focusAttr) {
      const target = cartDrawer.querySelector(focusAttr);
      if (target) target.focus();
      else if (closeCartBtn) closeCartBtn.focus();
    }
  }

  function removeCartItem(id) {
    state.cart = state.cart.filter((item) => item.id !== id);
    state.confirmClear = false;
    saveCart();
    syncViews();
    if (closeCartBtn) closeCartBtn.focus();
  }

  function syncViews() {
    renderCart();
    if (page === 'home') renderHome();
    if (page === 'catalog') renderCatalog();
    if (page === 'builder') renderBuilder();
  }

  function isCashUsd() {
    return state.payment === store.paymentMethods[0];
  }

  function getCartMessage() {
    const lines = ['Hola ' + store.name + ', quiero confirmar esta lista de cotización:'];
    state.cart.forEach((entry) => {
      const p = productById.get(entry.id);
      if (!p) return;
      const spec = p.summaryChips.join(', ');
      const priceText = typeof p.price === 'number'
        ? formatUsd(p.price * entry.qty) + (p.isReference ? ' (bajo confirmación)' : '')
        : 'precio por confirmar';
      lines.push(
        '- ' + entry.qty + 'x ' + p.name + ' [' + p.conditionLabel + ', Cód. ' + p.sku + '] ' +
        '(' + spec + ') — ' + priceText
      );
    });

    const totals = getCartTotals();
    if (totals.confirmed > 0) {
      lines.push(
        isCashUsd()
          ? 'Subtotal en tienda (USD divisa): ' + formatUsd(totals.confirmed)
          : 'Subtotal de referencia en tienda (USD): ' + formatUsd(totals.confirmed) + ' — confirmar tasa del día en Bs.'
      );
    }
    if (totals.reference > 0) {
      lines.push('Bajo confirmación (precio ref.): ' + formatUsd(totals.reference));
    }
    if (totals.confirmed > 0 && totals.reference > 0) {
      lines.push('Total estimado (si se confirma existencia): ' + formatUsd(totals.confirmed + totals.reference));
    }
    if (totals.consultCount > 0) {
      lines.push('Artículos con precio por confirmar: ' + totals.consultCount);
    }
    lines.push('Pago: ' + state.payment);
    lines.push('Entrega: ' + state.delivery);
    if (state.delivery !== store.deliveryMethods[0]) {
      lines.push('Zona / ciudad: (completa aquí)');
    }
    return lines.join('\n');
  }

  function renderCart(focusSelector) {
    const totals = getCartTotals();
    if (headerCartCount) headerCartCount.textContent = String(totals.count);
    if (dockCartCount) dockCartCount.textContent = String(totals.count);

    if (cartPaymentChoices) {
      cartPaymentChoices.innerHTML = renderRadioGroup(
        'cart-payment',
        store.paymentMethods.map((m) => ({ id: m, label: m })),
        state.payment,
        'data-pay'
      );
    }

    if (cartDeliveryChoices) {
      cartDeliveryChoices.innerHTML = renderRadioGroup(
        'cart-delivery',
        store.deliveryMethods.map((d) => ({ id: d, label: d })),
        state.delivery,
        'data-del'
      );
    }

    updateCartClosureWarning();

    if (!cartItems || !cartTotals) return;

    if (!state.cart.length) {
      cartItems.innerHTML =
        '<div class="cart-empty">' +
        'Tu lista está vacía. Agrega artículos desde el catálogo o el armador de setup para preparar un solo mensaje de WhatsApp.' +
        '</div>';
      cartTotals.innerHTML = '<div class="total-row"><span>Total estimado</span><strong>$0</strong></div>';
      if (sendCartWaBtn) sendCartWaBtn.disabled = true;
      if (copyCartBtn) copyCartBtn.disabled = true;
      if (clearCartBtn) {
        clearCartBtn.disabled = true;
        clearCartBtn.textContent = 'Vaciar lista';
      }
      return;
    }

    if (sendCartWaBtn) sendCartWaBtn.disabled = false;
    if (copyCartBtn) copyCartBtn.disabled = false;
    if (clearCartBtn) {
      clearCartBtn.disabled = false;
      clearCartBtn.textContent = state.confirmClear ? '¿Vaciar todo?' : 'Vaciar lista';
    }

    cartItems.innerHTML = state.cart
      .map((entry) => {
        const p = productById.get(entry.id);
        if (!p) return '';
        const qtySafe = escapeHtml(String(entry.qty));
        const unitLabel = typeof p.price === 'number'
          ? formatUsd(p.price) + (entry.qty > 1 ? ' c/u' : '') + (p.isReference ? ' (ref.)' : '')
          : 'Precio por confirmar';
        const lineSub = typeof p.price === 'number' ? formatUsd(p.price * entry.qty) : 'Por confirmar';
        return (
          '<div class="cart-row">' +
          '<img class="cart-thumb" src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.alt) + '" width="58" height="44" loading="lazy">' +
          '<div>' +
          '<div class="cart-row-top">' +
          '<span class="cart-row-title">' + escapeHtml(p.name) + '</span>' +
          '<span class="cart-row-sub">' + escapeHtml(lineSub) + '</span>' +
          '</div>' +
          '<div class="cart-row-meta">' + escapeHtml(p.conditionLabel) + ' · ' + escapeHtml(unitLabel) + '</div>' +
          '<div class="cart-row-controls">' +
          '<div class="stepper">' +
          '<button type="button" data-qty-dec="' + escapeHtml(p.id) + '" aria-label="Disminuir cantidad de ' + escapeHtml(p.name) + '">−</button>' +
          '<span>' + qtySafe + '</span>' +
          '<button type="button" data-qty-inc="' + escapeHtml(p.id) + '" aria-label="Aumentar cantidad de ' + escapeHtml(p.name) + '">+</button>' +
          '</div>' +
          '<button class="link-remove" type="button" data-remove-item="' + escapeHtml(p.id) + '" aria-label="Quitar ' + escapeHtml(p.name) + '">Quitar</button>' +
          '</div>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    let html = '';
    if (totals.confirmed > 0) {
      const label = isCashUsd() ? 'En tienda (USD divisa)' : 'Referencia en tienda (USD)';
      html += '<div class="total-row"><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(formatUsd(totals.confirmed)) + '</strong></div>';
    }
    if (totals.reference > 0) {
      html += '<div class="total-row"><span>Bajo confirmación (precio ref.)</span><strong>' + escapeHtml(formatUsd(totals.reference)) + '</strong></div>';
    }
    if (totals.confirmed > 0 && totals.reference > 0) {
      html += '<div class="total-row total-row-grand"><span>Total estimado</span><strong>' + escapeHtml(formatUsd(totals.confirmed + totals.reference)) + '</strong></div>';
    }
    if (totals.consultCount > 0) {
      html += '<div class="total-row"><span>Precio por confirmar</span><strong>' + escapeHtml(String(totals.consultCount)) + (totals.consultCount === 1 ? ' artículo' : ' artículos') + '</strong></div>';
    }
    if (!isCashUsd()) {
      html += '<p class="cart-total-note">Pago Móvil / transferencia: confirmamos la tasa del día en Bs. y bancos por WhatsApp.</p>';
    }
    cartTotals.innerHTML = html;

    if (focusSelector) {
      const target = cartDrawer.querySelector(focusSelector);
      if (target) target.focus();
    }
  }

  function openProductModal(id) {
    const item = productById.get(id);
    if (!item || !productModal || !productModalBody) return;

    const isConsult = typeof item.price !== 'number';
    const priceWa = isConsult
      ? 'precio por confirmar (USD divisa)'
      : formatUsd(item.price) + (item.isReference ? ' (precio ref., confirmar existencia)' : ' (USD divisa)');
    const waText =
      'Hola ' + store.name + ', quiero consultar disponibilidad y precio final de:\n' +
      '- ' + item.name + ' [' + item.conditionLabel + ', Cód. ' + item.sku + ']\n' +
      '- ' + item.summaryChips.join(', ') + '\n' +
      '- Precio mostrado: ' + priceWa;

    const specRows = Object.entries(item.specs)
      .map(([k, v]) => '<tr><th scope="row">' + escapeHtml(k) + '</th><td>' + escapeHtml(v) + '</td></tr>')
      .join('');
    const includesRows = item.includes
      .map((line) => '<li>' + escapeHtml(line) + '</li>')
      .join('');
    const qty = getCartQty(item.id);

    productModalMeta.textContent = item.brand + ' · Cód. ' + item.sku;
    productModalBody.innerHTML =
      '<div class="modal-main-col">' +
      '<div class="card-badges">' + renderConditionBadge(item) + '</div>' +
      '<h2 class="modal-title" id="productModalTitle">' + escapeHtml(item.name) + '</h2>' +
      '<p class="modal-desc">' + escapeHtml(item.description) + '</p>' +
      '<div class="modal-price-strip">' +
      '<strong class="' + (isConsult ? 'is-consult' : '') + '">' + escapeHtml(formatUsd(item.price)) + '</strong>' +
      '<span>' + escapeHtml(item.isReference ? 'Bajo confirmación de existencia y precio' : item.priceNote) + '</span>' +
      '</div>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-primary" type="button" data-modal-add="' + escapeHtml(item.id) + '">' + escapeHtml(qty > 0 ? '+1 en lista (' + qty + ')' : 'Agregar a la lista') + '</button>' +
      '<a class="btn btn-wa" href="' + escapeHtml(buildWhatsAppUrl(waText)) + '" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>' +
      '</div>' +
      '<p class="modal-currency-note">Precios base en USD divisa en efectivo. Para Pago Móvil o transferencia en Bs., te confirmamos la tasa del día por WhatsApp.</p>' +
      '<table class="spec-table"><caption class="sr-only">Especificaciones técnicas de ' + escapeHtml(item.name) + '</caption><tbody>' + specRows + '</tbody></table>' +
      '</div>' +
      '<div class="modal-media-col">' +
      '<div class="modal-photo">' +
      '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.alt) + '" width="480" height="360">' +
      (item.isSharedPhoto ? '<span class="photo-ref-note">Foto referencial</span>' : '') +
      '</div>' +
      '<div class="modal-includes">' +
      '<h3>Contenido y respaldo</h3>' +
      '<ul>' + includesRows + '</ul>' +
      '</div>' +
      '</div>';

    const addBtn = productModalBody.querySelector('[data-modal-add]');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const opener = overlayStack.length ? overlayStack[overlayStack.length - 1].lastFocused : null;
        addToCart(item.id, true);
        closeOverlay(productModal, { skipFocusRestore: true });
        openOverlay(cartDrawer, closeCartBtn, opener);
      });
    }

    openOverlay(productModal, closeProductModalBtn);
  }

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
  }

  function openOverlay(el, focusTarget, explicitOpener) {
    if (!el) return;
    if (focusTimer) {
      clearTimeout(focusTimer);
      focusTimer = null;
    }
    const lastFocused = explicitOpener || document.activeElement;
    if (!overlayStack.some((item) => item.el === el)) {
      overlayStack.push({ el, lastFocused });
    }
    if (pageChrome) pageChrome.inert = true;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    if (el === mobileDrawer && openMenuBtn) openMenuBtn.setAttribute('aria-expanded', 'true');
    if (focusTarget) {
      focusTimer = setTimeout(() => {
        focusTarget.focus();
        focusTimer = null;
      }, 45);
    }
  }

  function closeOverlay(el, opts) {
    if (!el) return;
    if (focusTimer) {
      clearTimeout(focusTimer);
      focusTimer = null;
    }
    const options = opts || {};
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (el === mobileDrawer && openMenuBtn) openMenuBtn.setAttribute('aria-expanded', 'false');
    if (el === cartDrawer) {
      state.confirmClear = false;
      renderCart();
    }

    const idx = overlayStack.findIndex((item) => item.el === el);
    const popped = idx >= 0 ? overlayStack.splice(idx, 1)[0] : null;

    if (!overlayStack.length) {
      if (pageChrome) pageChrome.inert = false;
      document.body.classList.remove('no-scroll');
    }

    if (!options.skipFocusRestore && popped && popped.lastFocused && typeof popped.lastFocused.focus === 'function' && document.body.contains(popped.lastFocused)) {
      popped.lastFocused.focus();
    }
  }

  function handleOverlayKeydown(event) {
    if (!overlayStack.length) return;
    const top = overlayStack[overlayStack.length - 1].el;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOverlay(top);
      return;
    }
    if (event.key !== 'Tab') return;
    const list = getFocusable(top);
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleTablistKeydown(event) {
    const tablist = event.target.closest('[role="tablist"]');
    if (!tablist) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const idx = tabs.indexOf(event.target);
    if (idx < 0) return;
    event.preventDefault();
    let nextIdx = idx;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = tabs.length - 1;
    tabs[nextIdx].click();
    tabs[nextIdx].focus();
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('cat');
    if (cat && (cat === 'all' || cat === 'in-store' || categories.some((c) => c.id === cat))) {
      state.category = cat;
    }
    const cond = params.get('cond');
    if (cond === 'nuevo' || cond === 'grado-a') {
      state.condition = cond;
    }
    const use = params.get('use');
    if (use && useOptions.some((u) => u.id === use)) {
      state.use = use;
    }
    const sort = params.get('sort');
    if (sort === 'featured' || sort === 'price-asc' || sort === 'price-desc') {
      state.sort = sort;
    }
    const q = params.get('q');
    if (q) {
      state.search = q;
    }
    const mode = params.get('mode');
    if (mode === 'single' || mode === 'combo') {
      state.advisorMode = mode;
    }

    if (page === 'catalog') {
      const searchEl = document.getElementById('catalogSearch');
      const condEl = document.getElementById('conditionFilter');
      const sortEl = document.getElementById('sortSelect');
      if (searchEl && state.search) searchEl.value = state.search;
      if (condEl) condEl.value = state.condition;
      if (sortEl) sortEl.value = state.sort;
    }

    const quote = params.get('quote');
    const sku = params.get('sku');
    let dirty = false;

    if (quote) {
      const ids = quote.split(',').map((s) => s.trim()).filter((id) => productById.has(id));
      if (ids.length) {
        ids.forEach((id) => {
          if (!state.cart.some((c) => c.id === id)) state.cart.push({ id, qty: 1 });
        });
        saveCart();
      }
      params.delete('quote');
      dirty = true;
    }

    if (sku) {
      const skuNorm = sku.trim().toLowerCase();
      const found = products.find((p) => p.sku.toLowerCase() === skuNorm || p.id.toLowerCase() === skuNorm);
      params.delete('sku');
      dirty = true;
      if (found) {
        setTimeout(() => openProductModal(found.id), 90);
      }
    } else if (quote) {
      setTimeout(() => openOverlay(cartDrawer, closeCartBtn), 90);
    }

    if (dirty) {
      const qs = params.toString();
      try {
        history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
      } catch {
        return;
      }
    }
  }

  function bindGlobalEvents() {
    if (headerCartBtn) headerCartBtn.addEventListener('click', () => openOverlay(cartDrawer, closeCartBtn));
    if (dockCartBtn) dockCartBtn.addEventListener('click', () => openOverlay(cartDrawer, closeCartBtn));
    if (closeCartBtn) closeCartBtn.addEventListener('click', () => closeOverlay(cartDrawer));
    if (openMenuBtn) openMenuBtn.addEventListener('click', () => openOverlay(mobileDrawer, closeMenuBtn));
    if (closeMenuBtn) closeMenuBtn.addEventListener('click', () => closeOverlay(mobileDrawer));
    if (closeProductModalBtn) closeProductModalBtn.addEventListener('click', () => closeOverlay(productModal));

    document.querySelectorAll('[data-close]').forEach((node) => {
      node.addEventListener('click', () => {
        const target = document.getElementById(node.dataset.close);
        if (target) closeOverlay(target);
      });
    });

    if (mobileDrawer) {
      mobileDrawer.querySelectorAll('.mobile-nav a').forEach((link) => {
        link.addEventListener('click', () => closeOverlay(mobileDrawer, { skipFocusRestore: true }));
      });
    }

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 860 && mobileDrawer && mobileDrawer.classList.contains('is-open')) {
        closeOverlay(mobileDrawer, { skipFocusRestore: true });
      }
    });

    document.addEventListener('keydown', handleOverlayKeydown);
    document.addEventListener('keydown', handleTablistKeydown);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (clockTimer) {
          clearInterval(clockTimer);
          clockTimer = null;
        }
      } else {
        updateStoreStatus();
        if (!clockTimer) clockTimer = setInterval(updateStoreStatus, 60000);
      }
    });

    if (sendCartWaBtn) {
      sendCartWaBtn.addEventListener('click', () => {
        if (!state.cart.length) return;
        const win = window.open(buildWhatsAppUrl(getCartMessage()), '_blank', 'noopener,noreferrer');
        if (!win) {
          showToast('Tu navegador bloqueó WhatsApp. Usa «Copiar resumen».');
        } else {
          showToast('Abriendo WhatsApp…');
        }
      });
    }

    if (copyCartBtn) {
      copyCartBtn.addEventListener('click', () => {
        if (!state.cart.length) return;
        copyText(getCartMessage(), 'Resumen copiado.');
      });
    }

    if (clearCartBtn) {
      clearCartBtn.addEventListener('click', () => {
        if (!state.cart.length) return;
        if (!state.confirmClear) {
          state.confirmClear = true;
          renderCart();
          return;
        }
        state.cart = [];
        state.confirmClear = false;
        saveCart();
        syncViews();
        showToast('Lista de cotización vaciada.');
      });
    }

    const gradeToggle = document.getElementById('gradeInfoToggle');
    const gradePanel = document.getElementById('gradeInfoPanel');
    if (gradeToggle && gradePanel) {
      gradeToggle.addEventListener('click', () => {
        const expanded = gradeToggle.getAttribute('aria-expanded') === 'true';
        gradeToggle.setAttribute('aria-expanded', String(!expanded));
        gradePanel.hidden = expanded;
      });
    }

    const searchEl = document.getElementById('catalogSearch');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.search = searchEl.value;
          renderCatalog();
          syncCatalogUrl();
        }, 160);
      });
    }

    const condEl = document.getElementById('conditionFilter');
    if (condEl) {
      condEl.addEventListener('change', () => {
        state.condition = condEl.value;
        renderCatalog();
        syncCatalogUrl();
      });
    }

    const sortEl = document.getElementById('sortSelect');
    if (sortEl) {
      sortEl.addEventListener('change', () => {
        state.sort = sortEl.value;
        renderCatalog();
        syncCatalogUrl();
      });
    }

    const copyAddressBtn = document.getElementById('copyAddressBtn');
    if (copyAddressBtn) {
      copyAddressBtn.addEventListener('click', () => {
        copyText(store.addressFull, 'Dirección copiada.');
      });
    }

    const quickWaForm = document.getElementById('quickWaForm');
    const quickWaInput = document.getElementById('quickWaInput');
    const quickWaError = document.getElementById('quickWaError');
    if (quickWaForm && quickWaInput && quickWaError) {
      quickWaInput.addEventListener('input', () => {
        if (quickWaInput.value.trim().length >= 3) {
          quickWaError.textContent = '';
          quickWaInput.removeAttribute('aria-invalid');
        }
      });
      quickWaForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const val = quickWaInput.value.trim();
        if (val.length < 3) {
          quickWaError.textContent = 'Escribe al menos 3 caracteres sobre el equipo o repuesto que buscas.';
          quickWaInput.setAttribute('aria-invalid', 'true');
          quickWaInput.focus();
          return;
        }
        quickWaError.textContent = '';
        quickWaInput.removeAttribute('aria-invalid');
        const win = window.open(
          buildWhatsAppUrl('Hola ' + store.name + ', quiero consultar: ' + val),
          '_blank',
          'noopener,noreferrer'
        );
        if (!win) {
          showToast('Tu navegador bloqueó WhatsApp. Escríbenos al ' + store.whatsappDisplay + '.');
        } else {
          showToast('Abriendo WhatsApp…');
        }
      });
    }

    document.body.addEventListener('change', (event) => {
      const target = event.target;
      if (target.matches('[data-pay]')) {
        state.payment = target.dataset.pay;
        renderCart('[data-pay="' + CSS.escape(state.payment) + '"]');
        return;
      }
      if (target.matches('[data-del]')) {
        state.delivery = target.dataset.del;
        renderCart('[data-del="' + CSS.escape(state.delivery) + '"]');
        return;
      }
      if (target.matches('[data-combo-use]')) {
        state.comboUse = target.dataset.comboUse;
        renderBuilder('[data-combo-use="' + CSS.escape(state.comboUse) + '"]');
        return;
      }
      if (target.matches('[data-combo-tier]')) {
        state.comboTier = target.dataset.comboTier;
        renderBuilder('[data-combo-tier="' + CSS.escape(state.comboTier) + '"]');
        return;
      }
      if (target.matches('[data-rec-use]')) {
        state.recUse = target.dataset.recUse;
        renderBuilder('[data-rec-use="' + CSS.escape(state.recUse) + '"]');
        return;
      }
      if (target.matches('[data-rec-cap]')) {
        state.recBudgetMax = Number(target.dataset.recCap);
        renderBuilder('[data-rec-cap="' + CSS.escape(String(state.recBudgetMax)) + '"]');
        return;
      }
      if (target.matches('[data-rec-format]')) {
        state.recFormat = target.dataset.recFormat;
        renderBuilder('[data-rec-format="' + CSS.escape(state.recFormat) + '"]');
      }
    });

    document.body.addEventListener('click', (event) => {
      const openProd = event.target.closest('[data-open-product]');
      if (openProd) {
        openProductModal(openProd.dataset.openProduct);
        return;
      }

      const addBtn = event.target.closest('[data-add-cart]');
      if (addBtn) {
        addToCart(addBtn.dataset.addCart, false);
        return;
      }

      const comboBtn = event.target.closest('[data-add-combo]');
      if (comboBtn) {
        const ids = comboBtn.dataset.addCombo.split(',').filter((id) => productById.has(id));
        if (ids.length) {
          ids.forEach((id) => addToCart(id, true));
          showToast('Combo de ' + ids.length + ' artículos agregado a la lista.');
          openOverlay(cartDrawer, closeCartBtn);
        }
        return;
      }

      const catBtn = event.target.closest('[data-cat]');
      if (catBtn) {
        state.category = catBtn.dataset.cat;
        renderCatalogTabs('[data-cat="' + CSS.escape(state.category) + '"]');
        renderCatalog();
        syncCatalogUrl();
        scrollToElement(document.getElementById('catalogPanel'));
        return;
      }

      const useBtn = event.target.closest('[data-use]');
      if (useBtn) {
        state.use = useBtn.dataset.use;
        renderUseChips('[data-use="' + CSS.escape(state.use) + '"]');
        renderCatalog();
        syncCatalogUrl();
        return;
      }

      const modeBtn = event.target.closest('[data-advisor-mode]');
      if (modeBtn) {
        state.advisorMode = modeBtn.dataset.advisorMode;
        renderBuilder();
        return;
      }

      const decBtn = event.target.closest('[data-qty-dec]');
      if (decBtn) {
        const id = decBtn.dataset.qtyDec;
        updateCartQty(id, -1, '[data-qty-dec="' + CSS.escape(id) + '"]');
        return;
      }

      const incBtn = event.target.closest('[data-qty-inc]');
      if (incBtn) {
        const id = incBtn.dataset.qtyInc;
        updateCartQty(id, 1, '[data-qty-inc="' + CSS.escape(id) + '"]');
        return;
      }

      const remBtn = event.target.closest('[data-remove-item]');
      if (remBtn) {
        removeCartItem(remBtn.dataset.removeItem);
      }
    });
  }

  function init() {
    applyUrlParams();
    hydrateStoreData();
    updateStoreStatus();
    clockTimer = setInterval(updateStoreStatus, 60000);
    if (page === 'home') renderHome();
    if (page === 'catalog') {
      renderCatalogTabs();
      renderUseChips();
      renderCatalog();
    }
    if (page === 'builder') renderBuilder();
    renderCart();
    bindGlobalEvents();
  }

  init();
})();

(function initPortfolioReturnBar() {
  var path = decodeURIComponent(window.location.pathname || '').toLowerCase();
  if (path.indexOf('/gamatech-maracaibo/') === -1) return;

  function mount() {
    if (!document.body || document.getElementById('rf-portfolio-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'rf-portfolio-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Navegación de portafolio');
    bar.style.cssText = 'background:#151412;color:#f4f1ea;border-bottom:1px solid rgba(244,241,234,0.16);min-height:36px;padding:6px 16px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:13px;line-height:1.4;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 18px;box-sizing:border-box;width:100%;';

    var left = document.createElement('a');
    left.href = '../index.html';
    left.textContent = '← Volver al portafolio · Richard Fernández';
    left.style.cssText = 'color:#f4f1ea;text-decoration:none;font-weight:600;white-space:nowrap;';

    var right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:14px;';

    var allLink = document.createElement('a');
    allLink.href = '../proyectos.html';
    allLink.textContent = 'Ver todos los proyectos';
    allLink.style.cssText = 'color:#d7d2c8;text-decoration:none;font-weight:500;';
    right.appendChild(allLink);

    bar.appendChild(left);
    bar.appendChild(right);
    document.body.prepend(bar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
