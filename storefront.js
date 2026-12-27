/* MARIO storefront for the existing classic-script application.
 * Load after the store core and before motion.js. Register updated view callbacks
 * before the core's DOMContentLoaded listener runs. Store configuration and
 * checkout, payment, account and network handlers remain in the existing core.
 */
(() => {
    'use strict';
    i18n.ar.cart_title = 'سلة التسوق';
    i18n.en.cart_title = 'Shopping bag';
    i18n.ar.order_success_title = 'تم تسجيل طلبك للمراجعة!';
    i18n.en.order_success_title = 'Order received for review!';
    i18n.ar.auth_modal_sub = 'سجّل الدخول بالبريد الإلكتروني وكلمة المرور لحساب المالك.';
    i18n.en.auth_modal_sub = 'Sign in with the owner account email and password.';
    let bottleNumber = 0;

    function applyCustomTexts() {
        document.documentElement.style.setProperty('--primary-gold', savedThemeColor);

        if (currentLang === 'ar') {
            const lockedMap = {
                'nav-brand-logo': LOCKED_BRAND.brandLogo,
                'hero-tag-display': LOCKED_BRAND.heroTag,
                'hero-title-display': LOCKED_BRAND.heroTitle,
                'hero-cta-display': LOCKED_BRAND.heroCta,
                'collection-title-display': LOCKED_BRAND.collectionTitle,
                'footer-sub-display': LOCKED_BRAND.footerSub
            };
            Object.entries(lockedMap).forEach(([id, val]) => {
                const el = document.getElementById(id);
                if (id === 'hero-title-display') setSignatureTitle(val);
                else if (el) el.innerText = val;
            });

            const heroSubEl = document.getElementById('hero-sub-display');
            if (heroSubEl) heroSubEl.innerText = defaultTexts.heroSub;
        } else {
            const navLogo = document.getElementById('nav-brand-logo');
            if (navLogo) navLogo.innerText = LOCKED_BRAND.brandLogo;
            const footerSub = document.getElementById('footer-sub-display');
            if (footerSub) footerSub.innerText = LOCKED_BRAND.footerSub;
        }

        const upsellNameEl = document.getElementById('upsell-name');
        const upsellPriceEl = document.getElementById('upsell-price-display');
        if (upsellNameEl) upsellNameEl.innerText = defaultTexts.upsellName;
        if (upsellPriceEl) upsellPriceEl.innerText = `${defaultTexts.upsellPrice} EGP`;
    }

    function renderBottleSvg(product, sizeClass = 'w-32 h-40') {
        const uid = 'mario-' + (++bottleNumber);
        const palettes = {
            men: { glassA: '#26211A', glassB: '#49371A', liquidA: '#D4AF37', liquidB: '#6E4711' },
            women: { glassA: '#2B1821', glassB: '#592638', liquidA: '#F4A3B8', liquidB: '#7E2440' },
            unisex: { glassA: '#1B1B22', glassB: '#33333F', liquidA: '#E7C873', liquidB: '#5B4516' }
        };
        const pal = palettes[product.category] || palettes.unisex;

        return `
            <svg viewBox="0 0 180 240" class="${sizeClass} drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)] group-hover:scale-105 transition duration-500" aria-hidden="true">
                <defs>
                    <linearGradient id="gCap-${uid}" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#FFF2B2"/>
                        <stop offset="50%" stop-color="#D4AF37"/>
                        <stop offset="100%" stop-color="#8A6612"/>
                    </linearGradient>
                    <linearGradient id="gGlass-${uid}" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="${pal.glassA}" stop-opacity="0.96"/>
                        <stop offset="35%" stop-color="${pal.glassB}" stop-opacity="0.72"/>
                        <stop offset="100%" stop-color="#0C0C10" stop-opacity="0.98"/>
                    </linearGradient>
                    <linearGradient id="gLiq-${uid}" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${pal.liquidA}" stop-opacity="0.48"/>
                        <stop offset="100%" stop-color="${pal.liquidB}" stop-opacity="0.82"/>
                    </linearGradient>
                </defs>
                <rect x="68" y="14" width="44" height="34" rx="4" fill="url(#gCap-${uid})"/>
                <rect x="76" y="48" width="28" height="11" rx="2" fill="#18181D" stroke="url(#gCap-${uid})" stroke-width="1.3"/>
                <path d="M46 76 C46 62 64 59 90 59 C116 59 134 62 134 76 L140 202 C141 213 132 222 120 222 L60 222 C48 222 39 213 40 202 Z" fill="url(#gGlass-${uid})" stroke="url(#gCap-${uid})" stroke-width="1.5"/>
                <path d="M46 98 L134 98 L138 198 C138 208 130 215 120 215 L60 215 C50 215 42 208 42 198 Z" fill="url(#gLiq-${uid})"/>
                <path d="M53 82 L56 198" stroke="rgba(255,255,255,0.22)" stroke-width="3" stroke-linecap="round"/>
                <rect x="58" y="110" width="64" height="68" rx="5" fill="#0B0B0F" stroke="url(#gCap-${uid})" stroke-width="1.2"/>
                <text x="90" y="140" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="bold" letter-spacing="2.2" fill="url(#gCap-${uid})">${escapeHtml(LOCKED_BRAND.brandLogo)}</text>
                <line x1="72" y1="148" x2="108" y2="148" stroke="rgba(212,175,55,0.45)" stroke-width="0.7"/>
                <text x="90" y="162" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#A1A1AA">${escapeHtml(product.size || '50ml')}</text>
            </svg>
        `;
    }

    function renderFragranceArt(product, name) {
        const swatches = {
            '1795270536553': 'pepper', '1795271862476': 'mint',
            '1795272486355': 'rose', '1795297754689': 'citrus'
        };
        const swatch = swatches[String(product.id)];
        const fallback = swatch
            ? `<span class="scent-photo ${swatch}" aria-hidden="true"></span>`
            : `<span class="scent-vector" aria-hidden="true">${renderBottleSvg(product, 'flacon')}</span>`;
        if (!hasValidImage(product)) return fallback;
        return `<img class="owner-photo" loading="lazy" decoding="async" alt="${escapeHtml(name)}" src="${escapeHtml(product.image)}">`;
    }

    function setSignatureTitle(title) {
        const el = document.getElementById('hero-title-display');
        if (!el || (el.querySelector('bdi') && el.textContent.trim() === title)) return;
        const split = title.indexOf(currentLang === 'ar' ? ' العطري' : ' Scent');
        if (split < 0 || !title.endsWith('MARIO')) {
            el.textContent = title;
            return;
        }
        el.innerHTML = `<span>${escapeHtml(title.substring(0,split))}</span> <span>${escapeHtml(title.slice(split + 1,-5))}<bdi dir="ltr">MARIO</bdi></span>`;
    }

    function resetCatalog() {
        document.getElementById('product-search-input').value = '';
        document.getElementById('product-sort-select').value = 'featured';
        filterProducts('all');
        document.getElementById('product-search-input').focus({preventScroll:true});
    }

    function renderProducts(filter = currentFilter) {
        currentFilter = filter;
        const grid = document.getElementById('products-grid');
        if (!grid) return;
        grid.innerHTML = '';

        const searchInput = document.getElementById('product-search-input');
        const sortSelect = document.getElementById('product-sort-select');
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const sortMode = sortSelect ? sortSelect.value : 'featured';

        let list = filter === 'all' ? [...products] : products.filter(p => p.category === filter);

        if (query) {
            list = list.filter(p =>
                (p.name_ar || '').toLowerCase().includes(query) ||
                (p.name_en || '').toLowerCase().includes(query) ||
                (p.notes_ar || '').toLowerCase().includes(query) ||
                (p.notes_en || '').toLowerCase().includes(query)
            );
        }

        if (sortMode === 'price_asc') {
            list.sort((a, b) => Number(a.price) - Number(b.price));
        } else if (sortMode === 'price_desc') {
            list.sort((a, b) => Number(b.price) - Number(a.price));
        }

        const countBadge = document.getElementById('products-count-badge');
        if (countBadge) {
            countBadge.innerText = currentLang === 'ar' ? `${list.length} عطر` : `${list.length} Scents`;
        }

        if (!list.length) {
            grid.innerHTML = `<div class="no-results" role="status">
                <svg class="ic" aria-hidden="true"><use href="#i-search"/></svg>
                <p>${currentLang === 'ar' ? 'لا توجد عطور مطابقة حاليًا.' : 'No fragrances match these filters.'}</p>
                <button type="button" onclick="resetCatalog()">${currentLang === 'ar' ? 'عرض كل العطور' : 'Show all fragrances'}</button>
            </div>`;
            return;
        }

        list.forEach((product, idx) => {
            const ar = currentLang === 'ar';
            const name = ar ? product.name_ar : (product.name_en || product.name_ar);
            const altName = ar ? (product.name_en || '') : (product.name_ar || '');
            const notes = ar ? product.notes_ar : (product.notes_en || product.notes_ar);
            const available = Number(product.stock) > 0;
            const btnText = available ? i18n[currentLang].add_to_cart : i18n[currentLang].out_of_stock;
            const remaining = Number(product.stock);
            const stockLabel = !available ? (ar ? 'نفد المخزون' : 'Sold out')
                : remaining <= 3 ? (ar ? `متبقي ${remaining}` : `${remaining} left`) : '';
            const detail = i18n[currentLang].details_btn;
            const card = document.createElement('article');
            card.className = 'scent-card luxury-card';
            card.dataset.product = product.id;
            card.dataset.reveal = '';
            card.style.setProperty('--order', idx % 4);
            card.innerHTML = `
                <button type="button" class="scent-visual" aria-haspopup="dialog" aria-label="${escapeHtml(detail)} — ${escapeHtml(name)}">
                    <span class="scent-art">${renderFragranceArt(product, name)}</span>
                    <span class="scent-type">${escapeHtml(getCategoryLabel(product.category))}</span>
                    ${stockLabel ? `<span class="availability ${available ? 'low' : 'empty'}">${escapeHtml(stockLabel)}</span>` : ''}
                    <span class="peek"><svg class="ic" aria-hidden="true"><use href="#i-eye"/></svg>${escapeHtml(detail)}</span>
                </button>
                <div class="scent-info">
                    <h3><button type="button" class="scent-title" aria-haspopup="dialog">${escapeHtml(name)}</button></h3>
                    ${altName && altName !== name ? `<p class="other-name"><bdi>${escapeHtml(altName)}</bdi></p>` : ''}
                    <p class="notes line-clamp-2">${escapeHtml(notes)}</p>
                    <div class="scent-meta"><bdi class="price" dir="ltr">${Number(product.price)} <small>EGP</small></bdi><bdi class="volume">${escapeHtml(product.size || '50ml')}</bdi></div>
                    <div class="scent-actions">
                        <button type="button" class="add-scent btn-luxury magnetic" ${available ? '' : 'disabled'}>
                          <svg class="ic" aria-hidden="true"><use href="#i-bag"/></svg>${escapeHtml(btnText)}
                        </button>
                        <button type="button" class="info-btn" title="${escapeHtml(detail)}" aria-label="${escapeHtml(detail)} — ${escapeHtml(name)}" aria-haspopup="dialog">
                          <svg class="ic" aria-hidden="true"><use href="#i-eye"/></svg>
                        </button>
                    </div>
                </div>`;
            card.querySelectorAll('.scent-visual, .scent-title, .info-btn').forEach(b => {
                b.addEventListener('click', () => openProductDetail(product.id));
            });
            card.querySelector('.add-scent').addEventListener('click', () => addToCart(product.id));
            grid.appendChild(card);
        });
    }

    function filterProducts(cat) {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.filter === cat));
            btn.classList.remove('gold-bg', 'text-black', 'font-semibold', 'border-[#D4AF37]');
            btn.classList.add('border-white/15', 'bg-white/[0.03]');
            if (btn.dataset.filter === cat) {
                btn.classList.remove('border-white/15', 'bg-white/[0.03]');
                btn.classList.add('gold-bg', 'text-black', 'font-semibold', 'border-[#D4AF37]');
            }
        });
        renderProducts(cat);
    }

    function openProductDetail(id) {
        const product = findProductById(id);
        if (!product) return;

        const modal = document.getElementById('product-detail-modal');
        const body = document.getElementById('product-detail-body');
        if (!modal || !body) return;

        const name = currentLang === 'ar' ? product.name_ar : (product.name_en || product.name_ar);
        const notesText = currentLang === 'ar' ? product.notes_ar : (product.notes_en || product.notes_ar);
        const parsed = parseFragranceNotes(notesText);


        const visualHtml = `<div class="detail-image">${renderFragranceArt(product,name)}</div>`;

        const labels = currentLang === 'ar'
            ? { top: 'الافتتاحية (Top Notes)', heart: 'قلب العطر (Heart Notes)', base: 'القاعدة (Base Notes)', sillage: 'الفوحان', longevity: 'الثبات', stock: 'المتاح بالمخزون' }
            : { top: 'Top Notes', heart: 'Heart Notes', base: 'Base Notes', sillage: 'Sillage', longevity: 'Longevity', stock: 'In Stock' };

        body.innerHTML = `
            <div class="detail-art md:col-span-5 bg-gradient-to-b ${escapeHtml(product.color || 'from-zinc-900 to-black')} flex items-center justify-center relative border-b md:border-b-0 md:border-l border-white/10">
                ${visualHtml}
                <span class="absolute top-4 right-4 text-[11px] bg-black/75 px-3 py-1 rounded-full text-zinc-200 border border-white/15">
                    ${escapeHtml(getCategoryLabel(product.category))} • ${escapeHtml(product.size || '50ml')}
                </span>
            </div>
            <div class="md:col-span-7 p-6 md:p-8 flex flex-col justify-between space-y-5">
                <div>
                    <div class="flex items-start justify-between gap-3 mb-2">
                        <div>
                            <h3 id="detail-name" class="text-2xl font-extrabold text-white">${escapeHtml(name)}</h3>
                            <p class="text-xs text-zinc-500 mt-0.5">${escapeHtml(labels.stock)}: <span class="${product.stock > 0 ? 'text-emerald-400' : 'text-red-400'} font-bold">${product.stock}</span></p>
                        </div>
                        <span class="text-2xl font-extrabold gold-text whitespace-nowrap">${Number(product.price)} EGP</span>
                    </div>

                    <!-- Olfactory Pyramid -->
                    <div class="mt-5 space-y-2.5">
                        <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                            <p class="text-[11px] gold-text font-bold mb-0.5">${escapeHtml(labels.top)}</p>
                            <p class="text-xs text-zinc-200">${escapeHtml(parsed.top)}</p>
                        </div>
                        ${parsed.heart ? `
                        <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                            <p class="text-[11px] gold-text font-bold mb-0.5">${escapeHtml(labels.heart)}</p>
                            <p class="text-xs text-zinc-200">${escapeHtml(parsed.heart)}</p>
                        </div>` : ''}
                        ${parsed.base ? `
                        <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                            <p class="text-[11px] gold-text font-bold mb-0.5">${escapeHtml(labels.base)}</p>
                            <p class="text-xs text-zinc-200">${escapeHtml(parsed.base)}</p>
                        </div>` : ''}
                    </div>

                    <!-- Performance Bars -->
                    <div class="grid grid-cols-2 gap-3 mt-4">
                        <div>
                            <div class="flex justify-between text-[11px] text-zinc-400 mb-1"><span>${escapeHtml(labels.longevity)}</span><span class="gold-text font-semibold">95%</span></div>
                            <div class="h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full gold-bg w-[95%] rounded-full"></div></div>
                        </div>
                        <div>
                            <div class="flex justify-between text-[11px] text-zinc-400 mb-1"><span>${escapeHtml(labels.sillage)}</span><span class="gold-text font-semibold">90%</span></div>
                            <div class="h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full gold-bg w-[90%] rounded-full"></div></div>
                        </div>
                    </div>
                </div>

                <button id="detail-buy" type="button" ${product.stock === 0 ? 'disabled' : ''}
                    class="btn-luxury w-full py-3.5 rounded-xl font-bold text-sm transition ${product.stock > 0 ? 'gold-bg text-black' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'}">
                    ${escapeHtml(product.stock > 0 ? i18n[currentLang].add_to_cart : i18n[currentLang].out_of_stock)}
                </button>
            </div>
        `;

        body.querySelector('#detail-buy').addEventListener('click', () => {
            addToCart(product.id);
            closeProductDetail();
        });
        modal.dataset.product = product.id;
        modal.classList.remove('hidden');
    }

    function saveAndRenderCart() {
        localStorage.setItem('mario_cart', JSON.stringify(cart));
        const countEl = document.getElementById('cart-count');
        const itemsEl = document.getElementById('cart-items');
        const totalEl = document.getElementById('cart-total');
        const upsellBox = document.getElementById('smart-upsell');

        const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
        const totalPrice = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

        if (countEl) countEl.innerText = totalQty;
        if (totalEl) totalEl.innerText = `${totalPrice} EGP`;

        if (upsellBox) {
            if (cart.length > 0 && !cart.some(i => i.id === 999)) {
                upsellBox.classList.remove('hidden');
            } else {
                upsellBox.classList.add('hidden');
            }
        }

        if (!itemsEl) return;
        if (cart.length === 0) {
            itemsEl.innerHTML = `<p class="text-zinc-500 text-sm text-center py-8">${currentLang === 'ar' ? 'السلة فارغة حالياً — اختر عطرك المفضل!' : 'Your cart is empty — pick your signature scent!'}</p>`;
            return;
        }

        itemsEl.innerHTML = cart.map(item => `
            <div class="cart-row flex justify-between items-center bg-black/50 p-3.5 rounded-2xl border border-white/10 gap-3" data-cart-id="${escapeHtml(String(item.id))}">
                <div class="min-w-0">
                    <p class="text-sm font-bold text-white truncate">${escapeHtml(currentLang === 'ar' ? item.name_ar : item.name_en)}</p>
                    <p class="text-xs gold-text font-semibold mt-0.5">${Number(item.price) * item.qty} EGP <span class="text-zinc-500 font-normal">(${Number(item.price)} × ${item.qty})</span></p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <div class="flex items-center bg-white/5 border border-white/10 rounded-lg overflow-hidden">
                        <button type="button" aria-label="${currentLang === 'ar' ? 'تقليل الكمية' : 'Decrease quantity'}" onclick="updateCartQty('${escapeHtml(String(item.id))}', -1)" class="px-2.5 py-1 text-xs hover:bg-white/10 text-zinc-200">-</button>
                        <span class="px-2 text-xs font-bold text-white">${item.qty}</span>
                        <button type="button" aria-label="${currentLang === 'ar' ? 'زيادة الكمية' : 'Increase quantity'}" onclick="updateCartQty('${escapeHtml(String(item.id))}', 1)" class="px-2.5 py-1 text-xs hover:bg-white/10 text-zinc-200">+</button>
                    </div>
                    <button type="button" onclick="removeFromCart('${escapeHtml(String(item.id))}')" class="text-red-400 hover:text-red-300 text-xs px-1.5" title="${currentLang === 'ar' ? 'حذف' : 'Remove'}">✕</button>
                </div>
            </div>
        `).join('');
    }

    function switchView(view) {
        if (view === 'admin' && !isOwnerAuthenticated()) {
            openAdminAuth();
            return;
        }
        const storeView = document.getElementById('store-view');
        const adminView = document.getElementById('admin-view');
        if (storeView) storeView.classList.toggle('hidden', view !== 'store');
        if (adminView) adminView.classList.toggle('hidden', view !== 'admin');
        if (view === 'admin') {
            if (window.location.hash.trim().toLowerCase() !== '#admin') {
                history.replaceState(null, '', window.location.pathname + window.location.search + '#admin');
            }
            renderAdmin();
            setAdminTab(currentAdminTab);
            startOrdersLiveSync();
        } else {
            stopOrdersLiveSync();
            clearAdminHash();
        }
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }

    function editProduct(id) {
        if (!isOwnerAuthenticated()) return;
        const p = findProductById(id);
        if (!p) return;
        setAdminTab('products');
        removeProductImageFlag = false;
        const fileInput = document.getElementById('new-image-file');
        if (fileInput) fileInput.value = '';
        document.getElementById('edit-prod-id').value = p.id;
        document.getElementById('new-name-ar').value = p.name_ar;
        document.getElementById('new-name-en').value = p.name_en;
        document.getElementById('new-price').value = p.price;
        document.getElementById('new-stock').value = p.stock;
        document.getElementById('new-cat').value = p.category;
        document.getElementById('new-size').value = p.size || '100ml EDP';
        document.getElementById('new-notes-ar').value = p.notes_ar;
        document.getElementById('new-notes-en').value = p.notes_en;

        const wrap = document.getElementById('new-image-preview-wrap');
        const img = document.getElementById('new-image-preview');
        if (hasValidImage(p) && wrap && img) {
            img.src = p.image;
            wrap.classList.remove('hidden');
            wrap.classList.add('flex');
        } else if (wrap) {
            wrap.classList.add('hidden');
            wrap.classList.remove('flex');
        }

        document.getElementById('product-form-heading').innerText = 'تعديل بيانات العطر';
        document.getElementById('save-prod-btn').innerText = 'حفظ التعديلات';
        document.getElementById('cancel-edit-btn').classList.remove('hidden');
        document.getElementById('product-form').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }

    function toggleFaq(btn) {
        const item = btn && btn.closest('.faq-item');
        if (!item) return;
        const reveal = !item.classList.contains('open');
        document.querySelectorAll('#faq-list .faq-item').forEach(row => {
            const show = row === item && reveal;
            row.classList.toggle('open', show);
            row.querySelector('button').setAttribute('aria-expanded', String(show));
            row.querySelector('.faq-answer').setAttribute('aria-hidden', String(!show));
        });
    }

    function toggleLanguage() {
        currentLang = currentLang === 'ar' ? 'en' : 'ar';
        document.documentElement.lang = currentLang;
        document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
        const langLabel = document.getElementById('lang-label');
        if (langLabel) langLabel.innerText = currentLang === 'ar' ? 'EN' : 'عربي';

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (i18n[currentLang] && i18n[currentLang][key]) {
                el.innerText = i18n[currentLang][key];
            }
        });

        const searchInput = document.getElementById('product-search-input');
        if (searchInput) {
            searchInput.placeholder = currentLang === 'ar'
                ? 'ابحث باسم العطر أو النوتات العطرية…'
                : 'Search by fragrance or note…';
        }

        if (currentLang === 'en') {
            const heroTagEl = document.getElementById('hero-tag-display');
            const heroTitleEl = document.getElementById('hero-title-display');
            const heroSubEl = document.getElementById('hero-sub-display');
            const heroCtaEl = document.getElementById('hero-cta-display');
            const colTitleEl = document.getElementById('collection-title-display');
            if (heroTagEl) heroTagEl.innerText = "SCENTS CRAFTED TO LAST";
            if (heroTitleEl) setSignatureTitle("Discover Your Signature Scent with MARIO");
            if (heroSubEl) heroSubEl.innerText = "Unique long-lasting luxury fragrances delivered to your doorstep with Cash on Delivery or Mobile Cash.";
            if (heroCtaEl) heroCtaEl.innerText = "Shop Collection";
            if (colTitleEl) colTitleEl.innerText = "MARIO Signature Collection";
        } else {
            applyCustomTexts();
        }

        updateWhatsAppLinks();
        renderSectionOrderManager();
        renderProducts(currentFilter);
        saveAndRenderCart();
    }

    Object.assign(window, {
        applyCustomTexts,
        renderBottleSvg,
        renderFragranceArt,
        setSignatureTitle,
        resetCatalog,
        renderProducts,
        filterProducts,
        openProductDetail,
        saveAndRenderCart,
        switchView,
        editProduct,
        toggleFaq,
        toggleLanguage
    });
})();
