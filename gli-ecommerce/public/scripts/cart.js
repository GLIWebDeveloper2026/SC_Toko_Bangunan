const cartKey = 'sumber-rejeki-mvp-cart';

function readCart() {
  try {
    return JSON.parse(localStorage.getItem(cartKey) || '[]');
  } catch {
    return [];
  }
}

function writeCart(cart) {
  localStorage.setItem(cartKey, JSON.stringify(cart));
  updateCartUI(cart);
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function updateCartUI(cart = readCart()) {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  const totalAmount = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

  document.querySelectorAll('[data-cart-count]').forEach((element) => {
    element.textContent = String(count);
  });
  
  document.querySelectorAll('[data-cart-summary]').forEach((element) => {
    element.textContent = count ? `${count} item (${formatRupiah(totalAmount)})` : 'Belum ada produk dipilih.';
  });

  renderCartDrawer(cart, totalAmount);
}

function renderCartDrawer(cart, totalAmount) {
  let drawer = document.getElementById('cart-drawer-modal');
  if (!drawer) {
    drawer = document.createElement('div');
    drawer.id = 'cart-drawer-modal';
    drawer.className = 'cart-drawer-overlay';
    drawer.innerHTML = `
      <div class="cart-drawer-body">
        <div class="cart-drawer-header">
          <h3>🛒 Keranjang Belanja</h3>
          <button type="button" class="btn-close-drawer" onclick="toggleCartDrawer(false)">✕</button>
        </div>
        <div class="cart-drawer-items" id="cart-drawer-list"></div>
        <div class="cart-drawer-footer">
          <div class="cart-subtotal-row">
            <span>Total Belanja:</span>
            <strong id="cart-total-amount">Rp 0</strong>
          </div>
          <button type="button" class="btn-checkout-now" onclick="openCheckoutModal()">
            Buka Checkout & Order WhatsApp →
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(drawer);
  }

  const listEl = document.getElementById('cart-drawer-list');
  const totalEl = document.getElementById('cart-total-amount');

  if (totalEl) totalEl.textContent = formatRupiah(totalAmount);

  if (listEl) {
    if (cart.length === 0) {
      listEl.innerHTML = `
        <div class="cart-empty-state">
          <span style="font-size:3rem;">📦</span>
          <p style="margin-top:12px;color:#64748b;">Keranjang Anda masih kosong.</p>
        </div>
      `;
    } else {
      listEl.innerHTML = cart.map((item, index) => `
        <div class="cart-item-row">
          <div class="cart-item-info">
            <strong>${item.name}</strong>
            <small>${formatRupiah(item.price)} / ${item.unit}</small>
          </div>
          <div class="cart-item-qty-actions">
            <button type="button" onclick="changeQty(${index}, -1)">-</button>
            <span>${item.quantity}</span>
            <button type="button" onclick="changeQty(${index}, 1)">+</button>
            <button type="button" class="btn-remove-item" onclick="removeItem(${index})">🗑️</button>
          </div>
        </div>
      `).join('');
    }
  }
}

function changeQty(index, delta) {
  const cart = readCart();
  if (cart[index]) {
    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
    writeCart(cart);
  }
}

function removeItem(index) {
  const cart = readCart();
  cart.splice(index, 1);
  writeCart(cart);
}

function toggleCartDrawer(open) {
  const drawer = document.getElementById('cart-drawer-modal');
  if (drawer) {
    if (open) {
      drawer.classList.add('open');
    } else {
      drawer.classList.remove('open');
    }
  }
}

function addProduct(product, quantity = 1) {
  const cart = readCart();
  const entry = cart.find((item) => item.id === product.id);
  if (entry) {
    entry.quantity += quantity;
  } else {
    cart.push({ id: product.id, name: product.name, unit: product.unit, price: product.price, quantity });
  }
  writeCart(cart);
}

let qrisImageUrl = '/images/products/payment.svg';
let qrisMerchantId = 'ID102026889701';

async function fetchStoreSettings() {
  try {
    const res = await fetch('http://localhost:3000/api/settings');
    if (res.ok) {
      const data = await res.json();
      if (data.qris_image_url) qrisImageUrl = data.qris_image_url;
      if (data.qris_merchant_id) qrisMerchantId = data.qris_merchant_id;
    }
  } catch (err) {
    console.warn('Could not fetch store settings:', err);
  }
}

fetchStoreSettings();

function openCheckoutModal() {
  const cart = readCart();
  if (cart.length === 0) {
    alert('Keranjang belanja Anda masih kosong.');
    return;
  }

  toggleCartDrawer(false);

  let modal = document.getElementById('checkout-form-modal');
  if (modal) modal.remove(); // Re-render for latest QRIS image

  modal = document.createElement('div');
  modal.id = 'checkout-form-modal';
  modal.className = 'checkout-modal-overlay';
  modal.innerHTML = `
    <div class="checkout-modal-card">
      <div class="checkout-header">
        <div class="checkout-title-row">
          <span class="pay-logo-badge">💳</span>
          <div>
            <h3>Midtrans Payment Gateway</h3>
            <small>Pembayaran Resmi, Aman & Terverifikasi Otomatis</small>
          </div>
        </div>
        <button type="button" class="btn-close-drawer" onclick="toggleCheckoutModal(false)">✕</button>
      </div>
      
      <form id="checkout-form" onsubmit="handlePaymentGatewaySubmit(event)">
        <div class="checkout-modal-body">
          <!-- INFORMASI PEMESAN -->
          <div class="form-section-title">
            <span>👤 Informasi Pengiriman Proyek</span>
          </div>

          <div class="form-grid-2col">
            <div class="form-group-item">
              <label>Nama Pemesan / Kontraktor *</label>
              <input type="text" id="cust-name" required placeholder="Contoh: Pak Budi (PT Karya Mandiri)" />
            </div>
            <div class="form-group-item">
              <label>Nomor WhatsApp *</label>
              <input type="tel" id="cust-phone" required placeholder="Contoh: 081234567890" />
            </div>
          </div>

          <div class="form-group-item">
            <label>Alamat Lengkap Pengiriman *</label>
            <textarea id="cust-address" required rows="2" placeholder="Jl. Industri No. 88, Cikarang, Bekasi"></textarea>
          </div>
          
          <!-- SUMMARY HARGA & METODE -->
          <div class="midtrans-summary-box">
            <div class="summary-total-badge">
              <span>Total Tagihan Material:</span>
              <strong id="modal-checkout-subtotal">Rp 0</strong>
            </div>

            <div class="midtrans-channels-info">
              <span class="channels-title">Channel Pembayaran Midtrans yang Didukung:</span>
              <div class="channels-badges-row">
                <span class="ch-badge">💳 Kartu Kredit/Debit</span>
                <span class="ch-badge">🏦 Bank Transfer (BCA/Mandiri/BRI)</span>
                <span class="ch-badge">📱 QRIS (Gopay/OVO/ShopeePay)</span>
                <span class="ch-badge">🏪 Indomaret / Alfamart</span>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-action-buttons">
          <button type="button" class="btn-cancel" onclick="toggleCheckoutModal(false)">Batal</button>
          <button type="submit" class="btn-submit-order">
            Bayar Sekarang via Midtrans 🚀
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const subtotalEl = document.getElementById('modal-checkout-subtotal');
  if (subtotalEl) {
    subtotalEl.textContent = formatRupiah(cart.reduce((total, item) => total + (item.price * item.quantity), 0));
  }
  
  toggleCheckoutModal(true);
}



function switchPaymentTab(type) {
  const qris = document.getElementById('pay-preview-qris');
  const va = document.getElementById('pay-preview-va');
  const cod = document.getElementById('pay-preview-cod');

  if (qris) qris.style.display = type === 'qris' ? 'block' : 'none';
  if (va) va.style.display = type === 'va' ? 'block' : 'none';
  if (cod) cod.style.display = type === 'cod' ? 'block' : 'none';
}

function toggleCheckoutModal(open) {
  const modal = document.getElementById('checkout-form-modal');
  if (modal) {
    if (open) modal.classList.add('open');
    else modal.classList.remove('open');
  }
}

async function handlePaymentGatewaySubmit(e) {
  e.preventDefault();
  const name = document.getElementById('cust-name').value;
  const phone = document.getElementById('cust-phone').value;
  const address = document.getElementById('cust-address').value;

  const cart = readCart();
  const totalAmount = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  const orderId = `TRX-${Date.now()}`;

  const submitBtn = document.querySelector('#checkout-form .btn-submit-order');
  if (submitBtn) {
    submitBtn.textContent = 'Memproses Payment Midtrans...';
    submitBtn.disabled = true;
  }

  try {
    // 1. Request Snap Token dari Next.js Backend (/api/midtrans)
    const res = await fetch('http://localhost:3000/api/midtrans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        gross_amount: totalAmount,
        customer_details: { name, phone, address },
        item_details: cart,
      }),
    });

    const data = await res.json();

    if (data.token && typeof window.snap !== 'undefined') {
      toggleCheckoutModal(false);
      
      window.snap.pay(data.token, {
        onSuccess: function (result) {
          alert('Pembayaran Midtrans Berhasil!');
          localStorage.removeItem(cartKey);
          updateCartUI([]);
        },
        onPending: function (result) {
          alert('Menunggu Pembayaran!');
        },
        onError: function (result) {
          alert('Pembayaran Gagal!');
        },
        onClose: function () {
          alert('Anda menutup halaman pembayaran Midtrans.');
        },
      });
      return;
    } else if (data.error) {
      alert(`[Konfigurasi Midtrans]\n${data.error}`);
      if (submitBtn) {
        submitBtn.textContent = 'Bayar Sekarang via Midtrans 🚀';
        submitBtn.disabled = false;
      }
      return;
    }
  } catch (err) {
    alert('Gagal terhubung ke API Midtrans. Pastikan server backend localhost:3000 aktif.');
    if (submitBtn) {
      submitBtn.textContent = 'Bayar Sekarang via Midtrans 🚀';
      submitBtn.disabled = false;
    }
    return;
  }
}


document.addEventListener('click', (event) => {
  const cartTrigger = event.target.closest('.nav-cart-btn, [href="#keranjang"], .cart-dock-action');
  if (cartTrigger) {
    event.preventDefault();
    toggleCartDrawer(true);
    return;
  }

  const button = event.target.closest('.add-cart');
  if (!button) return;

  const product = JSON.parse(button.dataset.product);
  const quantityInput = document.querySelector('#quantity');
  const quantity = quantityInput ? Math.max(1, Number(quantityInput.value) || 1) : 1;
  addProduct(product, quantity);

  const initial = button.textContent;
  button.textContent = 'Ditambahkan ✓';
  button.disabled = true;
  
  toggleCartDrawer(true);

  window.setTimeout(() => {
    button.textContent = initial;
    button.disabled = false;
  }, 900);
});

updateCartUI();


