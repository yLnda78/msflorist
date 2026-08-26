// MS Florist — shared behaviour
// Cart + Wishlist + Search are stored in localStorage so they persist
// across pages and repeat visits. Checkout/quote forms hand off to
// WhatsApp, which is how this business actually takes orders.

const WA_NUMBER = '6283813991599';

const PRODUCTS = [
  { id:'bq-signature',   name:'Signature Rose Bouquet',   price:350000,  cat:'bouquets',         catLabel:'Bouquet',         img:'rose.jpg' },
  { id:'bq-pastel',      name:'Pastel Garden Bouquet',    price:395000,  cat:'bouquets',         catLabel:'Bouquet',         img:'pastel.jpg' },
  { id:'bq-white',       name:'White Elegance Bouquet',   price:450000,  cat:'bouquets',         catLabel:'Bouquet',         img:'whiteelegance.jpg' },
  { id:'bq-sunflower',   name:'Sunflower Bouquet',        price:320000,  cat:'bouquets',         catLabel:'Bouquet',         img:'sunflowers.jpg' },
  { id:'bq-grad',        name:'Graduation Bouquet',       price:275000,  cat:'bouquets',         catLabel:'Bouquet',         img:'graduation.jpg' },
  { id:'fb-congrats',    name:'Congratulations',          price:500000,  cat:'flower-boards',    catLabel:'Flower Board',    img:'Bunga Papan Selamat Dan Sukses.jpg' },
  { id:'fb-wedding',     name:'Happy Wedding',            price:600000,  cat:'flower-boards',    catLabel:'Flower Board',    img:'Elegant Wedding Flower Board_ Papan Bunga Happy Wedding Bal.jpg' },
  { id:'fb-opening',     name:'Grand Opening',            price:550000,  cat:'flower-boards',    catLabel:'Flower Board',    img:'Grand Opening Flower.jpg' },
  { id:'fb-birthday',    name:'Birthday',                 price:500000,  cat:'flower-boards',    catLabel:'Flower Board',    img:'Bunga papan ulang tahun_Tlp_wa_ 081382409030.jpg' },
  { id:'sf-1',           name:'Standing Flower — Classic',price:750000,  cat:'standing-flowers', catLabel:'Standing Flowers',img:'classic.jpg' },
  { id:'sf-2',           name:'Standing Flower — Deluxe', price:1100000, cat:'standing-flowers', catLabel:'Standing Flowers',img:'deluxe.jpg' },
  { id:'sy-wreath',      name:'Krans Bunga',              price:600000,  cat:'sympathy',         catLabel:'Sympathy',        img:'kransbunga.jpg' },
  { id:'sy-standing',    name:'Standing Condolence',      price:850000,  cat:'sympathy',         catLabel:'Sympathy',        img:'yayaya.jpg' },
  { id:'sy-arrangement', name:'Sympathy Arrangement',     price:400000,  cat:'sympathy',         catLabel:'Sympathy',        img:'Bloomique Flower Studio _ Utah County’s Premier Florist & Gifts.jpg' },
];

const TAB_IDS = ['bouquets','flower-boards','standing-flowers','sympathy'];

function formatRp(n){ return 'Rp' + Number(n).toLocaleString('id-ID'); }
function findProduct(id){ return PRODUCTS.find(p => p.id === id); }
function escapeHtml(str){ const d = document.createElement('div'); d.textContent = str == null ? '' : str; return d.innerHTML; }

/* ---------------- Cart ---------------- */
function getCart(){ try { return JSON.parse(localStorage.getItem('msf-cart')) || []; } catch(e){ return []; } }
function saveCart(cart){ localStorage.setItem('msf-cart', JSON.stringify(cart)); renderCart(); updateBadges(); }
function addToCart(id, qty = 1){
  const cart = getCart();
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty += qty; else cart.push({ id, qty });
  saveCart(cart);
}
function removeFromCart(id){ saveCart(getCart().filter(i => i.id !== id)); }
function changeQty(id, delta){
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) return removeFromCart(id);
  saveCart(cart);
}
function cartCount(){ return getCart().reduce((sum, i) => sum + i.qty, 0); }
function cartTotal(){ return getCart().reduce((sum, i) => { const p = findProduct(i.id); return sum + (p ? p.price * i.qty : 0); }, 0); }

