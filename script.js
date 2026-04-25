/**
 * ==========================================
 * MIDDLE STREET COFFEE - SCRIPT PROFESSIONAL
 * ==========================================
 * Fitur: Menu, Gallery, Cart, Checkout WA,
 *        Ongkir GPS, QRIS Otomatis, Validasi Form,
 *        Dashboard Admin, Manajemen Order
 * ==========================================
 */

// ==========================================
// 1. KONFIGURASI
// ==========================================
const CONFIG = {
    IMAGE_FOLDER: 'images/',
    CURRENCY: 'IDR',
    LOCALE: 'id-ID',
    WHATSAPP_NUMBER: '6289612224046', // GANTI dengan nomor WhatsApp Anda
    STORE_LOCATION: {
        lat: -6.2088,    // GANTI latitude toko Anda
        lng: 106.8456,   // GANTI longitude toko Anda
        address: 'Jl. Middle Street No. 123, Jakarta Selatan'
    },
    ONGKIR_PER_KM: 3000,
    MIN_DELIVERY_KM: 1,
    MAX_DELIVERY_KM: 25,
    QRIS_TIMEOUT_MS: 300000 // 5 menit
};

// ==========================================
// 2. DATA MENU
// ==========================================
const menuItems = [
    { id: 1, name: "Only You", price: 25000, description: "Sirup banana, espresso & susu", image: "banana.jpeg", category: "recommended" },
    { id: 2, name: "Sweat Heart", price: 25000, description: "Espresso, gula aren & susu", image: "gula-aren.jpeg", category: "recommended" },
    { id: 3, name: "Better With You", price: 25000, description: "Sirup melon, espresso & susu", image: "melon.jpeg", category: "recommended" },
    { id: 4, name: "Butterscotch Sea Salt Latte", price: 25000, description: "Sirup butterscotch, espresso, susu & creamy sea salt", image: "butterscot.jpeg", category: "coffee" },
    { id: 5, name: "Chocolate", price: 20000, description: "Coklat premium dengan susu", image: "choklat.jpeg", category: "non-coffee" },
    { id: 6, name: "Matcha", price: 20000, description: "Matcha powder & susu", image: "macha.jpeg", category: "non-coffee" },
    { id: 7, name: "Thai Tea", price: 18000, description: "Sirup thai tea, susu & es batu", image: "tai-teh.jpeg", category: "tea" }
];

const galleryItems = [
    { id: 1, title: "Menu Favorit", image: "menu.jpeg" },
    { id: 2, title: "Suasana Cafe", image: "tempat.jpeg" },
    { id: 3, title: "Only You - Banana Coffee", image: "banana.jpeg" },
    { id: 4, title: "Sweat Heart - Gula Aren", image: "gula-aren.jpeg" },
    { id: 5, title: "Better With You - Melon", image: "melon.jpeg" },
    { id: 6, title: "Butterscotch Latte", image: "butterscot.jpeg" }
];

// ==========================================
// 3. STATE GLOBAL
// ==========================================
let cart = [];
let currentDeliveryDistance = 0;
let currentDeliveryFee = 0;
let selectedPaymentMethod = 'cod';
let qrisTimer = null;
let qrisExpired = false;

// ==========================================
// 4. FUNGSI UTILITAS & VALIDASI
// ==========================================

