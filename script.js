/* =========================================================
   AYMA - script.js
   Drop-in frontend logic for your existing index.html/style.css.
   Features: product catalog, search + category filter, cart (saved),
   checkout + orders, sign in/out, delivery location, side menu,
   language toggle, back-to-top, toasts.
   Data is saved in localStorage (no backend needed yet).
   ========================================================= */
(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, fallback) {
      try { const v = JSON.parse(localStorage.getItem('ayma_' + k)); return v ?? fallback; }
      catch { return fallback; }
    },
    set(k, v) { localStorage.setItem('ayma_' + k, JSON.stringify(v)); }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '₹' + n.toLocaleString('en-IN');

  /* ---------- product catalog (edit freely) ---------- */
  const CATEGORIES = [
    'Clothes', 'Health & Personal Care', 'Furniture', 'Mobiles & Accessories',
    'Beauty picks', 'Pets Care', 'New arrival of toys', 'Discover Fashion Trends'
  ];
  const PRODUCTS = [
    { id: 1,  cat: 'Clothes', name: 'Cotton Round-Neck T-Shirt', price: 499, icon: '👕' },
    { id: 2,  cat: 'Clothes', name: 'Slim Fit Denim Jeans', price: 1299, icon: '👖' },
    { id: 3,  cat: 'Clothes', name: 'Winter Hoodie', price: 1599, icon: '🧥' },
    { id: 4,  cat: 'Health & Personal Care', name: 'Electric Toothbrush', price: 1199, icon: '🪥' },
    { id: 5,  cat: 'Health & Personal Care', name: 'Digital Thermometer', price: 349, icon: '🌡️' },
    { id: 6,  cat: 'Health & Personal Care', name: 'Vitamin C Tablets (60)', price: 449, icon: '💊' },
    { id: 7,  cat: 'Furniture', name: 'Wooden Study Table', price: 6999, icon: '🪑' },
    { id: 8,  cat: 'Furniture', name: 'Ergonomic Office Chair', price: 8499, icon: '💺' },
    { id: 9,  cat: 'Furniture', name: '3-Shelf Bookcase', price: 3299, icon: '📚' },
    { id: 10, cat: 'Mobiles & Accessories', name: 'Smartphone 128GB', price: 15999, icon: '📱' },
    { id: 11, cat: 'Mobiles & Accessories', name: 'Fast Charger 33W', price: 799, icon: '🔌' },
    { id: 12, cat: 'Mobiles & Accessories', name: 'Wireless Earbuds', price: 1999, icon: '🎧' },
    { id: 13, cat: 'Beauty picks', name: 'Matte Lipstick', price: 399, icon: '💄' },
    { id: 14, cat: 'Beauty picks', name: 'Face Moisturizer', price: 549, icon: '🧴' },
    { id: 15, cat: 'Beauty picks', name: 'Perfume 100ml', price: 1499, icon: '🌸' },
    { id: 16, cat: 'Pets Care', name: 'Dog Food 3kg', price: 899, icon: '🐶' },
    { id: 17, cat: 'Pets Care', name: 'Cat Scratching Post', price: 1099, icon: '🐱' },
    { id: 18, cat: 'Pets Care', name: 'Pet Grooming Brush', price: 299, icon: '🪮' },
    { id: 19, cat: 'New arrival of toys', name: 'Building Blocks Set', price: 999, icon: '🧱' },
    { id: 20, cat: 'New arrival of toys', name: 'Remote Control Car', price: 1499, icon: '🚗' },
    { id: 21, cat: 'New arrival of toys', name: 'Plush Teddy Bear', price: 599, icon: '🧸' },
    { id: 22, cat: 'Discover Fashion Trends', name: 'Aviator Sunglasses', price: 899, icon: '🕶️' },
    { id: 23, cat: 'Discover Fashion Trends', name: 'Leather Wallet', price: 699, icon: '👛' },
    { id: 24, cat: 'Discover Fashion Trends', name: 'Sports Sneakers', price: 2499, icon: '👟' }
  ];
  const byId = (id) => PRODUCTS.find(p => p.id === Number(id));

  /* ---------- state ---------- */
  let cart = store.get('cart', {});          // { productId: qty }
  let user = store.get('user', null);        // { name, email }
  let orders = store.get('orders', []);
  let location_ = store.get('location', 'India');
  let lang = store.get('lang', 'EN');

  const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = () => Object.entries(cart).reduce((t, [id, q]) => t + byId(id).price * q, 0);
  const saveCart = () => { store.set('cart', cart); renderBadge(); };

  /* ---------- injected styles (so you don't have to edit style.css) ---------- */
  const style = document.createElement('style');
  style.textContent = `
    .nav-cart{position:relative;cursor:pointer}
    .cart-badge{position:absolute;top:-6px;left:16px;background:#FFB800;color:#000;
      font-size:.8rem;font-weight:700;border-radius:50%;min-width:18px;height:18px;
      display:flex;align-items:center;justify-content:center;padding:0 3px}
    .nav-cart,.nav-signin,.nav-return,.nav-address,.nav-language,.panel-all,
    .panel-ops p,.panel-deals,.foot-pan1,.box-content p,.per-sec a,.hero-msg a,footer a{cursor:pointer}
    .ay-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:1000;
      display:none;align-items:center;justify-content:center}
    .ay-overlay.open{display:flex}
    .ay-modal{background:#fff;color:#0F1111;width:min(760px,92vw);max-height:85vh;overflow:auto;
      border-radius:8px;padding:20px;position:relative}
    .ay-modal h3{margin-bottom:12px}
    .ay-close{position:absolute;top:10px;right:14px;font-size:1.5rem;background:none;border:none;cursor:pointer}
    .ay-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
    .ay-card{border:1px solid #ddd;border-radius:6px;padding:12px;text-align:center}
    .ay-card .ic{font-size:3rem}
    .ay-card .nm{font-size:.9rem;margin:6px 0}
    .ay-card .pr{font-weight:700}
    .ay-btn{background:#FFB800;border:1px solid #e0a200;border-radius:20px;padding:7px 16px;
      cursor:pointer;font-size:.9rem;margin-top:8px}
    .ay-btn:hover{background:#f0ac00}
    .ay-btn.dark{background:#222f3d;color:#fff;border-color:#222f3d}
    .ay-row{display:flex;align-items:center;justify-content:space-between;gap:10px;
      padding:10px 0;border-bottom:1px solid #eee}
    .ay-row button.q{width:26px;height:26px;border:1px solid #bbb;background:#f3f3f3;border-radius:4px;cursor:pointer}
    .ay-form{display:flex;flex-direction:column;gap:10px}
    .ay-form input{padding:10px;border:1px solid #999;border-radius:4px;font-size:1rem}
    .ay-err{color:#b12704;font-size:.85rem;min-height:1em}
    .ay-toast{position:fixed;bottom:25px;left:50%;transform:translateX(-50%);background:#0F1111;
      color:#fff;padding:10px 20px;border-radius:6px;z-index:2000;opacity:0;transition:opacity .25s;pointer-events:none}
    .ay-toast.show{opacity:1}
    .ay-side{position:fixed;top:0;left:-320px;width:300px;height:100%;background:#fff;color:#0F1111;
      z-index:1100;transition:left .3s;overflow:auto}
    .ay-side.open{left:0}
    .ay-side .head{background:#222f3d;color:#fff;padding:16px;font-weight:700}
    .ay-side a{display:block;padding:12px 18px;border-bottom:1px solid #eee;cursor:pointer}
    .ay-side a:hover{background:#f3f3f3}
  `;
  document.head.appendChild(style);

  /* ---------- modal / toast / side menu shells ---------- */
  const overlay = document.createElement('div');
  overlay.className = 'ay-overlay';
  overlay.innerHTML = '<div class="ay-modal"><button class="ay-close" aria-label="Close">&times;</button><div id="ay-body"></div></div>';
  const toastEl = document.createElement('div');
  toastEl.className = 'ay-toast';
  const side = document.createElement('div');
  side.className = 'ay-side';
  document.body.append(overlay, toastEl, side);

  const openModal = (html) => { $('#ay-body').innerHTML = html; overlay.classList.add('open'); };
  const closeModal = () => overlay.classList.remove('open');
  let toastTimer;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  /* ---------- renderers ---------- */
  function renderBadge() {
    const c = $('.nav-cart');
    let b = $('.cart-badge', c);
    if (!b) { b = document.createElement('span'); b.className = 'cart-badge'; c.appendChild(b); }
    b.textContent = cartCount();
  }

  function renderUser() {
    const first = $('.nav-signin p:first-child span');
    first.textContent = user ? 'Hello, ' + user.name.split(' ')[0] : 'Hello, sign in';
  }

  function renderLocation() { $('.add-sec').textContent = location_; }

  function renderLang() {
    $('.flag').textContent = lang === 'EN' ? '🇺🇸' : '🇮🇳';
    $('.nav-language span:last-child').textContent = lang;
    $('.search-input').placeholder = lang === 'EN' ? 'Search Ayma' : 'Ayma में खोजें';
  }

  const productCard = (p) => `
    <div class="ay-card">
      <div class="ic">${p.icon}</div>
      <div class="nm">${esc(p.name)}</div>
      <div class="pr">${money(p.price)}</div>
      <button class="ay-btn" data-add="${p.id}">Add to Cart</button>
    </div>`;

  function showProducts(title, list) {
    openModal(`<h3>${esc(title)}</h3>` + (list.length
      ? `<div class="ay-grid">${list.map(productCard).join('')}</div>`
      : '<p>No products found. Try a different search.</p>'));
  }

  function showCart() {
    const ids = Object.keys(cart);
    if (!ids.length) return openModal('<h3>Your Ayma Cart</h3><p>Your cart is empty.</p>');
    const rows = ids.map(id => {
      const p = byId(id), q = cart[id];
      return `<div class="ay-row">
        <span>${p.icon} ${esc(p.name)}<br><small>${money(p.price)} each</small></span>
        <span>
          <button class="q" data-dec="${id}">−</button>
          <b> ${q} </b>
          <button class="q" data-inc="${id}">+</button>
          <button class="ay-btn" data-remove="${id}">Delete</button>
        </span>
      </div>`;
    }).join('');
    openModal(`<h3>Your Ayma Cart (${cartCount()} items)</h3>${rows}
      <h3 style="margin-top:14px">Subtotal: ${money(cartTotal())}</h3>
      <button class="ay-btn" data-checkout>Proceed to Buy</button>`);
  }

  function showOrders() {
    if (!orders.length) return openModal('<h3>Returns &amp; Orders</h3><p>You have no orders yet.</p>');
    openModal('<h3>Returns &amp; Orders</h3>' + orders.slice().reverse().map(o => `
      <div class="ay-row" style="display:block">
        <b>Order #${o.id}</b> — ${new Date(o.date).toLocaleString()}<br>
        ${o.items.map(i => `${esc(i.name)} × ${i.qty}`).join(', ')}<br>
        <b>Total: ${money(o.total)}</b>
      </div>`).join(''));
  }

  function showSignIn() {
    if (user) {
      return openModal(`<h3>Hello, ${esc(user.name)}</h3><p>${esc(user.email)}</p>
        <button class="ay-btn dark" data-signout>Sign out</button>`);
    }
    openModal(`<h3>Sign in to Ayma</h3>
      <form class="ay-form" id="signin-form" novalidate>
        <input id="si-name" placeholder="Full name">
        <input id="si-email" type="email" placeholder="Email">
        <input id="si-pass" type="password" placeholder="Password (min 6 characters)">
        <div class="ay-err" id="si-err"></div>
        <button class="ay-btn" type="submit">Continue</button>
      </form>
      <p style="font-size:.8rem;margin-top:10px">Demo login: data stays in your browser only.</p>`);
  }

  function showLocation() {
    openModal(`<h3>Choose your delivery location</h3>
      <form class="ay-form" id="loc-form">
        <input id="loc-pin" placeholder="Enter 6-digit PIN code (e.g. 226001)" maxlength="6">
        <div class="ay-err" id="loc-err"></div>
        <button class="ay-btn" type="submit">Apply</button>
      </form>`);
  }

  function openSide() {
    side.innerHTML = `<div class="head">Hello, ${user ? esc(user.name.split(' ')[0]) : 'sign in'}</div>` +
      CATEGORIES.map(c => `<a data-cat="${esc(c)}">${esc(c)}</a>`).join('');
    side.classList.add('open');
    overlay.classList.add('open');
    $('#ay-body').innerHTML = '';
    overlay.querySelector('.ay-modal').style.display = 'none';
  }
  function closeSide() {
    side.classList.remove('open');
    overlay.querySelector('.ay-modal').style.display = '';
  }

  /* ---------- actions ---------- */
  function addToCart(id) { cart[id] = (cart[id] || 0) + 1; saveCart(); toast('Added to cart'); }

  function checkout() {
    if (!user) { toast('Please sign in first'); return showSignIn(); }
    const items = Object.entries(cart).map(([id, qty]) => ({ name: byId(id).name, qty, price: byId(id).price }));
    const order = { id: Date.now().toString().slice(-8), date: new Date().toISOString(), items, total: cartTotal() };
    orders.push(order); store.set('orders', orders);
    cart = {}; saveCart();
    openModal(`<h3>✅ Order placed!</h3><p>Order #${order.id} — ${money(order.total)}</p>
      <p>Delivering to: ${esc(location_)}</p>`);
  }

  function runSearch() {
    const term = $('.search-input').value.trim().toLowerCase();
    const cat = $('.search-select').value;
    const list = PRODUCTS.filter(p =>
      (cat === 'All' || p.cat === cat) &&
      (!term || p.name.toLowerCase().includes(term) || p.cat.toLowerCase().includes(term)));
    showProducts(term ? `Results for "${term}"` : (cat === 'All' ? 'All products' : cat), list);
  }

  /* ---------- wire up the existing page ---------- */
  function init() {
    // search category dropdown
    const sel = $('.search-select');
    sel.innerHTML = '<option>All</option>' + CATEGORIES.map(c => `<option>${esc(c)}</option>`).join('');
    sel.style.width = '110px';
    $('.search-input').placeholder = 'Search Ayma';

    renderBadge(); renderUser(); renderLocation(); renderLang();

    // top bar
    $('.search-icon').addEventListener('click', runSearch);
    $('.search-input').addEventListener('keydown', e => { if (e.key === 'Enter') runSearch(); });
    $('.nav-cart').addEventListener('click', showCart);
    $('.nav-signin').addEventListener('click', showSignIn);
    $('.nav-return').addEventListener('click', showOrders);
    $('.nav-address').addEventListener('click', showLocation);
    $('.nav-language').addEventListener('click', () => {
      lang = lang === 'EN' ? 'HI' : 'EN'; store.set('lang', lang); renderLang();
    });

    // second bar
    $('.panel-all').addEventListener('click', openSide);
    $$('.panel-ops p').forEach(p => p.addEventListener('click', () => {
      const t = p.textContent.trim();
      if (t === "Today's deal") showProducts("Today's deals", PRODUCTS.filter((_, i) => i % 3 === 0));
      else toast(t + ' page coming soon');
    }));
    $('.panel-deals').addEventListener('click', () =>
      showProducts('Deals in Electronics', PRODUCTS.filter(p => p.cat === 'Mobiles & Accessories')));

    // category boxes -> "See more"
    $$('.shop-sect .box').forEach(box => {
      const cat = $('h2', box).textContent.trim();
      const open = () => showProducts(cat, PRODUCTS.filter(p => p.cat === cat));
      $('p', box).addEventListener('click', open);
      $('.box-img', box).style.cursor = 'pointer';
      $('.box-img', box).addEventListener('click', open);
    });

    // personalised section + hero + footer
    $('.sign-in').addEventListener('click', showSignIn);
    $('.per-sec a').addEventListener('click', showSignIn);
    $('.hero-msg a').addEventListener('click', () => toast('Ayma India is coming soon'));
    $('.foot-pan1').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    $$('footer ul a, .pages a').forEach(a =>
      a.addEventListener('click', () => toast(a.textContent.trim() + ' — coming soon')));

    // overlay close
    $('.ay-close').addEventListener('click', () => { closeSide(); closeModal(); });
    overlay.addEventListener('click', e => { if (e.target === overlay) { closeSide(); closeModal(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSide(); closeModal(); } });
  }

  /* ---------- delegated clicks inside modals / side menu ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.add) addToCart(t.dataset.add);
    else if (t.dataset.inc) { cart[t.dataset.inc]++; saveCart(); showCart(); }
    else if (t.dataset.dec) {
      if (--cart[t.dataset.dec] <= 0) delete cart[t.dataset.dec];
      saveCart(); showCart();
    }
    else if (t.dataset.remove) { delete cart[t.dataset.remove]; saveCart(); showCart(); }
    else if (t.hasAttribute('data-checkout')) checkout();
    else if (t.hasAttribute('data-signout')) {
      user = null; store.set('user', null); renderUser(); closeModal(); toast('Signed out');
    }
    else if (t.dataset.cat) {
      closeSide();
      showProducts(t.dataset.cat, PRODUCTS.filter(p => p.cat === t.dataset.cat));
    }
  });

  /* ---------- forms ---------- */
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'signin-form') {
      e.preventDefault();
      const name = $('#si-name').value.trim();
      const email = $('#si-email').value.trim();
      const pass = $('#si-pass').value;
      const err = $('#si-err');
      if (name.length < 2) return (err.textContent = 'Please enter your name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return (err.textContent = 'Enter a valid email.');
      if (pass.length < 6) return (err.textContent = 'Password must be at least 6 characters.');
      user = { name, email }; store.set('user', user);   // never store real passwords in the browser
      renderUser(); closeModal(); toast('Welcome, ' + name.split(' ')[0] + '!');
    }
    if (e.target.id === 'loc-form') {
      e.preventDefault();
      const pin = $('#loc-pin').value.trim();
      if (!/^\d{6}$/.test(pin)) return ($('#loc-err').textContent = 'Enter a valid 6-digit PIN code.');
      location_ = 'India ' + pin; store.set('location', location_);
      renderLocation(); closeModal(); toast('Delivery location updated');
    }
  });

  document.addEventListener('DOMContentLoaded', init);
})();