/* ---------------- Wishlist ---------------- */
function getWishlist(){ try { return JSON.parse(localStorage.getItem('msf-wishlist')) || []; } catch(e){ return []; } }
function saveWishlist(list){ localStorage.setItem('msf-wishlist', JSON.stringify(list)); renderWishlist(); updateBadges(); syncWishlistButtons(); }
function isWishlisted(id){ return getWishlist().includes(id); }
function toggleWishlist(id){
  const list = getWishlist();
  const idx = list.indexOf(id);
  if (idx > -1) list.splice(idx, 1); else list.push(id);
  saveWishlist(list);
  return idx === -1;
}

/* ---------------- Toasts ---------------- */
function toast(message){
  const stack = document.querySelector('.msf-toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'msf-toast';
  el.textContent = message;
  stack.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  }, 2400);
}

/* ---------------- Badges ---------------- */
function updateBadges(){
  const cc = cartCount(), wc = getWishlist().length;
  document.querySelectorAll('[data-cart-badge]').forEach(b => { b.textContent = cc; b.classList.toggle('show', cc > 0); });
  document.querySelectorAll('[data-wishlist-badge]').forEach(b => { b.textContent = wc; b.classList.toggle('show', wc > 0); });
}

/* ---------------- Drawer / overlay plumbing ---------------- */
function closeAllPanels(){
  document.querySelectorAll('.msf-drawer.open').forEach(d => d.classList.remove('open'));
  document.querySelector('.msf-search')?.classList.remove('open');
  document.querySelector('.msf-overlay')?.classList.remove('open');
  document.body.style.overflow = '';
}
function openDrawer(id){
  closeAllPanels();
  document.getElementById(id)?.classList.add('open');
  document.querySelector('.msf-overlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function openSearch(){
  closeAllPanels();
  const bar = document.querySelector('.msf-search');
  bar?.classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('msf-search-input')?.focus(), 150);
}

