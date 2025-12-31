// static/script.js (FINAL & FIXED - SINKRONISASI TOTAL)

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. DOM ELEMENTS (ELEMENT PENTING)
    // ----------------------------------------------------------------------
    const searchToggle = document.getElementById('search-toggle');
    const searchPopup = document.getElementById('search-popup');
    const searchInput = document.getElementById('search-input');
    const searchResults = document.getElementById('search-results');
    const allProductCards = document.querySelectorAll('.product-card');

    const cartIconLink = document.getElementById('cart-icon-link');
    // NOTE: Menggunakan ID 'keranjang-dropdown' sesuai HTML Anda
    const cartDropdown = document.getElementById('keranjang-dropdown'); 
    const cartCountElement = document.getElementById('cart-count');
    const cartContent = cartDropdown ? cartDropdown.querySelector('.cart-content') : null;
    
    const addToCartButtons = document.querySelectorAll('.btn-cart');

    // Helper: apakah user sudah login? (disediakan oleh template sebagai boolean)
    function isUserLoggedIn() {
        return !!window.CURRENT_USER;
    }

    // Tampilkan modal login (jika modal tidak ada, fallback langsung ke halaman login)
    function showLoginModal(options = {}) {
        const modalEl = document.getElementById('loginRequiredModal');
        const messageEl = document.getElementById('login-required-message');
        const loginNowBtn = document.getElementById('loginNowBtn');

        const defaultMsg = 'Anda perlu login terlebih dahulu untuk melanjutkan pembelian. Silakan login sekarang.';
        if (messageEl) {
            messageEl.innerText = options.productName ? `Anda perlu login untuk membeli "${options.productName}". Silakan login untuk melanjutkan.` : defaultMsg;
        }

        // If the user attempted to checkout from cart, save pendingOrderItems built from the cart
        if (options.action === 'checkout') {
            if (cartItems.length > 0) {
                const orderItems = cartItems.map(item => {
                    let priceText = item.priceText || `Rp ${formatRupiah(item.price)}`;
                    let imageSrc = item.image || '';
                    const matchingCard = Array.from(document.querySelectorAll('.product-card')).find(c => c.getAttribute('data-name') === item.name);
                    if (matchingCard) {
                        const dataPrice = matchingCard.getAttribute('data-price');
                        const imgEl = matchingCard.querySelector('img');
                        if (dataPrice && dataPrice.trim() !== '') priceText = dataPrice;
                        if (imgEl) imageSrc = imgEl.getAttribute('src') || imgEl.dataset.originalSrc || imageSrc;
                    }
                    return { name: item.name, price: priceText, price_int: item.price, image: imageSrc, quantity: item.quantity };
                });
                localStorage.setItem('pendingOrderItems', JSON.stringify(orderItems));
            }
        }

        if (!modalEl || !loginNowBtn) {
            // fallback: simpan order jika tersedia (untuk buyNow) and redirect
            if (options.action === 'buyNow' && options.orderData) {
                localStorage.setItem('pendingOrderItems', JSON.stringify([options.orderData]));
                window.location.href = '/login?next=/checkout';
            } else if (options.action === 'checkout') {
                // pendingOrderItems already saved above if cart present
            } else {
                window.location.href = '/login?next=' + encodeURIComponent(options.next || window.location.pathname);
            }
            return;
        }

        // Hapus handler lama dan pasang handler baru untuk tombol login
        loginNowBtn.onclick = (e) => {
            e.preventDefault();
            if (options.action === 'buyNow' && options.orderData) {
                localStorage.setItem('pendingOrderItems', JSON.stringify([options.orderData]));
                window.location.href = '/login?next=/checkout';
            } else if (options.action === 'checkout') {
                // pendingOrderItems already saved earlier for checkout
                window.location.href = '/login?next=/checkout';
            } else {
                window.location.href = '/login?next=' + encodeURIComponent(options.next || window.location.pathname);
            }
        };

        const bsModal = new bootstrap.Modal(modalEl);
        bsModal.show();
    }

    // Export helper so other inline scripts (mis. product detail) dapat memanggilnya
    window.showLoginModal = showLoginModal;
    window.isUserLoggedIn = isUserLoggedIn;


    // ----------------------------------------------------------------------
    // 2. FUNGSIONALITAS SEARCH (CARI)
    // ----------------------------------------------------------------------

    // Toggle Tampilan Pop-up Search
    searchToggle.addEventListener('click', (e) => {
        e.preventDefault();
        searchPopup.classList.toggle('active');
        cartDropdown.classList.remove('active'); // Pastikan keranjang tertutup
        if (searchPopup.classList.contains('active')) {
            searchInput.focus();
        } else {
            // Bersihkan hasil saat ditutup
            searchResults.innerHTML = ''; 
            searchInput.value = '';
            // Tampilkan kembali semua produk saat search ditutup
            allProductCards.forEach(card => card.style.display = 'block');
        }
    });

    // Filter Produk Saat Mengetik
    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase().trim();
        let resultCount = 0;

        allProductCards.forEach(card => {
            const productName = card.getAttribute('data-name').toLowerCase();
            if (productName.includes(query) || query === '') {
                card.style.display = 'block';
                resultCount++;
            } else {
                card.style.display = 'none';
            }
        });

        // Tampilkan hasil pencarian di pop-up
        if (query.length > 0) {
            searchResults.innerHTML = `Ditemukan **${resultCount}** hasil untuk "${searchInput.value}"`;
        } else {
            searchResults.innerHTML = '';
        }
    });

    // ----------------------------------------------------------------------
    // 3. FUNGSIONALITAS KERANJANG (CART)
    // ----------------------------------------------------------------------
    let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];

    // Fungsi untuk mengupdate tampilan dropdown keranjang
    function renderCart() {
        if (!cartContent) return;

        // 1. Update Badge Count
        const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        cartCountElement.textContent = totalItems;
        if (totalItems > 0) {
            cartCountElement.classList.remove('hidden-badge');
        } else {
            cartCountElement.classList.add('hidden-badge');
        }

        // 2. Render List Item
        if (cartItems.length === 0) {
            cartContent.innerHTML = `
                <p class="text-muted">Keranjang Anda masih kosong.</p>
                <button class="btn btn-sm btn-primary-mount mt-2" onclick="document.getElementById('cart-dropdown').classList.remove('active'); document.getElementById('produk').scrollIntoView();">Mulai Belanja</button>
            `;
            return;
        }

        let html = '<div id="cart-item-list">';
        let totalHarga = 0;

        cartItems.forEach((item, index) => {
            const itemTotal = item.price * item.quantity;
            totalHarga += itemTotal;
            html += `
                <div class="cart-item-row" data-index="${index}">
                    <div class="item-details me-3">
                        <span class="fw-semibold">${item.name}</span>
                        <div class="text-muted small">${item.quantity} x Rp ${formatRupiah(item.price)}</div>
                    </div>
                    <div class="d-flex align-items-center">
                        <span class="fw-bold me-2">Rp ${formatRupiah(itemTotal)}</span>
                        <button class="btn-remove-item" data-index="${index}" title="Hapus"><i class="bi bi-x-circle-fill"></i></button>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        

        // 3. Render Summary dan Tombol Checkout
        html += `
            <div id="cart-summary" class="d-flex justify-content-between align-items-center mt-3 pt-3">
                <span class="fw-bold">Total:</span>
                <span class="text-success-mount fw-bolder">Rp ${formatRupiah(totalHarga)}</span>
            </div>
            <button class="btn btn-sm btn-primary-mount w-100 mt-3" id="checkout-cart-btn">Checkout (${cartItems.length} Item)</button>
        `;
        cartContent.innerHTML = html;

        // Pasang event listener untuk tombol hapus
        document.querySelectorAll('.btn-remove-item').forEach(button => {
            button.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.getAttribute('data-index'));
                removeItemFromCart(index);
            });
        });

        // Pasang listener untuk tombol Checkout di dropdown keranjang agar memaksa login
        const checkoutCartBtn = document.getElementById('checkout-cart-btn');
        if (checkoutCartBtn) {
            checkoutCartBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (!isUserLoggedIn()) {
                    showLoginModal({ action: 'checkout', next: '/checkout' });
                    return;
                }

                // Build pendingOrderItems array from cart items
                if (cartItems.length > 0) {
                    const orderItems = cartItems.map(item => {
                        let priceText = item.priceText || `Rp ${formatRupiah(item.price)}`;
                        let imageSrc = item.image || '';
                        const matchingCard = Array.from(document.querySelectorAll('.product-card')).find(c => c.getAttribute('data-name') === item.name);
                        if (matchingCard) {
                            const dataPrice = matchingCard.getAttribute('data-price');
                            const imgEl = matchingCard.querySelector('img');
                            if (dataPrice && dataPrice.trim() !== '') priceText = dataPrice;
                            if (imgEl) imageSrc = imgEl.getAttribute('src') || imgEl.dataset.originalSrc || imageSrc;
                        }
                        return {
                            name: item.name,
                            price: priceText,
                            price_int: item.price,
                            image: imageSrc,
                            quantity: item.quantity
                        };
                    });
                    localStorage.setItem('pendingOrderItems', JSON.stringify(orderItems));
                }

                // Jika sudah login dan pendingOrder dibuat, arahkan ke halaman checkout
                window.location.href = '/checkout';
            });
        }
    }

    // Fungsi Tambah Item ke Keranjang
    function addItemToCart(name, price, meta = {}) {
        const existingItem = cartItems.find(item => item.name === name);

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cartItems.push({
                name,
                price,
                quantity: 1,
                image: meta.image || '',
                priceText: meta.priceText || `Rp ${formatRupiah(price)}`
            });
        }
        localStorage.setItem('cartItems', JSON.stringify(cartItems));
        renderCart();
        // Buka dropdown keranjang agar pengguna melihat perubahan
        if (cartDropdown) cartDropdown.classList.add('active');
        showNotification(`${name} ditambahkan ke keranjang!`, 'success');
    }

    // Export helpers so inline templates (detail page) can call them
    window.addItemToCart = addItemToCart;
    window.renderCart = renderCart;

    // Fungsi Hapus Item dari Keranjang
    function removeItemFromCart(index) {
        if (index >= 0 && index < cartItems.length) {
            const removedItem = cartItems[index];
            cartItems.splice(index, 1);
            localStorage.setItem('cartItems', JSON.stringify(cartItems));
            renderCart();
            showNotification(`${removedItem.name} dihapus dari keranjang.`, 'warning');
        }
    }

    // Fungsi Reset Keranjang (dipanggil saat checkout berhasil)
    function clearCart() {
        cartItems = [];
        localStorage.removeItem('cartItems');
        renderCart();
    }
    
    // Tombol Toggle Tampilan Dropdown Keranjang
    cartIconLink.addEventListener('click', (e) => {
        e.preventDefault();
        // NOTE: Menggunakan cartDropdown yang sudah disesuaikan ID-nya
        cartDropdown.classList.toggle('active'); 
        searchPopup.classList.remove('active'); // Pastikan search tertutup
        if (cartDropdown.classList.contains('active')) {
            renderCart();
        }
    });

    // Event Listener untuk Tombol 'Tambah Keranjang'
    addToCartButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            // Pastikan klik tombol tidak menerus ke handler klik kartu yang melakukan navigasi
            e.stopPropagation();
            e.preventDefault();
            const card = e.currentTarget.closest('.product-card');
            const name = card.getAttribute('data-name');
            const priceRaw = card.getAttribute('data-price') || '';
            const price = parseInt(priceRaw.replace(/[^0-9]/g, '')) || 0;
            const imageEl = card.querySelector('img');
            const imageSrc = imageEl ? (imageEl.getAttribute('src') || imageEl.dataset.originalSrc || '') : '';
            const priceText = card.getAttribute('data-price') || `Rp ${formatRupiah(price)}`;

            if (!isUserLoggedIn()) {
                // Tampilkan modal login dan arahkan ke halaman login jika user setuju
                showLoginModal({ action: 'addToCart', next: window.location.pathname, productName: name });
                return;
            }

            addItemToCart(name, price, { image: imageSrc, priceText: priceText });
        });
    });
// static/script.js (Tambahkan di bagian 3: FUNGSIONALITAS KERANJANG)

// ... kode Event Listener untuk addToCartButtons (.btn-cart) ...

// Event Listener BARU untuk Tombol 'Beli Sekarang' (.btn-buy)
const buyNowButtons = document.querySelectorAll('.btn-buy');

buyNowButtons.forEach(button => {
    button.addEventListener('click', (e) => {
        // Pastikan klik tombol tidak memicu navigasi kartu
        e.stopPropagation();
        e.preventDefault();
        // Untuk tombol Beli Sekarang pada kartu produk: arahkan langsung ke halaman checkout
        const card = e.currentTarget.closest('.product-card');
        const name = card.getAttribute('data-name');
        const priceText = card.getAttribute('data-price') || '';
        const imgEl = card.querySelector('img');
        const image = imgEl ? (imgEl.getAttribute('src') || imgEl.dataset.originalSrc || '') : '';
        const qty = 1;

        const orderData = {
            name: name,
            price: priceText,
            image: image,
            quantity: qty,
            total: parseInt(priceText.replace(/[^0-9]/g, '')) * qty
        };

        if (!isUserLoggedIn()) {
            // Jika belum login, simpan order sementara dan arahkan user untuk login via modal
            showLoginModal({ action: 'buyNow', productName: name, orderData: orderData });
            return;
        }

        // Save as pendingOrderItems array so checkout supports multi-item orders
        const itemForOrder = Object.assign({}, orderData, { price_int: parseInt(orderData.price.replace(/[^0-9]/g, '')) || 0 });
        localStorage.setItem('pendingOrderItems', JSON.stringify([itemForOrder]));
        // Arahkan ke route Flask /checkout untuk pembayaran cepat
        window.location.href = '/checkout';
    });
});
    // Event Listener untuk Tombol 'Checkout' di Modal
    const cartCheckoutModal = document.getElementById('cartCheckoutModal');
    if (cartCheckoutModal) {
        cartCheckoutModal.addEventListener('show.bs.modal', function () {
            const countElement = document.getElementById('cartItemCount');
            const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
            if(countElement) {
                countElement.textContent = totalItems;
            }
            // Jangan kosongkan keranjang di sini — hanya kosongkan setelah pembayaran berhasil.
        });
    }

    // ----------------------------------------------------------------------
    // 4. FUNGSIONALITAS UMUM (Sudah ada di kode lama Anda)
    // ----------------------------------------------------------------------

    // Fungsi Format Rupiah
    function formatRupiah(angka) {
        return angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    
    // Fungsi Tampilkan Notifikasi (bisa disesuaikan dengan Toast Bootstrap)
    function showNotification(message, type) {
        console.log(`[Notifikasi ${type.toUpperCase()}]: ${message}`);
        // Jika notifikasi sukses, tampilkan toast agar user melihatnya
        if (type === 'success') {
            showFlashToast(message);
        }
    }

    // Show a Bootstrap toast for flash messages
    function showFlashToast(message, title) {
        const toastEl = document.getElementById('flashToast');
        if (!toastEl) return;
        const toastBody = toastEl.querySelector('.toast-body');
        if (toastBody) toastBody.innerText = message;
        const toast = new bootstrap.Toast(toastEl, { delay: 4000 });
        toast.show();
    }

    // Export notification helpers for inline page scripts
    window.showNotification = showNotification;
    window.showFlashToast = showFlashToast;


    // ----------------------------------------------------------------------
    // 5. ANIMASI (Scroll Reveal & Image Swap)
    // ----------------------------------------------------------------------

    // Scroll Reveal (Tetap menggunakan kode yang sudah ada)
    const hiddenElements = document.querySelectorAll('.hidden-element');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    hiddenElements.forEach(el => observer.observe(el));


    // Image Swap (safeguarded: hanya ganti jika hover-src tersedia)
    window.swapImage = function(imgElement, isHover) {
        const hoverSrc = imgElement.getAttribute('data-hover-src');
        const originalSrc = imgElement.getAttribute('data-original-src') || imgElement.src;
        if (isHover) {
            if (hoverSrc && hoverSrc !== '') {
                imgElement.src = hoverSrc;
            }
        } else {
            imgElement.src = originalSrc;
        }
    }
    
    // Carousel Produk (Tetap menggunakan kode yang sudah ada)
    const scrollWrapper = document.querySelector('.product-scroll-wrapper');
    const scrollContent = document.querySelector('.product-scroll-content');
    
    window.scrollProducts = function(direction) {
        const scrollAmount = 300; // Jarak scroll per klik
        scrollWrapper.scrollBy({
            left: direction * scrollAmount,
            behavior: 'smooth'
        });
    }

    // Inisialisasi Keranjang saat halaman dimuat
    renderCart();

    // Tampilkan flash message login jika ada (dikirim dari server via get_flashed_messages)
    if (window.FLASH_MESSAGES && Array.isArray(window.FLASH_MESSAGES)) {
        window.FLASH_MESSAGES.forEach(function(item){
            const category = item[0];
            const msg = item[1];
            // Hanya tangani pesan sukses yang terkait login (case-insensitive)
            if (category === 'success' && /login/i.test(msg)) {
                showFlashToast(msg);
            }
        });
        // Clear to prevent duplicate shows on further interactions
        window.FLASH_MESSAGES = [];
    }
});

// Tutup pop-up/dropdown saat klik di luar
document.addEventListener('click', (e) => {
    const searchPopup = document.getElementById('search-popup');
    const cartDropdown = document.getElementById('keranjang-dropdown');
    const searchToggle = document.getElementById('search-toggle');
    const cartIconLink = document.getElementById('cart-icon-link');

    const isClickInsideSearch = searchPopup.contains(e.target) || searchToggle.contains(e.target);
    const isClickInsideCart = cartDropdown.contains(e.target) || cartIconLink.contains(e.target);
    const isProductCard = e.target.closest('.product-card');

    if (searchPopup && !isClickInsideSearch) {
        searchPopup.classList.remove('active');
    }

    // Jika yang diklik bukan ikon keranjang, bukan dropdown, dan bukan tombol tambah/hapus keranjang
    if (cartDropdown && !isClickInsideCart && !e.target.closest('.btn-cart') && !e.target.closest('.btn-remove-item') && !isProductCard) {
        cartDropdown.classList.remove('active');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // Cari semua kartu produk
    const productCards = document.querySelectorAll('.product-card');

// CARI BAGIAN INI DI script.js KAMU DAN GANTI:
productCards.forEach(card => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
        const name = card.getAttribute('data-name');
        const price = card.getAttribute('data-price');
        const desc = card.getAttribute('data-desc');
        const imgEl = card.querySelector('img');
        const image = imgEl ? (imgEl.getAttribute('src') || imgEl.dataset.originalSrc || '') : '';

        // Jika elemen memiliki atribut data-images (daftar gambar), pakai itu.
        // Jika tidak ada, fallback ke satu gambar yang ada di tag <img>.
        const dataImagesAttr = imgEl ? (imgEl.getAttribute('data-images') || imgEl.dataset.images) : null;
        let imagesArray = [];
        if (dataImagesAttr) {
            imagesArray = dataImagesAttr.split(',').map(s => s.trim()).filter(Boolean);
        } else if (image) {
            imagesArray = [image];
        }

        const productData = {
            name: name,
            price: price,
            description: desc,
            image: image,
            images: imagesArray
        };
        // fallback storage in case user navigates directly — but primary navigation uses server route
        localStorage.setItem('selectedProduct', JSON.stringify(productData));
        const slugAttr = card.getAttribute('data-slug');
        const slug = slugAttr ? slugAttr : name.replace(/\s+/g, '-').toLowerCase();
        window.location.href = `/product/${slug}`;
    });
});
});

document.addEventListener('DOMContentLoaded', () => {
    // 1. Ambil data produk yang diklik dari LocalStorage
    const productData = JSON.parse(localStorage.getItem('selectedProduct'));
    
    // 2. Simulasi Database Stok (Idealnya ini ditarik dari API/Database asli)
    const databaseStock = {
        "Tenda Outdoor": 15,
        "Sepatu Trekking Anti Selip": 8,
        "Ransel Gunung Eksplorer 60L": 5,
        "Kompor Portable": 20,
        "Jaket Outdoor": 12,
        "Botol Minum 1L": 50
    };

    if (productData) {
        // Isi data ke UI
        document.getElementById('detail-image').src = productData.image;
        document.getElementById('detail-name').innerText = productData.name;
        document.getElementById('detail-price').innerText = productData.price;
        document.getElementById('detail-description').innerText = productData.description;

        // Ambil stok berdasarkan nama produk
        const currentStock = databaseStock[productData.name] || 0;
        const stockElement = document.getElementById('detail-stock');
        const quantityInput = document.getElementById('quantity');
        
        stockElement.innerText = currentStock;

        // Logika jika stok habis
        if (currentStock <= 0) {
            stockElement.innerText = "Habis Terjual";
            stockElement.classList.replace('text-dark', 'text-danger');
            document.querySelector('.btn-primary-mount').disabled = true;
            document.querySelector('.btn-primary-mount').innerText = "Stok Kosong";
        }

        // Validasi input jumlah agar tidak melebihi stok
        quantityInput.addEventListener('change', () => {
            if (parseInt(quantityInput.value) > currentStock) {
                alert("Jumlah melebihi stok yang tersedia!");
                quantityInput.value = currentStock;
            }
        });
    }
});


// static/script.js (Tambahkan di bagian akhir file)

// ... kode sebelumnya ...

// ----------------------------------------------------------------------
// 6. FUNGSIONALITAS NAVIGASI (SMOOTH SCROLL) 🚀
// ----------------------------------------------------------------------

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        // Cek jika link mengarah ke section di halaman yang sama
        if (this.hash !== "" && document.querySelector(this.hash)) {
            e.preventDefault();

            // Gulir ke elemen target
            document.querySelector(this.hash).scrollIntoView({
                behavior: 'smooth'
            });

            // Opsional: Tutup navbar (untuk mobile/toggle)
            const navbarToggler = document.querySelector('.navbar-toggler');
            const navbarCollapse = document.getElementById('navbarNav');
            if (navbarToggler && navbarCollapse.classList.contains('show')) {
                const bsCollapse = new bootstrap.Collapse(navbarCollapse, {
                    toggle: false
                });
                bsCollapse.hide();
            }
        }
    });
});

// Tutup pop-up/dropdown saat klik di luar
// ... kode penutup pop-up yang sudah ada ...

// Ganti bagian akhir script.js yang menangani pengisian carousel detail produk
const productDataDetail = JSON.parse(localStorage.getItem('selectedProduct'));

if (productDataDetail && document.getElementById('carousel-inner-images')) {
    const carouselInner = document.getElementById('carousel-inner-images');
    const carouselIndicators = document.querySelector('#productCarousel .carousel-indicators');

    // Menggunakan Array images atau fallback ke satu gambar utama
    const images = productDataDetail.images || [productDataDetail.image];

    // Bersihkan isi lama agar tidak menumpuk
    carouselInner.innerHTML = '';
    if(carouselIndicators) carouselIndicators.innerHTML = '';

    images.forEach((imgSrc, index) => {
        const activeClass = index === 0 ? 'active' : '';

        // 1. Tambah ke Carousel (Gambar Besar)
        carouselInner.innerHTML += `
            <div class="carousel-item ${activeClass}">
                <img src="${imgSrc}" class="d-block w-100" style="height: 450px; object-fit: contain;" alt="Slide ${index}">
            </div>
        `;

        // 2. Tambah Indikator Titik (Opsional, pengganti kotak kecil)
        if(carouselIndicators) {
            carouselIndicators.innerHTML += `
                <button type="button" data-bs-target="#productCarousel" data-bs-slide-to="${index}" class="${activeClass}"></button>
            `;
        }
        
        // KODE THUMBNAIL SUDAH DIHAPUS TOTAL AGAR TIDAK ERROR
    });
}