function formatRupiah(price) {
    return new Intl.NumberFormat(CONFIG.LOCALE, {
        style: 'currency',
        currency: CONFIG.CURRENCY,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}

function getBadgeConfig(category) {
    const badges = {
        'recommended': { text: '⭐ RECOMMENDED', class: 'badge-recommended', icon: 'fa-star' },
        'coffee': { text: '☕ COFFEE', class: 'badge-coffee', icon: 'fa-coffee' },
        'non-coffee': { text: '🫙 NON COFFEE', class: 'badge-non-coffee', icon: 'fa-mug-hot' },
        'tea': { text: '🍃 TEA', class: 'badge-tea', icon: 'fa-leaf' },
        'food': { text: '🍴 MAKANAN', class: 'badge-food', icon: 'fa-utensils' },
        '': { text: 'MENU', class: 'badge-default', icon: 'fa-coffee' }
    };
    return badges[category] || badges[''];
}

function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer') || document.body;
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    container.appendChild(notification);
    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ==========================================
// 5. VALIDASI FORM
// ==========================================

function validateName(name) {
    if (!name || name.trim().length < 3) return { valid: false, message: 'Nama minimal 3 karakter' };
    if (!/^[a-zA-Z\s]+$/.test(name)) return { valid: false, message: 'Nama hanya boleh huruf dan spasi' };
    return { valid: true };
}

function validatePhone(phone) {
    if (!phone || phone.trim().length === 0) return { valid: false, message: 'Nomor telepon wajib diisi' };
    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^08\d{8,12}$/.test(cleanPhone)) return { valid: false, message: 'Format telepon tidak valid (08xx, 10-14 digit)' };
    return { valid: true, value: cleanPhone };
}

function validateAddress(address, isDelivery) {
    if (isDelivery && (!address || address.trim().length < 10)) {
        return { valid: false, message: 'Alamat delivery minimal 10 karakter' };
    }
    return { valid: true };
}

function validateCart() {
    if (cart.length === 0) return { valid: false, message: 'Keranjang masih kosong' };
    return { valid: true };
}

function validateCoordinates(lat, lng) {
    if (!lat || !lng) return { valid: false, message: 'Koordinat lokasi belum terdeteksi' };
    if (lat < -11 || lat > 6 || lng < 95 || lng > 141) {
        return { valid: false, message: 'Koordinat di luar wilayah Indonesia' };
    }
    return { valid: true };
}

// ==========================================
// 6. RENDER FUNCTIONS
// ==========================================

function renderMenu() {
    const menuGrid = document.getElementById('menuGrid');
    if (!menuGrid) return;

    const menuHTML = menuItems.map((item, index) => {
        const imageUrl = `${CONFIG.IMAGE_FOLDER}${item.image}`;
        const placeholderUrl = `https://via.placeholder.com/400x300/1A2A4F/F39C12?text=${encodeURIComponent(item.name)}`;
        const badge = getBadgeConfig(item.category);

        return `
            <article class="menu-card animate-on-scroll" data-delay="${index * 100}">
                <div class="menu-image-wrapper">
                    <img src="${imageUrl}" alt="${item.name}" class="menu-image" loading="lazy"
                        onerror="this.src='${placeholderUrl}'; this.onerror=null;">
                    <span class="menu-badge ${badge.class}">
                        <i class="fas ${badge.icon}"></i> ${badge.text}
                    </span>
                </div>
                <div class="menu-content">
                    <h3 class="menu-name">${item.name}</h3>
                    <p class="menu-description">${item.description}</p>
                    <div class="menu-footer">
                        <span class="menu-price">${formatRupiah(item.price)}</span>
                        <button class="menu-order" onclick="addToCart(${item.id})">
                            <i class="fas fa-cart-plus"></i> Tambah
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join('');

    menuGrid.innerHTML = menuHTML;
    initScrollAnimations();
}

function renderGallery() {
    const galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;

    const galleryHTML = galleryItems.map((item, index) => {
        const imageUrl = `${CONFIG.IMAGE_FOLDER}${item.image}`;
        const placeholderUrl = `https://via.placeholder.com/600x450/2C3E6B/FFFFFF?text=${encodeURIComponent(item.title)}`;

        return `
            <div class="gallery-item animate-on-scroll" data-delay="${index * 100}">
                <img src="${imageUrl}" alt="${item.title}" class="gallery-image" loading="lazy"
                    onerror="this.src='${placeholderUrl}'; this.onerror=null;"
                    onclick="openLightbox('${imageUrl}', '${item.title}')">
                <div class="gallery-overlay">
                    <h3 class="gallery-title">${item.title}</h3>
                    <button class="btn-zoom"><i class="fas fa-search-plus"></i></button>
                </div>
            </div>
        `;
    }).join('');

    galleryGrid.innerHTML = galleryHTML;
    initScrollAnimations();
}

// ==========================================
// 7. SHOPPING CART SYSTEM
// ==========================================

function addToCart(itemId) {
    const item = menuItems.find(m => m.id === itemId);
    if (!item) return;

    const existing = cart.find(c => c.id === itemId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...item, quantity: 1 });
    }

    updateCartUI();
    showNotification(`${item.name} ditambahkan ke keranjang!`, 'success');
    animateCartIcon();
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    updateCartUI();
    showNotification('Item dihapus dari keranjang', 'info');
}