/* ---------------- Render: cart drawer ---------------- */
function renderCart(){
  const body = document.getElementById('cart-drawer-body');
  const foot = document.getElementById('cart-drawer-foot');
  if (!body || !foot) return;
  const cart = getCart();
  if (!cart.length) {
    body.innerHTML = `
      <div class="msf-empty">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6.5 8h11l.9 11.1a2 2 0 0 1-2 2.15H7.6a2 2 0 0 1-2-2.15L6.5 8Z"/><path d="M9 8V6.2A3 3 0 0 1 12 3.2a3 3 0 0 1 3 2.8V8"/></svg>
        <p>Your cart is empty.</p>
        <a href="shop.html" class="btn btn-ghost btn-sm">Browse the shop</a>
      </div>`;
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = cart.map(item => {
    const p = findProduct(item.id);
    if (!p) return '';
    return `
      <div class="msf-item">
        <div class="msf-item-photo"><img src="${p.img}" alt="${escapeHtml(p.name)}"></div>
        <div class="msf-item-info">
          <span class="msf-item-cat">${escapeHtml(p.catLabel)}</span>
          <h5>${escapeHtml(p.name)}</h5>
          <div class="msf-item-price">${formatRp(p.price)}</div>
          <div class="msf-item-actions">
            <div class="msf-qty">
              <button type="button" data-qty-minus="${p.id}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty-plus="${p.id}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="msf-remove" data-remove-cart="${p.id}">Remove</button>
          </div>
        </div>
      </div>`;
  }).join('');
  foot.innerHTML = `
    <div class="msf-subtotal-row"><span>Subtotal</span><span>${formatRp(cartTotal())}</span></div>
    <button type="button" class="btn btn-primary" id="checkout-wa-btn">Checkout via WhatsApp</button>
    <p class="hint">Final total &amp; delivery fee are confirmed with our florist on WhatsApp before payment.</p>`;
}

/* ---------------- Render: wishlist drawer ---------------- */
function renderWishlist(){
  const body = document.getElementById('wishlist-drawer-body');
  if (!body) return;
  const list = getWishlist();
  if (!list.length) {
    body.innerHTML = `
      <div class="msf-empty">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 20.3c-.25 0-.5-.09-.7-.26-1.77-1.55-3.36-2.95-4.63-4.28C4.9 14 3.6 12.28 3.6 10.2c0-2.36 1.86-4.2 4.15-4.2 1.4 0 2.7.73 3.5 1.87.16.24.5.24.66 0 .8-1.14 2.1-1.87 3.5-1.87 2.29 0 4.15 1.84 4.15 4.2 0 2.08-1.3 3.8-3.07 5.56-1.27 1.33-2.86 2.73-4.63 4.28-.2.17-.45.26-.7.26z"/></svg>
        <p>Nothing saved yet.</p>
        <a href="shop.html" class="btn btn-ghost btn-sm">Browse the shop</a>
      </div>`;
    return;
  }
  body.innerHTML = list.map(id => {
    const p = findProduct(id);
    if (!p) return '';
    return `
      <div class="msf-item">
        <div class="msf-item-photo"><img src="${p.img}" alt="${escapeHtml(p.name)}"></div>
        <div class="msf-item-info">
          <span class="msf-item-cat">${escapeHtml(p.catLabel)}</span>
          <h5>${escapeHtml(p.name)}</h5>
          <div class="msf-item-price">${formatRp(p.price)}</div>
          <div class="msf-item-actions">
            <button type="button" class="msf-move" data-move-cart="${p.id}">Add to cart</button>
            <button type="button" class="msf-remove" data-remove-wishlist="${p.id}">Remove</button>
          </div>
        </div>
      </div>`;
  }).join('');
}

/* Sync heart icons on product cards to match saved wishlist state */
function syncWishlistButtons(){
  document.querySelectorAll('.wishlist-toggle').forEach(btn => {
    const card = btn.closest('[data-id]');
    if (!card) return;
    const on = isWishlisted(card.dataset.id);
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

/* ---------------- Build injected UI (drawers, search, toasts) ---------------- */
function buildSharedUI(){
  if (document.querySelector('.msf-overlay')) return; // already built

  const overlay = document.createElement('div');
  overlay.className = 'msf-overlay';
  document.body.appendChild(overlay);

  const cartDrawer = document.createElement('div');
  cartDrawer.className = 'msf-drawer';
  cartDrawer.id = 'cart-drawer';
  cartDrawer.innerHTML = `
    <div class="msf-drawer-head">
      <h3>Your Cart</h3>
      <button type="button" class="msf-drawer-close" data-close-panel aria-label="Close cart">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>
      </button>
    </div>
    <div class="msf-drawer-body" id="cart-drawer-body"></div>
    <div class="msf-drawer-foot" id="cart-drawer-foot"></div>`;
  document.body.appendChild(cartDrawer);

  const wishlistDrawer = document.createElement('div');
  wishlistDrawer.className = 'msf-drawer';
  wishlistDrawer.id = 'wishlist-drawer';
  wishlistDrawer.innerHTML = `
    <div class="msf-drawer-head">
      <h3>Wishlist</h3>
      <button type="button" class="msf-drawer-close" data-close-panel aria-label="Close wishlist">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>
      </button>
    </div>
    <div class="msf-drawer-body" id="wishlist-drawer-body"></div>`;
  document.body.appendChild(wishlistDrawer);

  const search = document.createElement('div');
  search.className = 'msf-search';
  search.innerHTML = `
    <div class="msf-search-inner">
      <div class="msf-search-row">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input id="msf-search-input" type="text" placeholder="Search bouquets, boards, standing flowers…" autocomplete="off">
        <button type="button" class="msf-search-close" data-close-panel aria-label="Close search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>
        </button>
      </div>
      <div class="msf-search-results" id="msf-search-results"></div>
    </div>`;
  document.body.appendChild(search);

  const toastStack = document.createElement('div');
  toastStack.className = 'msf-toast-stack';
  document.body.appendChild(toastStack);

  overlay.addEventListener('click', closeAllPanels);
  document.querySelectorAll('[data-close-panel]').forEach(btn => btn.addEventListener('click', closeAllPanels));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllPanels(); });

  // Add badges into the existing nav icon buttons on every page
  document.querySelectorAll('.icon-btn[aria-label="Wishlist"]').forEach(btn => {
    const badge = document.createElement('span'); badge.className = 'icon-badge'; badge.setAttribute('data-wishlist-badge','');
    btn.appendChild(badge);
    btn.addEventListener('click', () => openDrawer('wishlist-drawer'));
  });
  document.querySelectorAll('.icon-btn[aria-label="Cart"]').forEach(btn => {
    const badge = document.createElement('span'); badge.className = 'icon-badge'; badge.setAttribute('data-cart-badge','');
    btn.appendChild(badge);
    btn.addEventListener('click', () => openDrawer('cart-drawer'));
  });
  document.querySelectorAll('.icon-btn[aria-label="Search"]').forEach(btn => {
    btn.addEventListener('click', openSearch);
  });

  // Drawer body click delegation (qty +/-, remove, move-to-cart)
  cartDrawer.addEventListener('click', e => {
    const t = e.target;
    if (t.dataset.qtyPlus) changeQty(t.dataset.qtyPlus, 1);
    else if (t.dataset.qtyMinus) changeQty(t.dataset.qtyMinus, -1);
    else if (t.dataset.removeCart) removeFromCart(t.dataset.removeCart);
    else if (t.id === 'checkout-wa-btn') checkoutViaWhatsApp();
  });
  wishlistDrawer.addEventListener('click', e => {
    const t = e.target;
    if (t.dataset.removeWishlist) { toggleWishlist(t.dataset.removeWishlist); }
    else if (t.dataset.moveCart) { addToCart(t.dataset.moveCart, 1); toast('Added to cart'); }
  });

  // Live search
  const input = document.getElementById('msf-search-input');
  const results = document.getElementById('msf-search-results');
  input.addEventListener('input', () => renderSearchResults(input.value.trim().toLowerCase(), results));
  renderSearchResults('', results);

  renderCart();
  renderWishlist();
  updateBadges();
  syncWishlistButtons();
}

function renderSearchResults(query, container){
  let matches;
  if (!query) {
    container.innerHTML = `<p class="msf-search-hint">Popular: try "rose", "sympathy", "standing flower" or "board".</p>`;
    return;
  }
  matches = PRODUCTS.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.catLabel.toLowerCase().includes(query)
  );
  if (!matches.length) {
    container.innerHTML = `<div class="msf-search-none">No flowers matching "${escapeHtml(query)}" — try another word, or ask us on WhatsApp.</div>`;
    return;
  }
  container.innerHTML = matches.map(p => `
    <a class="msf-result" href="shop.html?tab=${p.cat}&highlight=${p.id}" data-search-result="${p.id}" data-search-cat="${p.cat}">
      <div class="msf-result-photo"><img src="${p.img}" alt="${escapeHtml(p.name)}"></div>
      <div class="msf-result-info"><h5>${escapeHtml(p.name)}</h5><span>${escapeHtml(p.catLabel)} · ${formatRp(p.price)}</span></div>
    </a>`).join('');
  container.querySelectorAll('[data-search-result]').forEach(a => {
    a.addEventListener('click', e => {
      const onShop = document.querySelector('.tab-panel');
      if (onShop) {
        e.preventDefault();
        goToProduct(a.dataset.searchCat, a.dataset.searchResult);
        closeAllPanels();
      }
      // otherwise let the link navigate normally to shop.html?tab=...&highlight=...
    });
  });
}

function activateTab(tab){
  if (!TAB_IDS.includes(tab)) return;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === tab));
}
function goToProduct(cat, id){
  activateTab(cat);
  setTimeout(() => {
    const card = document.querySelector(`[data-id="${id}"]`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('highlight');
      setTimeout(() => card.classList.remove('highlight'), 1800);
    }
  }, 80);
}
function initShopDeepLink(){
  if (!document.querySelector('.tab-panel')) return;
  const params = new URLSearchParams(location.search);
  const hash = location.hash.replace('#', '');
  let tab = params.get('tab');
  if (!tab && TAB_IDS.includes(hash)) tab = hash;
  const highlight = params.get('highlight');
  if (tab) activateTab(tab);
  setTimeout(() => {
    if (highlight) {
      const card = document.querySelector(`[data-id="${highlight}"]`);
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.add('highlight'); setTimeout(() => card.classList.remove('highlight'), 1800); }
    } else if (tab) {
      document.querySelector('.tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 60);
}

/* ---------------- WhatsApp checkout / form handoff ---------------- */
function checkoutViaWhatsApp(){
  const cart = getCart();
  if (!cart.length) return;
  const lines = ['Halo MS Florist, saya ingin memesan:', ''];
  cart.forEach((item, i) => {
    const p = findProduct(item.id);
    if (!p) return;
    lines.push(`${i + 1}. ${p.name} x${item.qty} - ${formatRp(p.price * item.qty)}`);
  });
  lines.push('', `Total: ${formatRp(cartTotal())}`, '', 'Mohon info ketersediaan dan cara pembayarannya. Terima kasih!');
  window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
}

const RADIO_GROUP_LABELS = { color: 'Preferred Colour', 'delivery-time': 'Preferred Delivery Time', payment: 'Payment Method' };

function formToWhatsAppMessage(form, title){
  const lines = [`Halo MS Florist, saya ingin mengirim *${title}*:`, ''];
  form.querySelectorAll(':scope > .form-grid > .field, :scope .form-grid > .field').forEach(field => {
    if (field.dataset.multi) return; // multi-select checkbox group, handled separately below
    const label = field.querySelector('label');
    const input = field.querySelector('input,select,textarea');
    if (!label || !input) return;
    if (input.type === 'radio') return; // handled separately below
    let val;
    if (input.type === 'checkbox') val = input.checked ? 'Yes' : 'No';
    else if (input.type === 'file') val = input.files && input.files.length ? input.files[0].name : '-';
    else val = input.value.trim() || '-';
    lines.push(`${label.textContent.trim()}: ${val}`);
  });
  const seenGroups = new Set();
  form.querySelectorAll('input[type=radio]:checked').forEach(r => {
    if (seenGroups.has(r.name)) return;
    seenGroups.add(r.name);
    const labelEl = r.closest('label');
    const val = labelEl ? labelEl.textContent.trim() : r.value;
    lines.push(`${RADIO_GROUP_LABELS[r.name] || r.name}: ${val}`);
  });
  // Multi-select checkbox groups (e.g. flower preference)
  form.querySelectorAll('[data-multi]').forEach(field => {
    const label = field.querySelector('label');
    const checked = Array.from(field.querySelectorAll('input[type=checkbox][name]')).filter(c => c.checked).map(c => c.value);
    const labelText = label ? label.textContent.trim() : field.dataset.multi;
    lines.push(`${labelText}: ${checked.length ? checked.join(', ') : '-'}`);
  });
  lines.push('', 'Mohon info lebih lanjut. Terima kasih!');
  return lines.join('\n');
}

/* ---------------- Multi-select checkbox groups ("Select All") ---------------- */
function initMultiSelectGroups(){
  document.querySelectorAll('[data-multi]').forEach(field => {
    const selectAll = field.querySelector('[data-select-all]');
    const options = field.querySelectorAll('input[type=checkbox][name]');
    if (!selectAll || !options.length) return;
    selectAll.addEventListener('change', () => {
      options.forEach(o => { o.checked = selectAll.checked; });
    });
    options.forEach(o => o.addEventListener('change', () => {
      selectAll.checked = Array.from(options).every(o2 => o2.checked);
    }));
  });
}

/* ---------------- Testimonials (Contact page) ---------------- */
function initTestimonials(){
  const wall = document.querySelector('[data-testi-wall]');
  if (!wall) return;
  const seed = [
    { name: 'Rina A.', rating: 5, text: 'Beautiful flowers and fast, careful delivery — arrived exactly on time.' },
    { name: 'Yusuf P.', rating: 5, text: "The standing flowers for our opening were arranged beautifully and looked even better in person." },
    { name: 'Dewi S.', rating: 5, text: 'Ordered a sympathy wreath on short notice and they handled it with real care.' },
  ];
  let stored = [];
  try { stored = JSON.parse(localStorage.getItem('msf-testimonials')) || []; } catch(e) { stored = []; }

  function render(){
    const all = [...stored, ...seed];
    wall.innerHTML = all.map(t => `
      <div class="review-card">
        <div class="stars">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</div>
        <p style="color:var(--ink-soft);">${escapeHtml(t.text)}</p>
        <div class="review-name">${escapeHtml(t.name)}</div>
      </div>`).join('');
  }
  render();

  const form = document.querySelector('[data-testi-form]');
  if (!form) return;
  let rating = 5;
  const starBtns = form.querySelectorAll('.star-picker button');
  starBtns.forEach(b => {
    b.addEventListener('click', e => {
      e.preventDefault();
      rating = Number(b.dataset.star);
      starBtns.forEach(sb => sb.classList.toggle('on', Number(sb.dataset.star) <= rating));
    });
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.querySelector('[name="t-name"]').value.trim() || 'Anonymous';
    const text = form.querySelector('[name="t-text"]').value.trim();
    if (!text) return;
    stored.unshift({ name, rating, text });
    localStorage.setItem('msf-testimonials', JSON.stringify(stored));
    render();
    form.reset();
    rating = 5;
    starBtns.forEach(sb => sb.classList.toggle('on', Number(sb.dataset.star) <= 5));
    toast('Thanks for your review!');
  });
}

/* ---------------- Weddings & Events: style picker + packages ---------------- */
function initStylePicker(){
  document.querySelectorAll('.style-pick').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.style-pick').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      const input = document.getElementById('floral-style');
      if (input) input.value = btn.dataset.style;
      toast(`"${btn.dataset.style}" selected`);
    });
  });
  document.querySelectorAll('[data-choose-package]').forEach(btn => {
    btn.addEventListener('click', () => {
      const budgetInput = document.getElementById('event-budget');
      if (budgetInput) budgetInput.value = btn.dataset.budget;
      document.getElementById('plan-event')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast(`${btn.dataset.package} package selected`);
    });
  });
}

