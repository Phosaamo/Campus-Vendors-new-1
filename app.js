const CATEGORY_EMOJI = {
  'Textbooks': '📚', 'Clothing': '👗', 'Electronics': '📱',
  'Food': '🍱', 'Beauty': '💄', 'Wigs': '💇',
  'Perfumes': '🌸', 'Tutoring': '🎓', 'All': '🛍️'
};

const CATEGORY_COLOR = {
  'Textbooks':   { bg: '#fff8e1', badge: '#fff3e0', text: '#e65c00' },
  'Clothing':    { bg: '#fce4ec', badge: '#fce4ec', text: '#c2185b' },
  'Electronics': { bg: '#e8eaf6', badge: '#e8eaf6', text: '#3949ab' },
  'Food':        { bg: '#e8f5e9', badge: '#e8f5e9', text: '#2e7d32' },
  'Beauty':      { bg: '#fce4ec', badge: '#fce4ec', text: '#ad1457' },
  'Wigs':        { bg: '#f3e5f5', badge: '#f3e5f5', text: '#7b1fa2' },
  'Perfumes':    { bg: '#e0f7fa', badge: '#e0f7fa', text: '#00838f' },
  'Tutoring':    { bg: '#e1f5ee', badge: '#e1f5ee', text: '#0f6e56' },
};

let allListings = [];
let currentCat = 'All';
let currentListing = null;

async function init() {
  updateAuthNav();
  await loadListings();
}

async function updateAuthNav() {
  const { data: { user } } = await supabase.auth.getUser();
  const authLink = document.getElementById('nav-auth-link');
  if (!authLink) return;
  if (user) {
    authLink.textContent = 'Sign out';
    authLink.href = '#';
    authLink.onclick = async () => { await supabase.auth.signOut(); location.reload(); };
  } else {
    authLink.textContent = 'Sign in';
    authLink.href = 'login.html';
  }
}

async function loadListings() {
  const grid = document.getElementById('listings-grid');
  const { data, error } = await supabase
    .from('listings')
    .select('*, profiles(full_name, whatsapp)')
    .eq('is_available', true)
    .order('created_at', { ascending: false });

  if (error) { grid.innerHTML = '<p class="loading-msg">Could not load listings.</p>'; return; }
  allListings = data || [];
  updateStats();
  renderListings(allListings);
}

function updateStats() {
  const sellers = new Set(allListings.map(l => l.seller_id)).size;
  const el1 = document.getElementById('stat-listings');
  const el2 = document.getElementById('stat-sellers');
  if (el1) el1.textContent = allListings.length;
  if (el2) el2.textContent = sellers;
}

function renderListings(listings) {
  const grid = document.getElementById('listings-grid');
  if (!listings.length) {
    grid.innerHTML = '<p class="loading-msg">No listings yet — be the first to sell! 🚀</p>';
    return;
  }
  grid.innerHTML = listings.map(l => {
    const col = CATEGORY_COLOR[l.category] || { bg: '#f5f5f5', text: '#555', badge: '#f5f5f5' };
    const emoji = CATEGORY_EMOJI[l.category] || '🛍️';
    const discountBadge = l.discount_percent > 0 ? '<div class="discount-tag">-' + l.discount_percent + '% OFF</div>' : '';
    const finalPrice = l.discount_percent > 0 ? Math.round(l.price * (1 - l.discount_percent / 100)) : l.price;
    const img = l.image_url
      ? '<img src="' + l.image_url + '" alt="' + l.title + '" style="width:100%;height:100%;object-fit:cover;"/>'
      : '<span style="font-size:44px">' + emoji + '</span>';
    return '<div class="card" onclick="openModal(\'' + l.id + '\')">' +
      '<div class="card-img" style="background:' + col.bg + '">' + discountBadge + img + '</div>' +
      '<div class="card-body">' +
      '<div class="card-title">' + l.title + '</div>' +
      '<div class="card-seller">by ' + (l.profiles?.full_name || 'Seller') + ' ⭐</div>' +
      '<div class="card-footer">' +
      '<span class="price">R' + finalPrice + '</span>' +
      '<span class="badge" style="background:' + col.badge + ';color:' + col.text + '">' + l.category + '</span>' +
      '</div></div></div>';
  }).join('');
}

function selectCat(cat, el) {
  currentCat = cat;
  document.querySelectorAll('.cat').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  filterListings();
}

function filterListings() {
  const q = (document.getElementById('search-input')?.value || '').toLowerCase();
  let filtered = allListings;
  if (currentCat !== 'All') filtered = filtered.filter(l => l.category === currentCat);
  if (q) filtered = filtered.filter(l => l.title.toLowerCase().includes(q) || (l.description || '').toLowerCase().includes(q));
  renderListings(filtered);
}