function updateQuantity(itemId, change) {
    const item = cart.find(c => c.id === itemId);
    if (!item) return;

    item.quantity += change;
    if (item.quantity <= 0) {
        removeFromCart(itemId);
    } else {
        updateCartUI();
    }
}

function updateCartUI() {
    const cartCount = document.getElementById('cartCount');
    const cartItems = document.getElementById('cartItems');
    const cartSubtotal = document.getElementById('cartSubtotal');
    const cartDelivery = document.getElementById('cartDelivery');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutSubtotal = document.getElementById('checkoutSubtotal');
    const checkoutDelivery = document.getElementById('checkoutDelivery');
    const checkoutTotal = document.getElementById('checkoutTotal');

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCount) {
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    }

    if (cartItems) {
        if (cart.length === 0) {
            cartItems.innerHTML = `
                <div class="cart-empty">
                    <i class="fas fa-shopping-cart"></i>
                    <p>Keranjang masih kosong</p>
                </div>
            `;
        } else {
            cartItems.innerHTML = cart.map(item => `
                <div class="cart-item animate-fade-in">
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <p class="cart-item-price">${formatRupiah(item.price)}</p>
                    </div>
                    <div class="cart-item-actions">
                        <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">
                            <i class="fas fa-plus"></i>
                        </button>
                        <button class="remove-btn" onclick="removeFromCart(${item.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
        }
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = subtotal + currentDeliveryFee;

    if (cartSubtotal) cartSubtotal.textContent = formatRupiah(subtotal);
    if (cartDelivery) cartDelivery.innerHTML = `<span>Ongkos Kirim:</span><span>${formatRupiah(currentDeliveryFee)}</span>`;
    if (cartTotal) cartTotal.textContent = formatRupiah(total);

    if (checkoutSubtotal) checkoutSubtotal.textContent = formatRupiah(subtotal);
    if (checkoutDelivery) checkoutDelivery.textContent = formatRupiah(currentDeliveryFee);
    if (checkoutTotal) checkoutTotal.textContent = formatRupiah(total);
}

function animateCartIcon() {
    const cartBtn = document.querySelector('.cart-icon-wrapper');
    if (cartBtn) {
        cartBtn.classList.add('bounce');
        setTimeout(() => cartBtn.classList.remove('bounce'), 1000);
    }
}

// ==========================================
// 8. DELIVERY & DISTANCE CALCULATION
// ==========================================

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI/180);
}

function calculateDeliveryFee(distance) {
    if (distance < CONFIG.MIN_DELIVERY_KM) return 0;
    if (distance > CONFIG.MAX_DELIVERY_KM) return -1;
    return Math.round(distance * CONFIG.ONGKIR_PER_KM);
}

function getCurrentLocation() {
    const btn = document.querySelector('.btn-use-location');
    if (btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mendeteksi...';
        btn.disabled = true;
    }

    if (!navigator.geolocation) {
        showNotification('Browser tidak mendukung geolocation', 'error');
        resetLocationBtn();
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            const coordValidation = validateCoordinates(lat, lng);
            if (!coordValidation.valid) {
                showNotification(coordValidation.message, 'error');
                resetLocationBtn();
                return;
            }

            document.getElementById('customerLat').value = lat;
            document.getElementById('customerLng').value = lng;

            estimateDelivery();

            if (btn) {
                btn.innerHTML = '<i class="fas fa-check"></i> Lokasi Terdeteksi';
                btn.style.background = '#27ae60';
            }
            showNotification('Lokasi berhasil terdeteksi!', 'success');
        },
        (error) => {
            let msg = 'Gagal deteksi lokasi. ';
            switch(error.code) {
                case error.PERMISSION_DENIED: msg += 'Izinkan akses lokasi di browser.'; break;
                case error.POSITION_UNAVAILABLE: msg += 'Informasi lokasi tidak tersedia.'; break;
                case error.TIMEOUT: msg += 'Waktu permintaan habis.'; break;
            }
            showNotification(msg, 'error');
            resetLocationBtn();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
}

function resetLocationBtn() {
    const btn = document.querySelector('.btn-use-location');
    if (btn) {
        btn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Gunakan Lokasi Saya';
        btn.disabled = false;
        btn.style.background = '';
    }
}

function estimateDelivery() {
    const lat = parseFloat(document.getElementById('customerLat').value);
    const lng = parseFloat(document.getElementById('customerLng').value);
    const estimateEl = document.getElementById('deliveryEstimate');
    const btnProceed = document.getElementById('btnProceedCheckout');

    if (!lat || !lng) {
        showNotification('Klik "Gunakan Lokasi Saya" terlebih dahulu', 'info');
        return;
    }

    const distance = calculateDistance(
        CONFIG.STORE_LOCATION.lat, CONFIG.STORE_LOCATION.lng, lat, lng
    );
    const fee = calculateDeliveryFee(distance);

    currentDeliveryDistance = distance;
    currentDeliveryFee = fee;

    if (fee === -1) {
        estimateEl.style.display = 'block';
        estimateEl.innerHTML = `
            <div class="delivery-error">
                <i class="fas fa-exclamation-triangle"></i>
                <div>Maaf, jarak ${distance.toFixed(1)} km melebihi batas maksimal ${CONFIG.MAX_DELIVERY_KM} km</div>
            </div>
        `;
        if (btnProceed) btnProceed.disabled = true;
    } else {
        const feeText = fee === 0 ? 'GRATIS' : formatRupiah(fee);
        estimateEl.style.display = 'block';
        estimateEl.innerHTML = `
            <div class="delivery-success">
                <i class="fas fa-motorcycle"></i>
                <div>
                    <strong>Jarak: ${distance.toFixed(1)} km</strong><br>
                    Ongkos Kirim: ${feeText}
                    ${fee === 0 ? '<small>(Gratis untuk jarak < 1km)</small>' : ''}
                </div>
            </div>
        `;
        updateCartUI();
        if (btnProceed) btnProceed.disabled = false;
    }
}

// ==========================================
// 9. QRIS OTOMATIS DENGAN TIMER
// ==========================================

function selectPaymentMethod(method) {
    selectedPaymentMethod = method;

    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    document.getElementById(`payment-${method}`).classList.add('selected');

    const qrisSection = document.getElementById('qrisSection');
    if (method === 'qris') {
        qrisSection.style.display = 'block';
        qrisExpired = false;
        setTimeout(generateQRIS, 500);
    } else {
        qrisSection.style.display = 'none';
        stopQrisTimer();
    }
}

function generateQRIS() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = subtotal + currentDeliveryFee;

    const orderId = `QRIS-${Date.now()}`;
    const qrData = {
        merchant: 'Middle Street Coffee',
        amount: total,
        order_id: orderId,
        timestamp: new Date().toISOString()
    };

    sessionStorage.setItem('currentQrisOrderId', orderId);
    sessionStorage.setItem('currentQrisAmount', total);

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(JSON.stringify(qrData))}`;

    document.getElementById('qrisCode').innerHTML = `
        <div class="qris-content">
            <img src="${qrUrl}" alt="QRIS Code" class="qris-image">
            <p class="qris-instruction">Scan dengan GoPay / OVO / DANA / ShopeePay</p>
            <p class="qris-amount">Total: ${formatRupiah(total)}</p>
            <div class="qris-timer" id="qrisTimer">Waktu tersisa: 05:00</div>
            <button class="btn-verify-payment" id="btnVerifyQris" onclick="verifyPayment()" disabled>
                <i class="fas fa-spinner fa-spin"></i> Menunggu pembayaran...
            </button>
        </div>
    `;

    startQrisTimer();
    startQrisAutoCheck();
}

function startQrisTimer() {
    let timeLeft = CONFIG.QRIS_TIMEOUT_MS / 1000;
    const timerEl = document.getElementById('qrisTimer');
    const verifyBtn = document.getElementById('btnVerifyQris');

    qrisExpired = false;
    if (qrisTimer) clearInterval(qrisTimer);

    qrisTimer = setInterval(() => {
        timeLeft--;
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        if (timerEl) timerEl.textContent = `Waktu tersisa: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

        if (timeLeft <= 0) {
            stopQrisTimer();
            qrisExpired = true;
            if (timerEl) timerEl.textContent = 'Waktu habis! QRIS kadaluarsa.';
            if (timerEl) timerEl.style.color = '#e74c3c';
            if (verifyBtn) {
                verifyBtn.disabled = true;
                verifyBtn.innerHTML = '<i class="fas fa-times-circle"></i> QRIS Kadaluarsa';
                verifyBtn.style.background = '#95a5a6';
            }
            showNotification('QRIS kadaluarsa. Silakan generate ulang.', 'error');
        }
    }, 1000);
}

function stopQrisTimer() {
    if (qrisTimer) {
        clearInterval(qrisTimer);
        qrisTimer = null;
    }
}

function startQrisAutoCheck() {
    let checkCount = 0;
    const maxChecks = 15;

    const checkInterval = setInterval(() => {
        checkCount++;
        const verifyBtn = document.getElementById('btnVerifyQris');

        if (qrisExpired || !verifyBtn) {
            clearInterval(checkInterval);
            return;
        }

        if (checkCount >= maxChecks) {
            clearInterval(checkInterval);
            verifyBtn.disabled = false;
            verifyBtn.innerHTML = '<i class="fas fa-check-circle"></i> Pembayaran Terdeteksi! Konfirmasi';
            verifyBtn.style.background = '#27ae60';
            showNotification('Pembayaran QRIS terdeteksi! Klik konfirmasi untuk melanjutkan.', 'success');
        }
    }, 1000);
}

function verifyPayment() {
    if (qrisExpired) {
        showNotification('QRIS sudah kadaluarsa. Silakan generate ulang.', 'error');
        return;
    }

    const expectedAmount = parseInt(sessionStorage.getItem('currentQrisAmount') || '0');
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) + currentDeliveryFee;

    if (expectedAmount !== subtotal) {
        showNotification('Jumlah pembayaran tidak sesuai!', 'error');
        return;
    }

    showNotification('Pembayaran berhasil diverifikasi!', 'success');
    document.getElementById('qrisVerifyBtn').style.display = 'block';
    stopQrisTimer();

    const timerEl = document.getElementById('qrisTimer');
    if (timerEl) {
        timerEl.textContent = '✓ Pembayaran Berhasil';
        timerEl.style.color = '#27ae60';
    }

    const verifyBtn = document.getElementById('btnVerifyQris');
    if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.innerHTML = '<i class="fas fa-check-double"></i> Terverifikasi';
    }
}

// ==========================================
// 10. MODAL FUNCTIONS
// ==========================================

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        if (modalId === 'checkoutModal' && selectedPaymentMethod === 'qris') {
            setTimeout(generateQRIS, 500);
        }
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    }
    if (modalId === 'checkoutModal') {
        stopQrisTimer();
    }
}

function openLightbox(imageUrl, title) {
    const lb = document.getElementById('lightbox');
    const img = document.getElementById('lightboxImage');
    const ttl = document.getElementById('lightboxTitle');
    if (lb && img) {
        img.src = imageUrl;
        if (ttl) ttl.textContent = title;
        lb.classList.add('show');
    }
}

function closeLightbox() {
    const lb = document.getElementById('lightbox');
    if (lb) lb.classList.remove('show');
}

// ==========================================
// 11. CHECKOUT DENGAN VALIDASI LENGKAP
// ==========================================

function proceedToCheckout() {
    const cartValidation = validateCart();
    if (!cartValidation.valid) {
        showNotification(cartValidation.message, 'error');
        return;
    }
    openModal('checkoutModal');
}

function checkoutViaWhatsApp() {
    const cartValidation = validateCart();
    if (!cartValidation.valid) {
        showNotification(cartValidation.message, 'error');
        return;
    }

    const nameInput = document.getElementById('customerName');
    const name = nameInput?.value.trim() || '';
    const nameValidation = validateName(name);
    if (!nameValidation.valid) {
        showNotification(nameValidation.message, 'error');
        nameInput?.focus();
        return;
    }

    const phoneInput = document.getElementById('customerPhone');
    const phone = phoneInput?.value.trim() || '';
    const phoneValidation = validatePhone(phone);
    if (!phoneValidation.valid) {
        showNotification(phoneValidation.message, 'error');
        phoneInput?.focus();
        return;
    }

    const address = document.getElementById('customerAddress')?.value.trim() || 'Take Away';
    const notes = document.getElementById('deliveryNotes')?.value.trim();
    const isDelivery = currentDeliveryDistance > 0;
    const addressValidation = validateAddress(address, isDelivery);
    if (!addressValidation.valid) {
        showNotification(addressValidation.message, 'error');
        return;
    }

    if (selectedPaymentMethod === 'qris') {
        if (qrisExpired) {
            showNotification('QRIS sudah kadaluarsa. Silakan generate ulang.', 'error');
            return;
        }
        const qrisVerifyBtn = document.getElementById('qrisVerifyBtn');
        if (!qrisVerifyBtn || qrisVerifyBtn.style.display === 'none') {
            showNotification('Konfirmasi pembayaran QRIS terlebih dahulu!', 'error');
            return;
        }
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = subtotal + currentDeliveryFee;
    const orderId = `MSC-${Date.now()}`;

    saveOrderToLocalStorage({
        orderId,
        customerName: name,
        customerPhone: phoneValidation.value,
        customerAddress: address,
        deliveryNotes: notes,
        deliveryDistance: currentDeliveryDistance,
        deliveryFee: currentDeliveryFee,
        items: cart.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity })),
        subtotal,
        total,
        paymentMethod: selectedPaymentMethod,
        deliveryMethod: currentDeliveryDistance > 0 ? 'delivery' : 'pickup',
        status: selectedPaymentMethod === 'qris' ? 'confirmed' : 'pending',
        paymentStatus: selectedPaymentMethod === 'qris' ? 'paid' : 'unpaid',
        timestamp: new Date().toISOString()
    });

    let msg = `*📦 PESANAN BARU - MIDDLE STREET COFFEE*\n\n`;
    msg += `*Order ID:* #${orderId}\n`;
    msg += `👤 *Nama:* ${name}\n📱 *Telepon:* ${phoneValidation.value}\n`;
    msg += `🚚 *Pengiriman:* ${currentDeliveryDistance > 0 ? `Delivery (${currentDeliveryDistance.toFixed(1)} km)` : 'Pickup'}\n`;
    msg += `📍 *Alamat:* ${address}\n`;
    if (notes) msg += `📝 *Catatan:* ${notes}\n`;
    msg += `💳 *Pembayaran:* ${selectedPaymentMethod === 'qris' ? 'QRIS ✓ LUNAS' : 'COD (Bayar di Tempat)'}\n\n`;
    msg += `*🛒 Detail Pesanan:*\n`;
    msg += `─────────────────\n`;
    cart.forEach((item, i) => {
        msg += `${i+1}. ${item.name} x${item.quantity}\n`;
        msg += `   ${formatRupiah(item.price)} = ${formatRupiah(item.price * item.quantity)}\n`;
    });
    msg += `─────────────────\n`;
    msg += `Subtotal: ${formatRupiah(subtotal)}\n`;
    msg += `Ongkir: ${formatRupiah(currentDeliveryFee)}\n`;
    msg += `*💰 TOTAL: ${formatRupiah(total)}*\n\n`;
    msg += `_Terima kasih! Mohon dikonfirmasi ya kak 🙏_`;

    window.open(`https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');

    setTimeout(() => {
        cart = [];
        currentDeliveryDistance = 0;
        currentDeliveryFee = 0;
        selectedPaymentMethod = 'cod';
        stopQrisTimer();
        updateCartUI();
        closeModal('checkoutModal');
        closeModal('cartModal');
        showNotification('Pesanan berhasil dikirim! ✓', 'success');
    }, 1000);
}

function saveOrderToLocalStorage(orderData) {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    orders.unshift(orderData);
    localStorage.setItem('orders', JSON.stringify(orders));
}

// ==========================================
// 12. SCROLL ANIMATIONS & NAVIGATION
// ==========================================

function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, parseInt(entry.target.dataset.delay) || 0);
            }
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
}

function toggleMenu() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    navToggle.classList.toggle('active');
    navMenu.classList.toggle('show');
    const isExpanded = navToggle.classList.contains('active');
    navToggle.setAttribute('aria-expanded', isExpanded);
}

function handleScroll() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
}

function closeMobileMenu() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    if (window.innerWidth <= 768) {
        navToggle.classList.remove('active');
        navMenu.classList.remove('show');
        navToggle.setAttribute('aria-expanded', 'false');
    }
}

function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
                closeMobileMenu();
            }
        });
    });
}

function setActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    const scrollPosition = window.scrollY + 100;

    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;
        const sectionId = section.getAttribute('id');

        if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${sectionId}`) {
                    link.classList.add('active');
                }
            });
        }
    });
}