/* ---------------- Scroll reveal ---------------- */
function initScrollReveal(){
  const targets = document.querySelectorAll(
    '.section > .wrap, .hero-inner, .page-hero .wrap, .grid, .steps, .care-list, .flower-grid, .pkg-grid, .style-picker, .portfolio-grid, .testi-layout'
  );
  if (!('IntersectionObserver' in window) || !targets.length) {
    targets.forEach(t => t.classList.add('in-view'));
    return;
  }
  const isGrid = el => el.matches('.grid, .steps, .care-list, .flower-grid, .pkg-grid, .style-picker, .portfolio-grid');
  targets.forEach(t => t.classList.add(isGrid(t) ? 'reveal-stagger' : 'reveal'));
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  targets.forEach(t => io.observe(t));
}

/* ================================================================ */

document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();

  // Mobile nav toggle
  const toggle = document.querySelector('.menu-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }

  // Shop tabs (manual click)
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  buildSharedUI();
  initShopDeepLink();
  initTestimonials();
  initStylePicker();
  initMultiSelectGroups();

  // Re-run the tab deep-link when the hash changes without a full page
  // reload (e.g. clicking a footer "Shop" link while already on shop.html).
  if (document.querySelector('.tab-panel')) {
    window.addEventListener('hashchange', initShopDeepLink);
  }

  // Add-to-cart buttons on product cards
  document.querySelectorAll('[data-action="add-to-cart"]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const card = btn.closest('[data-id]');
      if (!card) return;
      addToCart(card.dataset.id, 1);
      toast(`Added "${card.dataset.name}" to cart`);
    });
  });

  // Wishlist heart toggles on product cards
  document.querySelectorAll('.wishlist-toggle').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const card = btn.closest('[data-id]');
      if (!card) return;
      const added = toggleWishlist(card.dataset.id);
      toast(added ? 'Added to wishlist' : 'Removed from wishlist');
    });
  });

  // Quote / event / contact forms -> confirm box + WhatsApp handoff
  document.querySelectorAll('form[data-quote-form]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const submitter = e.submitter;
      const title = (submitter && submitter.dataset.waTitle) || form.dataset.waTitle || 'Order Request';

      const box = form.parentElement.querySelector('.confirm-box');
      if (box) {
        box.classList.add('show');
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      const msg = formToWhatsAppMessage(form, title);
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');

      form.reset();
    });
  });

  // Upload field click -> trigger hidden file input, show file name
  document.querySelectorAll('.upload').forEach(zone => {
    const input = zone.querySelector('input[type="file"]');
    if (!input) return;
    zone.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const label = zone.querySelector('.upload-label');
      if (input.files.length && label) label.textContent = input.files[0].name;
    });
  });

});
