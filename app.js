// ── STATE ──────────────────────────────────────────────────────────────
const state = {
  all: [],         // all products on current page
  filtered: [],    // after search + category + sort
  currentPage: 1,
  totalPages: 10,
  totalItems: 100,
  limit: 10,
  search: '',
  category: 'all',
  sort: 'default',
  viewMode: 'grid',
  categories: new Set(),
  cart: JSON.parse(localStorage.getItem('shopfast_cart') || '[]'),
  wishlist: new Set(JSON.parse(localStorage.getItem('shopfast_wish') || '[]')),
  modalProduct: null,
};

// ── API ─────────────────────────────────────────────────────────────────
const API = 'https://api.freeapi.app/api/v1/public/randomproducts';

async function fetchProducts(page = 1) {
  showSkeleton();
  hide('errorState'); hide('emptyState'); hide('pagination');

  try {
    const res = await fetch(`${API}?page=${page}&limit=${state.limit}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;

    state.all = d.data;
    state.currentPage = d.page;
    state.totalPages  = d.totalPages;
    state.totalItems  = d.totalItems;

    // Collect categories
    d.data.forEach(p => state.categories.add(p.category));
    renderCategoryPills();
    populateCategorySelect();

    applyFilters();
  } catch (err) {
    hideSkeleton();
    show('errorState');
    document.getElementById('errorMsg').textContent = err.message;
  }
}

// ── FILTERS ─────────────────────────────────────────────────────────────
function applyFilters() {
  let list = [...state.all];

  if (state.category !== 'all')
    list = list.filter(p => p.category === state.category);

  if (state.search.trim())
    list = list.filter(p =>
      p.title.toLowerCase().includes(state.search) ||
      p.brand.toLowerCase().includes(state.search) ||
      p.category.toLowerCase().includes(state.search)
    );

  switch (state.sort) {
    case 'price-asc':      list.sort((a,b) => a.price - b.price); break;
    case 'price-desc':     list.sort((a,b) => b.price - a.price); break;
    case 'rating-desc':    list.sort((a,b) => b.rating - a.rating); break;
    case 'discount-desc':  list.sort((a,b) => b.discountPercentage - a.discountPercentage); break;
    case 'name-asc':       list.sort((a,b) => a.title.localeCompare(b.title)); break;
  }

  state.filtered = list;
  renderProducts();
  updateResultsLabel();
}

// ── RENDER PRODUCTS ──────────────────────────────────────────────────────
function renderProducts() {
  const grid = document.getElementById('productsGrid');
  hideSkeleton();

  if (!state.filtered.length) {
    hide('productsGrid'); hide('pagination'); show('emptyState'); return;
  }
  hide('emptyState'); show('productsGrid');
  grid.className = state.viewMode === 'list' ? 'products-grid list-view' : 'products-grid';

  grid.innerHTML = state.filtered.map((p, i) => buildCard(p, i)).join('');

  // Card click → modal
  grid.querySelectorAll('.prod-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.card-add-btn') || e.target.closest('.card-wishlist-btn')) return;
      openModal(+card.dataset.id);
    });
    card.style.animationDelay = `${+card.dataset.idx * 30}ms`;
  });

  // Add to cart buttons
  grid.querySelectorAll('.card-add-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      addToCart(+btn.dataset.id);
    });
  });

  // Wishlist buttons
  grid.querySelectorAll('.card-wishlist-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      toggleWishlist(+btn.dataset.id, btn);
    });
  });

  // Pagination
  if (!state.search && state.category === 'all') {
    renderPagination(); show('pagination');
  } else {
    hide('pagination');
  }
}

function buildCard(p, idx) {
  const discounted = (p.price * (1 - p.discountPercentage / 100)).toFixed(2);
  const isWished   = state.wishlist.has(p.id);
  const lowStock   = p.stock < 20;

  return `
  <article class="prod-card" data-id="${p.id}" data-idx="${idx}" id="prod-${p.id}">
    <div class="card-img-wrap">
      <img class="card-img" src="${esc(p.thumbnail)}" alt="${esc(p.title)}" loading="lazy"
        onerror="this.src='https://placehold.co/300x300/f0f0f8/a0a0c0?text=No+Image'" />
      <span class="card-discount-badge">-${Math.round(p.discountPercentage)}%</span>
      <button class="card-wishlist-btn ${isWished ? 'wished' : ''}" data-id="${p.id}"
        aria-label="Wishlist">${isWished ? '❤️' : '♡'}</button>
    </div>
    <div class="card-body">
      <span class="card-cat">${esc(p.category)}</span>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-desc">${esc(p.description)}</p>
      <div class="card-rating">
        <span class="stars">${stars(p.rating)}</span>
        <span class="rating-num">${p.rating.toFixed(1)}</span>
      </div>
      <div class="card-price-row">
        <span class="card-price">$${discounted}</span>
        <span class="card-original">$${p.price}</span>
        ${lowStock ? `<span class="card-stock-low">Only ${p.stock} left!</span>` : ''}
      </div>
      <button class="card-add-btn" data-id="${p.id}">Add to Cart</button>
    </div>
  </article>`;
}

// ── STAR RATING ──────────────────────────────────────────────────────────
function stars(rating) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// ── CATEGORY UI ──────────────────────────────────────────────────────────
function renderCategoryPills() {
  const strip = document.getElementById('catPills');
  const sorted = [...state.categories].sort();

  strip.querySelectorAll('.cat-pill:not(#pillAll)').forEach(el => el.remove());

  sorted.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'cat-pill';
    btn.dataset.cat = cat;
    btn.textContent = cat;
    btn.addEventListener('click', () => selectCategory(cat));
    strip.appendChild(btn);
  });
}

function populateCategorySelect() {
  const sel = document.getElementById('categorySelect');
  const sorted = [...state.categories].sort();
  // Clear old dynamic options
  while (sel.options.length > 1) sel.remove(1);
  sorted.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat; opt.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
    sel.appendChild(opt);
  });
}

function selectCategory(cat) {
  state.category = cat;
  document.querySelectorAll('.cat-pill').forEach(p => p.classList.toggle('active', p.dataset.cat === cat));
  document.getElementById('categorySelect').value = cat;
  applyFilters();
}

// ── MODAL ────────────────────────────────────────────────────────────────
function openModal(id) {
  const p = state.all.find(x => x.id === id) || state.filtered.find(x => x.id === id);
  if (!p) return;
  state.modalProduct = p;

  const discounted = (p.price * (1 - p.discountPercentage / 100)).toFixed(2);
  const isWished   = state.wishlist.has(p.id);

  document.getElementById('modalCat').textContent    = p.category.toUpperCase();
  document.getElementById('modalTitle').textContent  = p.title;
  document.getElementById('modalStars').textContent  = stars(p.rating);
  document.getElementById('modalRating').textContent = `${p.rating.toFixed(1)} / 5`;
  document.getElementById('modalDesc').textContent   = p.description;
  document.getElementById('modalPrice').textContent  = `$${discounted}`;
  document.getElementById('modalOriginal').textContent = `$${p.price}`;
  document.getElementById('modalDiscount').textContent = `-${Math.round(p.discountPercentage)}%`;
  document.getElementById('modalBrand').textContent  = p.brand;
  document.getElementById('modalStock').textContent  =
    p.stock < 20 ? `⚠️ Only ${p.stock} left` : `✅ In Stock (${p.stock})`;

  // Gallery
  const mainImg = document.getElementById('modalMainImg');
  mainImg.src = p.images[0] || p.thumbnail;
  mainImg.alt = p.title;

  const thumbs = document.getElementById('modalThumbs');
  thumbs.innerHTML = p.images.map((src, i) =>
    `<img class="modal-thumb ${i === 0 ? 'active' : ''}" src="${esc(src)}" alt="${esc(p.title)} image ${i+1}" loading="lazy" data-src="${esc(src)}"
      onerror="this.style.display='none'" />`
  ).join('');
  thumbs.querySelectorAll('.modal-thumb').forEach(th => {
    th.addEventListener('click', () => {
      mainImg.src = th.dataset.src;
      thumbs.querySelectorAll('.modal-thumb').forEach(t => t.classList.remove('active'));
      th.classList.add('active');
    });
  });

  // Wishlist button state
  const wb = document.getElementById('modalWishlist');
  wb.className = 'btn-wishlist' + (isWished ? ' wished' : '');
  wb.textContent = isWished ? '❤️' : '♡';

  document.getElementById('modalOverlay').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
  document.body.style.overflow = '';
}

// ── CART ────────────────────────────────────────────────────────────────
function addToCart(id) {
  const p = state.all.find(x => x.id === id) || state.filtered.find(x => x.id === id);
  if (!p) return;

  const existing = state.cart.find(c => c.id === id);
  if (existing) {
    existing.qty++;
  } else {
    state.cart.push({ id: p.id, title: p.title, price: +(p.price * (1 - p.discountPercentage / 100)).toFixed(2), thumbnail: p.thumbnail, qty: 1 });
  }
  saveCart();
  updateCartBadge();
  showToast(`🛒 "${p.title.slice(0,28)}…" added!`);
}

function removeFromCart(id) {
  state.cart = state.cart.filter(c => c.id !== id);
  saveCart(); updateCartBadge(); renderCartDrawer();
}

function changeQty(id, delta) {
  const item = state.cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  else { saveCart(); updateCartBadge(); renderCartDrawer(); }
}

function saveCart() { localStorage.setItem('shopfast_cart', JSON.stringify(state.cart)); }

function updateCartBadge() {
  const total = state.cart.reduce((s, c) => s + c.qty, 0);
  document.getElementById('cartBadge').textContent = total;
}

function renderCartDrawer() {
  const itemsEl  = document.getElementById('cartItems');
  const footer   = document.getElementById('cartFooter');
  const emptyEl  = document.getElementById('cartEmpty');

  if (!state.cart.length) {
    itemsEl.innerHTML = '';
    footer.style.display = 'none';
    emptyEl.style.display = 'flex';
    return;
  }
  emptyEl.style.display = 'none';
  footer.style.display = '';

  itemsEl.innerHTML = state.cart.map(c => `
    <div class="cart-item" id="ci-${c.id}">
      <img class="ci-img" src="${esc(c.thumbnail)}" alt="${esc(c.title)}" />
      <div class="ci-info">
        <div class="ci-title">${esc(c.title)}</div>
        <div class="ci-price">$${c.price}</div>
      </div>
      <div class="ci-qty">
        <button class="qty-btn" data-id="${c.id}" data-delta="-1">−</button>
        <span class="qty-val">${c.qty}</span>
        <button class="qty-btn" data-id="${c.id}" data-delta="1">+</button>
      </div>
      <button class="ci-remove" data-id="${c.id}" aria-label="Remove">🗑</button>
    </div>`).join('');

  itemsEl.querySelectorAll('.qty-btn').forEach(b =>
    b.addEventListener('click', () => changeQty(+b.dataset.id, +b.dataset.delta))
  );
  itemsEl.querySelectorAll('.ci-remove').forEach(b =>
    b.addEventListener('click', () => removeFromCart(+b.dataset.id))
  );

  const total = state.cart.reduce((s, c) => s + c.price * c.qty, 0);
  document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
}

function openCart() {
  renderCartDrawer();
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartOverlay').style.display = '';
  document.getElementById('cartOverlay').style.display = 'block';
}

function closeCart() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartOverlay').style.display = 'none';
}

// ── WISHLIST ─────────────────────────────────────────────────────────────
function toggleWishlist(id, btn) {
  if (state.wishlist.has(id)) {
    state.wishlist.delete(id);
    if (btn) { btn.className = 'card-wishlist-btn'; btn.textContent = '♡'; }
    showToast('Removed from wishlist.');
  } else {
    state.wishlist.add(id);
    if (btn) { btn.className = 'card-wishlist-btn wished'; btn.textContent = '❤️'; }
    showToast('❤️ Added to wishlist!');
  }
  localStorage.setItem('shopfast_wish', JSON.stringify([...state.wishlist]));
}

// ── PAGINATION ───────────────────────────────────────────────────────────
function renderPagination() {
  const cur = state.currentPage, tot = state.totalPages;
  document.getElementById('prevBtn').disabled = cur <= 1;
  document.getElementById('nextBtn').disabled = cur >= tot;

  let pages = [];
  if (tot <= 7) pages = Array.from({ length: tot }, (_, i) => i + 1);
  else {
    pages = [1];
    if (cur > 3) pages.push('…');
    for (let i = Math.max(2, cur - 1); i <= Math.min(tot - 1, cur + 1); i++) pages.push(i);
    if (cur < tot - 2) pages.push('…');
    pages.push(tot);
  }

  document.getElementById('pgNums').innerHTML = pages.map(p =>
    p === '…' ? `<span style="color:var(--dim);padding:0 4px">…</span>` :
    `<button class="pg-num ${p === cur ? 'active' : ''}" data-page="${p}" id="pgn-${p}">${p}</button>`
  ).join('');

  document.querySelectorAll('.pg-num').forEach(b =>
    b.addEventListener('click', () => goToPage(+b.dataset.page))
  );
}

function goToPage(page) {
  if (page === state.currentPage || page < 1 || page > state.totalPages) return;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  fetchProducts(page);
}

// ── UTILS ────────────────────────────────────────────────────────────────
function esc(s) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(s || '')));
  return d.innerHTML;
}
function show(id) { const el = document.getElementById(id); if (el) el.style.display = ''; }
function hide(id) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
function showSkeleton() { show('skGrid'); hide('productsGrid'); }
function hideSkeleton() { hide('skGrid'); }
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
function updateResultsLabel() {
  const n = state.filtered.length;
  const catLabel = state.category !== 'all' ? ` · ${state.category}` : '';
  const sq = state.search ? ` · "${state.search}"` : '';
  const pg = (!state.search && state.category === 'all')
    ? ` · Page ${state.currentPage}/${state.totalPages}` : '';
  document.getElementById('resultsLabel').textContent =
    `${n} product${n !== 1 ? 's' : ''}${catLabel}${sq}${pg}`;
}

// ── EVENTS ───────────────────────────────────────────────────────────────
function initEvents() {
  // Search
  const inp = document.getElementById('searchInput');
  const clr = document.getElementById('clearSearch');
  inp.addEventListener('input', e => {
    state.search = e.target.value.toLowerCase().trim();
    clr.style.display = state.search ? '' : 'none';
    applyFilters();
  });
  clr.addEventListener('click', () => {
    inp.value = ''; state.search = '';
    clr.style.display = 'none'; inp.focus(); applyFilters();
  });

  // Category select
  document.getElementById('categorySelect').addEventListener('change', e => selectCategory(e.target.value));

  // Sort
  document.getElementById('sortSelect').addEventListener('change', e => {
    state.sort = e.target.value; applyFilters();
  });

  // View toggle
  document.getElementById('btnGrid').addEventListener('click', () => {
    state.viewMode = 'grid';
    document.getElementById('btnGrid').classList.add('active');
    document.getElementById('btnList').classList.remove('active');
    renderProducts();
  });
  document.getElementById('btnList').addEventListener('click', () => {
    state.viewMode = 'list';
    document.getElementById('btnList').classList.add('active');
    document.getElementById('btnGrid').classList.remove('active');
    renderProducts();
  });

  // Pagination
  document.getElementById('prevBtn').addEventListener('click', () => goToPage(state.currentPage - 1));
  document.getElementById('nextBtn').addEventListener('click', () => goToPage(state.currentPage + 1));

  // Modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target.id === 'modalOverlay') closeModal();
  });
  document.getElementById('modalAddCart').addEventListener('click', () => {
    if (state.modalProduct) { addToCart(state.modalProduct.id); updateCartBadge(); }
  });
  document.getElementById('modalWishlist').addEventListener('click', () => {
    if (!state.modalProduct) return;
    const wb = document.getElementById('modalWishlist');
    toggleWishlist(state.modalProduct.id, null);
    const isNowWished = state.wishlist.has(state.modalProduct.id);
    wb.className = 'btn-wishlist' + (isNowWished ? ' wished' : '');
    wb.textContent = isNowWished ? '❤️' : '♡';
  });

  // Cart
  document.getElementById('cartBtn').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    showToast('🎉 Order placed! (Demo mode)');
    state.cart = []; saveCart(); updateCartBadge(); renderCartDrawer(); closeCart();
  });

  // Reset / Retry
  document.getElementById('resetBtn').addEventListener('click', () => {
    inp.value = ''; state.search = ''; state.category = 'all'; state.sort = 'default';
    clr.style.display = 'none';
    document.getElementById('categorySelect').value = 'all';
    document.getElementById('sortSelect').value = 'default';
    document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
    document.getElementById('pillAll').classList.add('active');
    applyFilters();
  });
  document.getElementById('retryBtn').addEventListener('click', () => fetchProducts(state.currentPage));

  // Keyboard
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeCart(); } });
}

// ── INIT ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Wire up the "All" category pill
  const allPill = document.getElementById('pillAll');
  allPill.addEventListener('click', () => selectCategory('all'));

  initEvents();
  updateCartBadge();
  fetchProducts(1);
});
