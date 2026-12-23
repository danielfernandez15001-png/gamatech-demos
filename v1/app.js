(function () {
  const store = window.GAMATECH_STORE;
  const categories = window.GAMATECH_CATEGORIES;
  const heroSlides = window.GAMATECH_HERO_SLIDES;
  const products = window.GAMATECH_PRODUCTS;

  const STORAGE_CART_KEY = 'gamatech_quote_cart_v1';

  const state = {
    category: 'all',
    condition: 'all',
    search: '',
    sort: 'featured',
    heroIndex: 0,
    compareIds: [],
    cart: loadCart(),
    recUse: 'gaming',
    recBudget: 'mid',
    recFormat: 'laptop',
    lastFocusedEl: null
  };

  const els = {
    topbarStatusPill: document.getElementById('topbarStatusPill'),
    topbarStatusText: document.getElementById('topbarStatusText'),
    storeStatusBadge: document.getElementById('storeStatusBadge'),
    storeStatusLabel: document.getElementById('storeStatusLabel'),
    seasonalBannerText: document.getElementById('seasonalBannerText'),
    headerSearchBtn: document.getElementById('headerSearchBtn'),
    openCartBtn: document.getElementById('openCartBtn'),
    cartCount: document.getElementById('cartCount'),
    openMenuBtn: document.getElementById('openMenuBtn'),
    closeMenuBtn: document.getElementById('closeMenuBtn'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    heroSlideImage: document.getElementById('heroSlideImage'),
    heroSlideKicker: document.getElementById('heroSlideKicker'),
    heroSlideTitle: document.getElementById('heroSlideTitle'),
    heroSlideMeta: document.getElementById('heroSlideMeta'),
    heroSlidePrice: document.getElementById('heroSlidePrice'),
    heroSlideTabs: document.getElementById('heroSlideTabs'),
    heroSlideActionBtn: document.getElementById('heroSlideActionBtn'),
    categoriesGrid: document.getElementById('categoriesGrid'),
    categoryTabs: document.getElementById('categoryTabs'),
    catalogSearch: document.getElementById('catalogSearch'),
    conditionFilter: document.getElementById('conditionFilter'),
    sortSelect: document.getElementById('sortSelect'),
    catalogCountText: document.getElementById('catalogCountText'),
    productsGrid: document.getElementById('productsGrid'),
    recUseOptions: document.getElementById('recUseOptions'),
    recBudgetOptions: document.getElementById('recBudgetOptions'),
    recFormatOptions: document.getElementById('recFormatOptions'),
    recMatchBadge: document.getElementById('recMatchBadge'),
    recResults: document.getElementById('recResults'),
    recWaCta: document.getElementById('recWaCta'),
    paymentChips: document.getElementById('paymentChips'),
    copyAddressBtn: document.getElementById('copyAddressBtn'),
    inquiryForm: document.getElementById('inquiryForm'),
    inqName: document.getElementById('inqName'),
    inqCategory: document.getElementById('inqCategory'),
    inqDelivery: document.getElementById('inqDelivery'),
    inqMessage: document.getElementById('inqMessage'),
    inqNameError: document.getElementById('inqNameError'),
    inqMessageError: document.getElementById('inqMessageError'),
    copyInquiryBtn: document.getElementById('copyInquiryBtn'),
    footerCategoryLinks: document.getElementById('footerCategoryLinks'),
    compareBar: document.getElementById('compareBar'),
    compareBarItems: document.getElementById('compareBarItems'),
    clearCompareBtn: document.getElementById('clearCompareBtn'),
    openCompareBtn: document.getElementById('openCompareBtn'),
    productModal: document.getElementById('productModal'),
    productModalSku: document.getElementById('productModalSku'),
    productModalBody: document.getElementById('productModalBody'),
    closeProductModalBtn: document.getElementById('closeProductModalBtn'),
    compareModal: document.getElementById('compareModal'),
    compareModalBody: document.getElementById('compareModalBody'),
    closeCompareModalBtn: document.getElementById('closeCompareModalBtn'),
    cartDrawer: document.getElementById('cartDrawer'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    cartItems: document.getElementById('cartItems'),
    cartDeliverySelect: document.getElementById('cartDeliverySelect'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    sendCartWaBtn: document.getElementById('sendCartWaBtn'),
    copyCartBtn: document.getElementById('copyCartBtn'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
    } catch {
      return;
    }
  }

  function formatPrice(value) {
    if (typeof value !== 'number') return 'Consultar';
    return '$' + value.toLocaleString('en-US');
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function buildWhatsAppUrl(text) {
    return 'https://wa.me/' + store.whatsappNumber + '?text=' + encodeURIComponent(text);
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  async function copyText(text, successMsg) {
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
        document.execCommand('copy');
        temp.remove();
      }
      showToast(successMsg);
    } catch {
      showToast('No se pudo copiar automáticamente.');
    }
  }

  function getCategoryLabel(id) {
    const found = categories.find((c) => c.id === id);
    return found ? found.label : id;
  }

  function updateStoreOpenStatus() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Caracas',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
    const totalMinutes = hour * 60 + minute;

    const isSunday = weekday === 'Sun';
    const openAt = 9 * 60 + 30;
    const closeAt = isSunday ? 15 * 60 : 17 * 60;
    const isOpen = totalMinutes >= openAt && totalMinutes < closeAt;

    const shortText = isOpen ? 'Abierto ahora · Maracaibo' : 'Cerrado ahora · Atención WA';
    const longText = isOpen
      ? 'Abierto ahora (hasta ' + (isSunday ? '3:00 p.m.' : '5:00 p.m.') + ')'
      : 'Fuera de horario (abre 9:30 a.m.)';

    els.topbarStatusText.textContent = shortText;
    els.topbarStatusPill.classList.toggle('is-open', isOpen);
    els.storeStatusLabel.textContent = longText;
    els.storeStatusBadge.classList.toggle('is-open', isOpen);
  }

  function renderHeroSlide(index) {
    state.heroIndex = (index + heroSlides.length) % heroSlides.length;
    const slide = heroSlides[state.heroIndex];
    els.heroSlideImage.src = slide.image;
    els.heroSlideImage.alt = slide.alt;
    els.heroSlideKicker.textContent = slide.kicker;
    els.heroSlideTitle.textContent = slide.title;
    els.heroSlideMeta.textContent = slide.meta;
    els.heroSlidePrice.textContent = slide.priceLabel;

    els.heroSlideTabs.innerHTML = heroSlides
      .map((s, idx) => {
        const active = idx === state.heroIndex;
        return '<button class="slide-tab' + (active ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + active + '" data-slide="' + idx + '">0' + (idx + 1) + '</button>';
      })
      .join('');
  }

  function renderCategories() {
    els.categoriesGrid.innerHTML = categories
      .map((cat) => {
        const count = products.filter((p) => p.category === cat.id).length;
        return (
          '<button class="category-card" type="button" data-select-category="' + escapeHtml(cat.id) + '">' +
          '<div class="category-thumb">' +
          '<img src="' + escapeHtml(cat.image) + '" alt="' + escapeHtml(cat.alt) + '" loading="lazy">' +
          '</div>' +
          '<div class="category-head">' +
          '<h3 class="category-title">' + escapeHtml(cat.label) + '</h3>' +
          '<span class="category-count">' + count + ' ítems</span>' +
          '</div>' +
          '<p class="category-desc">' + escapeHtml(cat.subtitle) + '</p>' +
          '<span class="category-cta">Ver línea →</span>' +
          '</button>'
        );
      })
      .join('');

    els.footerCategoryLinks.innerHTML = categories
      .map(
        (cat) =>
          '<button type="button" data-select-category="' + escapeHtml(cat.id) + '">' + escapeHtml(cat.label) + '</button>'
      )
      .join('');
  }

  function renderCategoryTabs() {
    const items = [{ id: 'all', short: 'Todo' }, ...categories];
    els.categoryTabs.innerHTML = items
      .map((item) => {
        const active = state.category === item.id;
        return (
          '<button class="filter-pill' +
          (active ? ' is-active' : '') +
          '" type="button" role="tab" aria-selected="' +
          active +
          '" data-filter-category="' +
          escapeHtml(item.id) +
          '">' +
          escapeHtml(item.short) +
          '</button>'
        );
      })
      .join('');
  }

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();
    const list = products.filter((item) => {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.condition !== 'all' && item.condition !== state.condition) return false;
      if (!query) return true;
      const hay = [
        item.name,
        item.brand,
        item.sku,
        item.category,
        item.description,
        item.conditionLabel,
        ...item.summaryChips,
        ...Object.values(item.specs)
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(query);
    });

    const sorted = [...list];
    if (state.sort === 'price-asc') {
      sorted.sort((a, b) => (a.price ?? 999999) - (b.price ?? 999999));
    } else if (state.sort === 'price-desc') {
      sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    } else if (state.sort === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    } else {
      sorted.sort((a, b) => a.featuredRank - b.featuredRank);
    }
    return sorted;
  }

  function renderProducts() {
    const list = getFilteredProducts();
    const label = state.category === 'all' ? 'todo el catálogo' : getCategoryLabel(state.category).toLowerCase();
    els.catalogCountText.textContent =
      list.length + (list.length === 1 ? ' producto en ' : ' productos en ') + label;

    if (!list.length) {
      const waQuery = buildWhatsAppUrl(
        'Hola Gamatech, busco este equipo/producto: "' + (state.search || label) + '". ¿Lo tienen disponible o por encargo?'
      );
      els.productsGrid.innerHTML =
        '<div class="empty-state">' +
        '<h3>No encontramos resultados para esa búsqueda</h3>' +
        '<p>Prueba limpiando los filtros o escríbenos por WhatsApp para confirmarte stock o encargo directo.</p>' +
        '<div class="empty-actions">' +
        '<button class="btn btn-outline" type="button" id="resetFiltersBtn">Ver todo el catálogo</button>' +
        '<a class="btn btn-positive" href="' + escapeHtml(waQuery) + '" target="_blank" rel="noopener noreferrer">Preguntar por WhatsApp</a>' +
        '</div>' +
        '</div>';
      const resetBtn = document.getElementById('resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.category = 'all';
          state.condition = 'all';
          state.search = '';
          state.sort = 'featured';
          els.catalogSearch.value = '';
          els.conditionFilter.value = 'all';
          els.sortSelect.value = 'featured';
          renderCategoryTabs();
          renderProducts();
        });
      }
      return;
    }

    els.productsGrid.innerHTML = list
      .map((item) => {
        const isCompared = state.compareIds.includes(item.id);
        const badgeClass = item.condition === 'grado-a' ? 'is-refurb' : 'is-new';
        const priceClass = typeof item.price === 'number' ? '' : ' is-consult';
        const chips = item.summaryChips
          .map((chip) => '<span class="spec-chip">' + escapeHtml(chip) + '</span>')
          .join('');
        const subNote = item.isReference ? 'Referencia · confirmar' : item.priceNote;

        return (
          '<article class="product-card">' +
          '<div class="product-media">' +
          '<button type="button" data-open-product="' + escapeHtml(item.id) + '" aria-label="Ver detalles de ' + escapeHtml(item.name) + '">' +
          '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.alt) + '" loading="lazy">' +
          '</button>' +
          '<span class="condition-badge ' + badgeClass + '">' + escapeHtml(item.conditionLabel) + '</span>' +
          '<button class="compare-chip-btn' + (isCompared ? ' is-selected' : '') + '" type="button" data-toggle-compare="' + escapeHtml(item.id) + '" aria-pressed="' + isCompared + '">' +
          (isCompared ? 'En lista' : 'Comparar') +
          '</button>' +
          '</div>' +
          '<div class="product-body">' +
          '<div class="product-top-meta">' +
          '<span>' + escapeHtml(item.brand) + '</span>' +
          '<span>' + escapeHtml(item.sku) + '</span>' +
          '</div>' +
          '<h3 class="product-title"><button type="button" data-open-product="' + escapeHtml(item.id) + '">' + escapeHtml(item.name) + '</button></h3>' +
          '<div class="spec-chips">' + chips + '</div>' +
          '<div class="product-footer">' +
          '<div class="product-price-wrap">' +
          '<span class="product-price' + priceClass + '">' + escapeHtml(formatPrice(item.price)) + '</span>' +
          '<span class="product-price-note">' + escapeHtml(subNote) + '</span>' +
          '</div>' +
          '<div class="product-actions">' +
          '<button class="btn btn-sm btn-outline" type="button" data-open-product="' + escapeHtml(item.id) + '">Ficha</button>' +
          '<button class="btn btn-sm btn-primary" type="button" data-add-cart="' + escapeHtml(item.id) + '">Cotizar</button>' +
          '</div>' +
          '</div>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderCompareBar() {
    const selected = state.compareIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean);

    els.compareBar.classList.toggle('is-visible', selected.length > 0);
    els.compareBarItems.innerHTML = selected
      .map(
        (item) =>
          '<span class="compare-pill">' +
          escapeHtml(item.name) +
          '<button type="button" data-remove-compare="' + escapeHtml(item.id) + '" aria-label="Quitar ' + escapeHtml(item.name) + '">×</button>' +
          '</span>'
      )
      .join('');
    els.openCompareBtn.textContent = 'Comparar (' + selected.length + ')';
    els.openCompareBtn.disabled = selected.length < 2;
  }

  function toggleCompare(id) {
    if (state.compareIds.includes(id)) {
      state.compareIds = state.compareIds.filter((item) => item !== id);
    } else {
      if (state.compareIds.length >= 3) {
        showToast('Puedes comparar hasta 3 equipos a la vez.');
        return;
      }
      state.compareIds = [...state.compareIds, id];
    }
    renderProducts();
    renderCompareBar();
  }

  function openCompareModal() {
    const selected = state.compareIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean);
    if (selected.length < 2) return;

    const allKeys = Array.from(
      new Set(selected.flatMap((p) => Object.keys(p.specs)))
    );

    const headCols = selected
      .map(
        (p) =>
          '<th>' +
          escapeHtml(p.name) +
          '<div class="showcase-meta">' + escapeHtml(formatPrice(p.price)) + ' · ' + escapeHtml(p.conditionLabel) + '</div>' +
          '</th>'
      )
      .join('');

    const rows = allKeys
      .map((key) => {
        const vals = selected
          .map((p) => '<td>' + escapeHtml(p.specs[key] || '—') + '</td>')
          .join('');
        return '<tr><th>' + escapeHtml(key) + '</th>' + vals + '</tr>';
      })
      .join('');

    els.compareModalBody.innerHTML =
      '<table class="compare-table">' +
      '<thead><tr><th>Especificación</th>' + headCols + '</tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '</table>';

    openOverlay(els.compareModal, els.closeCompareModalBtn);
  }

  function openProductModal(id) {
    const item = products.find((p) => p.id === id);
    if (!item) return;

    const waText =
      'Hola Gamatech Maracaibo, me interesa consultar disponibilidad y precio final de:\n' +
      '- ' + item.name + ' (' + item.sku + ')\n' +
      '- Precio mostrado: ' + formatPrice(item.price) + (item.isReference ? ' (referencial)' : ' (divisa)');

    const specRows = Object.entries(item.specs)
      .map(([k, v]) => '<tr><th>' + escapeHtml(k) + '</th><td>' + escapeHtml(v) + '</td></tr>')
      .join('');

    const includesRows = item.includes
      .map((line) => '<li>' + escapeHtml(line) + '</li>')
      .join('');

    els.productModalSku.textContent = item.brand + ' · ' + item.sku;
    els.productModalBody.innerHTML =
      '<div>' +
      '<div class="modal-image-box">' +
      '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.alt) + '">' +
      '</div>' +
      '<div class="modal-includes">' +
      '<h4>Incluye y soporte</h4>' +
      '<ul>' + includesRows + '</ul>' +
      '</div>' +
      '</div>' +
      '<div>' +
      '<span class="condition-badge ' + (item.condition === 'grado-a' ? 'is-refurb' : 'is-new') + '" style="position:static;display:inline-flex;">' +
      escapeHtml(item.conditionLabel) +
      '</span>' +
      '<h2 class="modal-title" id="productModalTitle">' + escapeHtml(item.name) + '</h2>' +
      '<p class="modal-desc">' + escapeHtml(item.description) + '</p>' +
      '<div class="modal-price-box">' +
      '<span class="modal-price">' + escapeHtml(formatPrice(item.price)) + '</span>' +
      '<span class="product-price-note">' + escapeHtml(item.isReference ? 'Referencia · confirmar en tienda' : item.priceNote) + '</span>' +
      '</div>' +
      '<table class="spec-table">' + specRows + '</table>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-primary" type="button" data-modal-add="' + escapeHtml(item.id) + '">Agregar a cotización</button>' +
      '<a class="btn btn-positive" href="' + escapeHtml(buildWhatsAppUrl(waText)) + '" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>' +
      '</div>' +
      '</div>';

    const addBtn = els.productModalBody.querySelector('[data-modal-add]');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        addToCart(item.id);
        closeOverlay(els.productModal);
        openOverlay(els.cartDrawer, els.closeCartBtn);
      });
    }

    openOverlay(els.productModal, els.closeProductModalBtn);
  }

  function addToCart(id) {
    const existing = state.cart.find((entry) => entry.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id, qty: 1 });
    }
    saveCart();
    renderCart();
    const item = products.find((p) => p.id === id);
    if (item) showToast('Agregado a tu cotización: ' + item.name);
  }

  function updateCartQty(id, delta) {
    const entry = state.cart.find((c) => c.id === id);
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) {
      state.cart = state.cart.filter((c) => c.id !== id);
    }
    saveCart();
    renderCart();
  }

  function removeFromCart(id) {
    state.cart = state.cart.filter((c) => c.id !== id);
    saveCart();
    renderCart();
  }

  function getCartSummaryText() {
    const delivery = els.cartDeliverySelect.value;
    const lines = ['Hola Gamatech Maracaibo, quiero confirmar esta cotización:'];
    let total = 0;
    let hasConsult = false;

    state.cart.forEach((entry) => {
      const p = products.find((item) => item.id === entry.id);
      if (!p) return;
      if (typeof p.price === 'number') {
        total += p.price * entry.qty;
        lines.push('- ' + entry.qty + 'x ' + p.name + ' (' + p.sku + ') · ' + formatPrice(p.price * entry.qty));
      } else {
        hasConsult = true;
        lines.push('- ' + entry.qty + 'x ' + p.name + ' (' + p.sku + ') · Consultar precio');
      }
    });

    lines.push('Entrega: ' + delivery);
    lines.push(
      'Subtotal estimado en divisa: ' +
        formatPrice(total) +
        (hasConsult ? ' + ítems por confirmar' : '')
    );
    return lines.join('\n');
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, entry) => sum + entry.qty, 0);
    els.cartCount.textContent = String(totalCount);

    if (!state.cart.length) {
      els.cartItems.innerHTML =
        '<div class="cart-empty">' +
        'Tu lista de cotización está vacía. Agrega laptops, PCs, micrófonos, ratones o consolas para enviar un solo mensaje por WhatsApp.' +
        '</div>';
      els.cartSubtotal.textContent = '$0';
      els.sendCartWaBtn.disabled = true;
      els.copyCartBtn.disabled = true;
      return;
    }

    els.sendCartWaBtn.disabled = false;
    els.copyCartBtn.disabled = false;

    let subtotal = 0;
    let hasConsult = false;

    els.cartItems.innerHTML = state.cart
      .map((entry) => {
        const p = products.find((item) => item.id === entry.id);
        if (!p) return '';
        if (typeof p.price === 'number') {
          subtotal += p.price * entry.qty;
        } else {
          hasConsult = true;
        }
        return (
          '<div class="cart-item">' +
          '<div class="cart-item-img"><img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.alt) + '"></div>' +
          '<div>' +
          '<div class="cart-item-title">' + escapeHtml(p.name) + '</div>' +
          '<div class="cart-item-price">' + escapeHtml(formatPrice(p.price)) + (p.isReference ? ' · ref.' : '') + '</div>' +
          '<div class="cart-item-controls">' +
          '<div class="qty-stepper">' +
          '<button type="button" data-qty-dec="' + escapeHtml(p.id) + '" aria-label="Disminuir cantidad">−</button>' +
          '<span>' + entry.qty + '</span>' +
          '<button type="button" data-qty-inc="' + escapeHtml(p.id) + '" aria-label="Aumentar cantidad">+</button>' +
          '</div>' +
          '<button class="remove-btn" type="button" data-remove-cart="' + escapeHtml(p.id) + '">Quitar</button>' +
          '</div>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    els.cartSubtotal.textContent = formatPrice(subtotal) + (hasConsult ? ' +' : '');
  }

  const recUses = [
    { id: 'estudio', label: 'Estudio / Oficina' },
    { id: 'gaming', label: 'Gaming' },
    { id: 'streaming', label: 'Streaming / Audio' },
    { id: 'diseno', label: 'Diseño / Edición' }
  ];

  const recBudgets = [
    { id: 'low', label: 'Hasta $450', min: 0, max: 450 },
    { id: 'mid', label: '$450 – $950', min: 450, max: 950 },
    { id: 'high', label: '$950 – $1,400', min: 950, max: 1400 },
    { id: 'pro', label: 'Más de $1,400', min: 1400, max: 99999 }
  ];

  const recFormats = [
    { id: 'laptop', label: 'Laptop' },
    { id: 'pc', label: 'PC / Torre' },
    { id: 'gear', label: 'Periféricos / Consolas' }
  ];

  function renderRecommenderControls() {
    els.recUseOptions.innerHTML = recUses
      .map(
        (opt) =>
          '<button class="inverse-pill' + (state.recUse === opt.id ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + (state.recUse === opt.id) + '" data-rec-use="' + opt.id + '">' +
          escapeHtml(opt.label) +
          '</button>'
      )
      .join('');

    els.recBudgetOptions.innerHTML = recBudgets
      .map(
        (opt) =>
          '<button class="inverse-pill' + (state.recBudget === opt.id ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + (state.recBudget === opt.id) + '" data-rec-budget="' + opt.id + '">' +
          escapeHtml(opt.label) +
          '</button>'
      )
      .join('');

    els.recFormatOptions.innerHTML = recFormats
      .map(
        (opt) =>
          '<button class="inverse-pill' + (state.recFormat === opt.id ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + (state.recFormat === opt.id) + '" data-rec-format="' + opt.id + '">' +
          escapeHtml(opt.label) +
          '</button>'
      )
      .join('');
  }

  function renderRecommendations() {
    const budget = recBudgets.find((b) => b.id === state.recBudget) || recBudgets[1];
    const allowedCategories =
      state.recFormat === 'laptop'
        ? ['laptops']
        : state.recFormat === 'pc'
          ? ['pcs']
          : ['microfonos', 'ratones', 'consolas', 'accesorios'];

    const pool = products.filter((p) => allowedCategories.includes(p.category));
    const scored = pool
      .map((p) => {
        let score = 0;
        if (p.uses.includes(state.recUse)) score += 3;
        if (typeof p.price === 'number') {
          if (p.price >= budget.min && p.price <= budget.max) {
            score += 4;
          } else {
            const dist = p.price < budget.min ? budget.min - p.price : p.price - budget.max;
            score += Math.max(0, 2 - dist / 600);
          }
        }
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry) => entry.product);

    els.recMatchBadge.textContent = scored.length + (scored.length === 1 ? ' opción' : ' opciones');
    els.recResults.innerHTML = scored
      .map(
        (p) =>
          '<div class="rec-item">' +
          '<div class="rec-thumb"><img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.alt) + '" loading="lazy"></div>' +
          '<div>' +
          '<div class="rec-name">' + escapeHtml(p.name) + '</div>' +
          '<div class="rec-specs">' + escapeHtml(p.summaryChips.join(' · ')) + '</div>' +
          '</div>' +
          '<div class="rec-price">' + escapeHtml(formatPrice(p.price)) + '</div>' +
          '</div>'
      )
      .join('');

    const useLabel = recUses.find((u) => u.id === state.recUse)?.label || state.recUse;
    const fmtLabel = recFormats.find((f) => f.id === state.recFormat)?.label || state.recFormat;
    const msg =
      'Hola Gamatech Maracaibo, usé el asesor rápido de la web:\n' +
      '- Uso: ' + useLabel + '\n' +
      '- Presupuesto: ' + budget.label + '\n' +
      '- Formato: ' + fmtLabel + '\n' +
      '- Me sugirió: ' + scored.map((p) => p.name).join(', ') + '.\n' +
      '¿Qué disponibilidad tienen?';
    els.recWaCta.href = buildWhatsAppUrl(msg);
  }

  function renderPayments() {
    els.paymentChips.innerHTML = store.payments
      .map((method) => '<span class="payment-chip">' + escapeHtml(method) + '</span>')
      .join('');
  }

  function openOverlay(overlayEl, focusTarget) {
    state.lastFocusedEl = document.activeElement;
    overlayEl.classList.add('is-open');
    overlayEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    if (focusTarget) {
      setTimeout(() => focusTarget.focus(), 40);
    }
  }

  function closeOverlay(overlayEl) {
    overlayEl.classList.remove('is-open');
    overlayEl.setAttribute('aria-hidden', 'true');
    const anyOpen =
      els.mobileDrawer.classList.contains('is-open') ||
      els.productModal.classList.contains('is-open') ||
      els.compareModal.classList.contains('is-open') ||
      els.cartDrawer.classList.contains('is-open');
    if (!anyOpen) document.body.classList.remove('no-scroll');
    if (els.openMenuBtn) {
      els.openMenuBtn.setAttribute('aria-expanded', String(els.mobileDrawer.classList.contains('is-open')));
    }
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
      state.lastFocusedEl = null;
    }
  }

  function jumpToCategory(categoryId) {
    state.category = categoryId;
    renderCategoryTabs();
    renderProducts();
    const target = document.getElementById('catalogo');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function buildInquiryMessage() {
    const name = els.inqName.value.trim();
    const category = els.inqCategory.value;
    const delivery = els.inqDelivery.value;
    const msg = els.inqMessage.value.trim();
    return (
      'Hola Gamatech Maracaibo, soy ' + name + '.\n' +
      'Línea: ' + category + '\n' +
      'Entrega: ' + delivery + '\n' +
      'Consulta: ' + msg
    );
  }

  function validateInquiryForm() {
    let valid = true;
    els.inqNameError.textContent = '';
    els.inqMessageError.textContent = '';

    if (els.inqName.value.trim().length < 2) {
      els.inqNameError.textContent = 'Escribe tu nombre para atenderte mejor.';
      valid = false;
    }
    if (els.inqMessage.value.trim().length < 6) {
      els.inqMessageError.textContent = 'Cuéntanos brevemente qué equipo o accesorio buscas.';
      valid = false;
    }
    return valid;
  }

  function bindEvents() {
    els.headerSearchBtn.addEventListener('click', () => {
      const target = document.getElementById('catalogo');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => els.catalogSearch.focus(), 320);
    });

    els.openMenuBtn.addEventListener('click', () => {
      openOverlay(els.mobileDrawer, els.closeMenuBtn);
      els.openMenuBtn.setAttribute('aria-expanded', 'true');
    });

    els.closeMenuBtn.addEventListener('click', () => closeOverlay(els.mobileDrawer));
    els.mobileDrawer.querySelectorAll('[data-close-menu]').forEach((node) => {
      node.addEventListener('click', () => closeOverlay(els.mobileDrawer));
    });

    els.openCartBtn.addEventListener('click', () => openOverlay(els.cartDrawer, els.closeCartBtn));
    els.closeCartBtn.addEventListener('click', () => closeOverlay(els.cartDrawer));
    els.cartDrawer.querySelector('[data-close-cart]').addEventListener('click', () => closeOverlay(els.cartDrawer));

    els.closeProductModalBtn.addEventListener('click', () => closeOverlay(els.productModal));
    els.productModal.addEventListener('click', (event) => {
      if (event.target === els.productModal) closeOverlay(els.productModal);
    });

    els.closeCompareModalBtn.addEventListener('click', () => closeOverlay(els.compareModal));
    els.compareModal.addEventListener('click', (event) => {
      if (event.target === els.compareModal) closeOverlay(els.compareModal);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (els.productModal.classList.contains('is-open')) closeOverlay(els.productModal);
      else if (els.compareModal.classList.contains('is-open')) closeOverlay(els.compareModal);
      else if (els.cartDrawer.classList.contains('is-open')) closeOverlay(els.cartDrawer);
      else if (els.mobileDrawer.classList.contains('is-open')) closeOverlay(els.mobileDrawer);
    });

    els.heroSlideTabs.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-slide]');
      if (!btn) return;
      renderHeroSlide(Number(btn.dataset.slide));
    });

    els.heroSlideActionBtn.addEventListener('click', () => {
      const slide = heroSlides[state.heroIndex];
      if (slide.targetProductId) {
        openProductModal(slide.targetProductId);
      } else {
        jumpToCategory(slide.targetCategory);
      }
    });

    document.body.addEventListener('click', (event) => {
      const catTrigger = event.target.closest('[data-select-category]');
      if (catTrigger) {
        jumpToCategory(catTrigger.dataset.selectCategory);
        return;
      }

      const filterTab = event.target.closest('[data-filter-category]');
      if (filterTab) {
        state.category = filterTab.dataset.filterCategory;
        renderCategoryTabs();
        renderProducts();
        return;
      }

      const prodBtn = event.target.closest('[data-open-product]');
      if (prodBtn) {
        openProductModal(prodBtn.dataset.openProduct);
        return;
      }

      const addBtn = event.target.closest('[data-add-cart]');
      if (addBtn) {
        addToCart(addBtn.dataset.addCart);
        return;
      }

      const cmpBtn = event.target.closest('[data-toggle-compare]');
      if (cmpBtn) {
        toggleCompare(cmpBtn.dataset.toggleCompare);
        return;
      }

      const removeCmp = event.target.closest('[data-remove-compare]');
      if (removeCmp) {
        toggleCompare(removeCmp.dataset.removeCompare);
        return;
      }

      const decBtn = event.target.closest('[data-qty-dec]');
      if (decBtn) {
        updateCartQty(decBtn.dataset.qtyDec, -1);
        return;
      }

      const incBtn = event.target.closest('[data-qty-inc]');
      if (incBtn) {
        updateCartQty(incBtn.dataset.qtyInc, 1);
        return;
      }

      const removeCartBtn = event.target.closest('[data-remove-cart]');
      if (removeCartBtn) {
        removeFromCart(removeCartBtn.dataset.removeCart);
        return;
      }

      const useBtn = event.target.closest('[data-rec-use]');
      if (useBtn) {
        state.recUse = useBtn.dataset.recUse;
        renderRecommenderControls();
        renderRecommendations();
        return;
      }

      const budgetBtn = event.target.closest('[data-rec-budget]');
      if (budgetBtn) {
        state.recBudget = budgetBtn.dataset.recBudget;
        renderRecommenderControls();
        renderRecommendations();
        return;
      }

      const formatBtn = event.target.closest('[data-rec-format]');
      if (formatBtn) {
        state.recFormat = formatBtn.dataset.recFormat;
        renderRecommenderControls();
        renderRecommendations();
      }
    });

    els.catalogSearch.addEventListener('input', () => {
      state.search = els.catalogSearch.value;
      renderProducts();
    });

    els.conditionFilter.addEventListener('change', () => {
      state.condition = els.conditionFilter.value;
      renderProducts();
    });

    els.sortSelect.addEventListener('change', () => {
      state.sort = els.sortSelect.value;
      renderProducts();
    });

    els.clearCompareBtn.addEventListener('click', () => {
      state.compareIds = [];
      renderProducts();
      renderCompareBar();
    });

    els.openCompareBtn.addEventListener('click', openCompareModal);

    els.sendCartWaBtn.addEventListener('click', () => {
      if (!state.cart.length) return;
      window.open(buildWhatsAppUrl(getCartSummaryText()), '_blank', 'noopener,noreferrer');
    });

    els.copyCartBtn.addEventListener('click', () => {
      if (!state.cart.length) return;
      copyText(getCartSummaryText(), 'Cotización copiada al portapapeles.');
    });

    els.copyAddressBtn.addEventListener('click', () => {
      copyText(store.addressFull, 'Dirección copiada al portapapeles.');
    });

    els.inquiryForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!validateInquiryForm()) return;
      window.open(buildWhatsAppUrl(buildInquiryMessage()), '_blank', 'noopener,noreferrer');
      showToast('Abriendo tu consulta en WhatsApp.');
    });

    els.copyInquiryBtn.addEventListener('click', () => {
      if (!validateInquiryForm()) return;
      copyText(buildInquiryMessage(), 'Mensaje copiado al portapapeles.');
    });
  }

  function init() {
    els.seasonalBannerText.textContent = store.seasonalNotice;
    updateStoreOpenStatus();
    setInterval(updateStoreOpenStatus, 60000);
    renderHeroSlide(0);
    renderCategories();
    renderCategoryTabs();
    renderProducts();
    renderCompareBar();
    renderCart();
    renderRecommenderControls();
    renderRecommendations();
    renderPayments();
    bindEvents();
  }

  init();
})();