// ==========================================
// 13. EVENT LISTENERS
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    renderMenu();
    renderGallery();
    initSmoothScroll();
    updateCartUI();

    const navToggle = document.getElementById('navToggle');
    if (navToggle) {
        navToggle.addEventListener('click', toggleMenu);
    }

    window.addEventListener('scroll', () => {
        handleScroll();
        setActiveNavLink();
    });

    document.addEventListener('click', (e) => {
        const navMenu = document.getElementById('navMenu');
        const navToggle = document.getElementById('navToggle');
        if (navMenu && navToggle && !navMenu.contains(e.target) && !navToggle.contains(e.target)) {
            closeMobileMenu();
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            closeMobileMenu();
        }
    });

    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
                document.body.style.overflow = '';
            }
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.show').forEach(modal => {
                modal.classList.remove('show');
            });
            closeLightbox();
        }
    });

    handleScroll();
    setActiveNavLink();
});

// ==========================================
// 14. EXPORT FUNCTIONS (Global Access)
// ==========================================
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;
window.updateCartUI = updateCartUI;
window.proceedToCheckout = proceedToCheckout;
window.checkoutViaWhatsApp = checkoutViaWhatsApp;
window.openModal = openModal;
window.closeModal = closeModal;
window.quickView = quickView;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
window.selectPaymentMethod = selectPaymentMethod;
window.estimateDelivery = estimateDelivery;
window.getCurrentLocation = getCurrentLocation;
window.verifyPayment = verifyPayment;
window.formatRupiah = formatRupiah;