function openModal(id) {
  const l = allListings.find(x => x.id === id);
  if (!l) return;
  currentListing = l;
  const col = CATEGORY_COLOR[l.category] || { bg: '#f5f5f5', text: '#555' };
  const emoji = CATEGORY_EMOJI[l.category] || '🛍️';
  const finalPrice = l.discount_percent > 0 ? Math.round(l.price * (1 - l.discount_percent / 100)) : l.price;
  const deposit = Math.ceil(finalPrice * 0.1);

  document.getElementById('modal-img').innerHTML = l.image_url
    ? '<img src="' + l.image_url + '" style="width:100%;height:220px;object-fit:cover;border-radius:16px 16px 0 0"/>'
    : '<div style="font-size:64px;text-align:center;padding:24px;background:' + col.bg + '">' + emoji + '</div>';

  document.getElementById('modal-badge').innerHTML = '<span class="badge" style="background:' + col.bg + ';color:' + col.text + '">' + l.category + '</span>';
  document.getElementById('modal-title').textContent = l.title;

  if (l.discount_percent > 0) {
    document.getElementById('modal-price').innerHTML = '<span style="text-decoration:line-through;color:#aaa;font-size:14px">R' + l.price + '</span> <span style="color:#ff5c5c;font-weight:800;font-size:20px">R' + finalPrice + '</span> <span style="background:#fff3e0;color:#e65c00;font-size:12px;padding:3px 8px;border-radius:50px;font-weight:700">-' + l.discount_percent + '% OFF</span>';
  } else {
    document.getElementById('modal-price').innerHTML = '<span style="font-size:22px;font-weight:800">R' + finalPrice + '</span>';
  }

  document.getElementById('modal-desc').textContent = l.description || 'No description provided.';
  document.getElementById('modal-seller').innerHTML = '👤 Sold by <strong>' + (l.profiles?.full_name || 'Seller') + '</strong>';
  document.getElementById('modal-deposit').innerHTML = '💳 Deposit required: <strong>R' + deposit + '</strong> (10% of price)';
  document.getElementById('modal-whatsapp').innerHTML = '📱 After ordering, contact seller on WhatsApp: <strong>' + (l.profiles?.whatsapp || 'N/A') + '</strong>';
  document.getElementById('btn-order').onclick = () => placeOrder(l, deposit);
  document.getElementById('modal-overlay').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
  document.body.style.overflow = '';
}

async function placeOrder(listing, deposit) {
  const buyerName = prompt('Your name?');
  if (!buyerName) return;
  const buyerWA = prompt('Your WhatsApp number?');
  if (!buyerWA) return;

  const { error } = await supabase.from('orders').insert({
    listing_id: listing.id,
    seller_id: listing.seller_id,
    buyer_name: buyerName,
    buyer_whatsapp: buyerWA,
    deposit_paid: deposit,
    status: 'pending'
  });

  if (error) { alert('Order failed: ' + error.message); return; }

  // Automatic WhatsApp notification to the seller — fires immediately,
  // doesn't depend on the buyer doing anything further.
  notifySeller(listing, buyerName, deposit);

  const waMsg = encodeURIComponent('Hi ' + (listing.profiles?.full_name || 'seller') + ', I just ordered "' + listing.title + '" on Campus Vendors and paid the R' + deposit + ' deposit. My name is ' + buyerName + '.');
  const waNumber = (listing.profiles?.whatsapp || '').replace(/^0/, '27').replace(/\D/g, '');
  const waLink = 'https://wa.me/' + waNumber + '?text=' + waMsg;

  closeModal();
  alert('Order placed! Now contact the seller on WhatsApp to arrange collection.');
  window.open(waLink, '_blank');
}

async function notifySeller(listing, buyerName, deposit) {
  try {
    await fetch('/api/notify-seller', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-notify-secret': 'cv_9f3k2_change_this_to_your_own_secret'
      },
      body: JSON.stringify({
        sellerWhatsapp: listing.profiles?.whatsapp,
        itemTitle: listing.title,
        buyerName: buyerName,
        deposit: deposit,
        quantity: 1
      })
    });
  } catch (err) {
    // Notification failing should never block the order itself
    console.error('Seller notification failed:', err);
  }
}

window.addEventListener('DOMContentLoaded', init);
window.selectCat = selectCat;
window.filterListings = filterListings;
window.openModal = openModal;
window.closeModal = closeModal;
