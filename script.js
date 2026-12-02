// ==========================================
// MARIO LUXURY PERFUMES - APPLICATION ENGINE
// ==========================================

// State Management
let currentLang = 'ar';
let currentFilter = 'all';
let currentAdminTab = 'all';
let finderPrefs = { vibe: 'warm', category: 'all' };
let removeProductImageFlag = false;
let ownerPassword = localStorage.getItem('mario_owner_password') || 'mario2026';

// Live Orders Stream & Sync State
let ordersEventSource = null;
let ordersLiveTimer = null;
let initialOrdersLoaded = false;
let knownOrderIds = new Set();

// Fixed Owner WhatsApp & Mobile Cash (01284955769)
const DEFAULT_PHONE = '201284955769';
let savedWhatsApp = localStorage.getItem('mario_owner_whatsapp');
if (!savedWhatsApp || savedWhatsApp === '201000000000' || savedWhatsApp === '01000000000' || savedWhatsApp === '201279001424' || savedWhatsApp === '01279001424') {
    savedWhatsApp = DEFAULT_PHONE;
    localStorage.setItem('mario_owner_whatsapp', DEFAULT_PHONE);
}
let ownerWhatsApp = savedWhatsApp;

let savedVf = localStorage.getItem('mario_vf_wallet');
if (!savedVf || savedVf === '01000000000' || savedVf === '01279001424') {
    savedVf = '01284955769';
    localStorage.setItem('mario_vf_wallet', '01284955769');
}
let vfWallet = savedVf;

// Pre-configured Live Cloud Sync Endpoint (Firebase Realtime Database URL)
const DEFAULT_CLOUD_ENDPOINT = 'https://my-amario-default-rtdb.europe-west1.firebasedatabase.app/mario_store_data.json';
let cloudEndpoint = localStorage.getItem('mario_cloud_endpoint') || DEFAULT_CLOUD_ENDPOINT;
if (!localStorage.getItem('mario_cloud_endpoint')) {
    localStorage.setItem('mario_cloud_endpoint', DEFAULT_CLOUD_ENDPOINT);
}

// LOCKED / IMMUTABLE BRAND IDENTITY & TEXTS (Cannot be modified by anyone)
const LOCKED_BRAND = Object.freeze({
    brandLogo: 'MARIO',
    heroTag: 'عطور مصممة لتدوم',
    heroTitle: 'اكتشف توقيعك العطري مع MARIO',
    heroCta: 'تسوق المجموعة الآن',
    collectionTitle: 'مجموعة عطور MARIO',
    footerSub: '© 2026 MARIO. All Rights Reserved. Cash on Delivery & Mobile Cash Available Across Egypt.'
});

// Editable Storefront Settings (Hero Description & Smart Upsell only)
const defaultTexts = {
    heroSub: localStorage.getItem('mario_hero_sub') || 'تركيبات عطرية فريدة بثبات عالي وفوحان استثنائي، تصلك لباب بيتك مع الدفع عند الاستلام أو كاش.',
    upsellName: localStorage.getItem('mario_upsell_name') || 'عينة استكشاف MARIO (15ml)',
    upsellPrice: Number(localStorage.getItem('mario_upsell_price')) || 150
};

let savedThemeColor = localStorage.getItem('mario_theme_color') || '#D4AF37';

// Default official products catalog
const defaultProducts = [
    {
        id: 1795270536553,
        name_ar: "سترونجر ويذ يو إنتنسلي",
        name_en: "Stronger with you intensely",
        category: "men",
        price: 350,
        stock: 10,
        notes_ar: "الافتتاحية: الفلفل الوردي.  القلب: اللافندر والميرمية.  القاعدة: خشب العنبر والفانيليا.",
        notes_en: "Top Notes: Pink Pepper Heart Notes: Lavender and Sage Base Notes: Amberwood and Vanilla",
        size: "50ml",
        image: "",
        color: "from-amber-950/60 to-black"
    },
    {
        id: 1795271862476,
        name_ar: "لو مال إليكسير",
        name_en: "Le Male Elixir",
        category: "men",
        price: 370,
        stock: 10,
        notes_ar: "الافتتاحية: النعناع واللافندر، القلب: الفانيليا والراتينج، القاعدة: العسل وفول التونكا والتبغ",
        notes_en: "Mint and Lavender, Heart Notes: Vanilla and Benzoin, Base Notes: Honey, Tonka Bean, and Tobacco",
        size: "50ml",
        image: "",
        color: "from-amber-950/60 to-black"
    },
    {
        id: 1795272486355,
        name_ar: "يارا كاندي",
        name_en: "Yara Candy",
        category: "women",
        price: 350,
        stock: 10,
        notes_ar: "الافتتاحية: اليوسفي الأخضر والكشمش الأسود، القلب: حلوى الفراولة والوردية، القاعدة: خشب الصندل والفانيليا والمسك والعنبر",
        notes_en: "Green Tangerine and Blackcurrant, Heart Notes: Strawberry Candy and Gardenia, Base Notes: Sandalwood, Vanilla, Musk, and Amber",
        size: "50ml",
        image: "",
        color: "from-rose-950/60 to-black"
    },
    {
        id: 1795297754689,
        name_ar: "الثائر",
        name_en: "Althaer",
        category: "men",
        price: 350,
        stock: 10,
        notes_ar: "الافتتاحية: البرغموت والليمون، القلب: الورد والياسمين، القاعدة: العنبر والخشب ",
        notes_en: "Bergamot and Lemon, Heart Notes: Rose and Jasmine, Base Notes: Amber and Wood",
        size: "50ml",
        image: "",
        color: "from-zinc-800 to-black"
    }
];

// Safe LocalStorage Loaders
let products = [];
try {
    const stored = JSON.parse(localStorage.getItem('mario_products'));
    if (stored && Array.isArray(stored) && stored.length > 0 && stored[0].id !== 1) {
        products = stored;
    } else {
        products = [...defaultProducts];
        localStorage.setItem('mario_products', JSON.stringify(products));
    }
} catch (e) {
    products = [...defaultProducts];
}

let cart = [];
try {
    cart = JSON.parse(localStorage.getItem('mario_cart')) || [];
} catch (e) {
    cart = [];
}

let orders = [];
try {
    orders = JSON.parse(localStorage.getItem('mario_orders')) || [];
    orders.forEach(o => { if (o && o.id) knownOrderIds.add(o.id); });
} catch (e) {
    orders = [];
}

// Translations Dictionary
const i18n = {
    ar: {
        promo_banner: "شحن سريع لجميع محافظات مصر • الدفع عند الاستلام أو عبر المحافظ الإلكترونية",
        nav_store: "المتجر",
        nav_collection: "المجموعة العطرية",
        nav_finder: "مستشار العطور",
        nav_craft: "لماذا MARIO",
        nav_admin: "لوحة تحكم المالك",
        hero_finder_cta: "✨ اكتشف عطرك المثالي",
        metric_longevity: "ثبات وفوحان يدوم",
        metric_oils: "زيوت عطرية نقية",
        metric_delivery: "دفع عند الاستلام وكاش",
        note_badge_1: "عنبر وفانيليا",
        note_badge_2: "برغموت وأخشاب",
        hero_bottle_caption: "تركيبات مختارة بعناية لأصحاب الذوق الرفيع",
        collection_eyebrow: "إصدارات حصرية",
        filter_all: "الكل",
        filter_men: "رجالي",
        filter_women: "حريمي",
        filter_unisex: "للجنسين",
        sort_lbl: "ترتيب:",
        sort_featured: "المختارة",
        sort_price_asc: "السعر: من الأقل للأعلى",
        sort_price_desc: "السعر: من الأعلى للأقل",
        add_to_cart: "أضف للسلة",
        out_of_stock: "نفدت الكمية",
        details_btn: "الهرم العطري",
        notes_lbl: "النوتات:",
        finder_eyebrow: "مستشار العطور الذكي",
        finder_title: "محتار تختار إيه؟ خلّينا نرشّح لك",
        finder_sub: "اختر الطابع العطري اللي تحبه والفئة المناسبة، وهنطلع لك أنسب ترشيح من مجموعة MARIO فوراً.",
        finder_vibe_lbl: "1. الطابع المفضل:",
        finder_cat_lbl: "2. الفئة:",
        vibe_warm: "🔥 دافئ وجذاب (فانيليا/عنبر)",
        vibe_fresh: "🌊 منعش ونقي (حمضيات/أعشاب)",
        vibe_sweet: "🍓 سويت وناعم (فواكه/زهور)",
        vibe_woody: "🪵 خشبي وفخم (عود/تبغ)",
        craft_eyebrow: "معايير الفخامة",
        craft_title: "لماذا يختار عشاق العطور MARIO؟",
        pillar_1_t: "زيوت فرنسية أصلية",
        pillar_1_d: "تركيبات معتقة بدقة تمنحك نقاء الرائحة وتطور النوتات على مدار اليوم.",
        pillar_2_t: "ثبات وفوحان قوي",
        pillar_2_d: "تركيز عالي يضمن لك بقاء الأثر العطري على الملابس لساعات طويلة.",
        pillar_3_t: "شحن سريع وآمن",
        pillar_3_d: "تغليف محكم يليق بهداياك ويحمي الزجاجات حتى باب منزلك في أي محافظة.",
        pillar_4_t: "دفع مرن ومضمون",
        pillar_4_d: "ادفع عند الاستلام أو عبر فودافون وأورنج كاش مع تأكيد فوري عبر واتساب.",
        cart_title: "سلة التسوق الذكية",
        cart_sub: "مراجعة طلبك وإتمام الدفع",
        smart_suggest_lbl: "✨ اقتراح ذكي يكمل ذوقك:",
        btn_add_short: "+ أضف",
        total_lbl: "الإجمالي:",
        lbl_payment_method: "اختر طريقة الدفع:",
        btn_confirm_order: "تأكيد الطلب وإرسال الفاتورة لواتساب المتجر",
        chat_btn: "خدمة العملاء (واتساب)",
        admin_title: "لوحة تحكم المالك (Owner Dashboard)",
        admin_sub: "إدارة العطور والأسعار والطلبات ومزامنتها سحابياً للزوار (هوية البراند محمية وثابتة)",
        back_store: "العودة للمتجر ←",
        btn_logout: "تسجيل الخروج",
        stat_sales: "إجمالي المبيعات",
        stat_orders: "عدد الطلبات",
        stat_stock: "إجمالي الزجاجات بالمخزن",
        ui_customizer_title: "إعدادات المتجر، الواتساب والمحفظة",
        lbl_owner_whatsapp: "📱 رقم واتساب المالك لاستقبال الطلبات وخدمة العملاء",
        lbl_owner_pass: "كلمة مرور المالك",
        lbl_vf_wallet: "رقم محفظة الكاش",
        lbl_accent_color: "لون هوية البراند (Accent Color)",
        btn_save_ui: "حفظ ونشر الإعدادات",
        add_product_title: "إضافة عطر جديد للمتجر",
        btn_add_perfume: "إضافة العطر",
        orders_list_title: "الطلبات الواردة من الزبائن (خانة المالك)",
        auth_modal_title: "منطقة خاصة بالمالك فقط",
        auth_modal_sub: "يرجى إدخال كلمة مرور المالك للوصول إلى لوحة التحكم والتعديل على المتجر",
        btn_login_admin: "تسجيل الدخول كمالك",
        btn_cancel: "إلغاء والعودة للمتجر",
        order_success_title: "تم تسجيل طلبك بنجاح!",
        order_success_wa: "إرسال الفاتورة الآن عبر واتساب",
        btn_continue_shopping: "متابعة التسوق",
        faq_eyebrow: "إجابات واضحة",
        faq_title: "الأسئلة الشائعة",
        faq_q1: "ما هي نسبة التركيز ومدة ثبات عطور MARIO؟",
        faq_a1: "نستخدم زيوتاً عطرية فرنسية نقية بتركيز عالي (Extrait / EDP) تمنحك فوحاناً قوياً وثباتاً يدوم من 12 إلى 24+ ساعة على الملابس.",
        faq_q2: "كم يستغرق التوصيل وهل الشحن متاح لجميع المحافظات؟",
        faq_a2: "نعم، الشحن متاح لجميع محافظات مصر بتغليف محكم وآمن، ويصل الطلب عادةً خلال 24 إلى 72 ساعة عمل.",
        faq_q3: "ما هي طرق الدفع المتاحة عند الطلب؟",
        faq_a3: "يمكنك الدفع نقداً عند الاستلام (Cash on Delivery) أو الدفع عبر المحافظ الإلكترونية مثل فودافون كاش وأورنج كاش بسهولة.",
        faq_q4: "كيف يتم تأكيد الطلب أو اختيار العطر المناسب لذوقي؟",
        faq_a4: "بمجرد إتمام الطلب من السلة يُسجل طلبك فوراً وتُفتح لك فاتورة جاهزة على واتساب المتجر للتأكيد السريع، كما يمكنك استخدام مستشار العطور بالأعلى أو مراسلتنا مباشرة للمساعدة."
    },
    en: {
        promo_banner: "Express Shipping Across Egypt • Cash on Delivery & Mobile Cash Accepted",
        nav_store: "Store",
        nav_collection: "Collection",
        nav_finder: "Scent Finder",
        nav_craft: "Why MARIO",
        nav_admin: "Owner Dashboard",
        hero_finder_cta: "✨ Find Your Signature Scent",
        metric_longevity: "Long-Lasting Sillage",
        metric_oils: "Pure Fragrance Oils",
        metric_delivery: "COD & Mobile Wallet",
        note_badge_1: "Amber & Vanilla",
        note_badge_2: "Bergamot & Woods",
        hero_bottle_caption: "Curated luxury compositions crafted for discerning tastes",
        collection_eyebrow: "Signature Editions",
        filter_all: "All",
        filter_men: "Men",
        filter_women: "Women",
        filter_unisex: "Unisex",
        sort_lbl: "Sort:",
        sort_featured: "Featured",
        sort_price_asc: "Price: Low to High",
        sort_price_desc: "Price: High to Low",
        add_to_cart: "Add to Cart",
        out_of_stock: "Out of Stock",
        details_btn: "Scent Pyramid",
        notes_lbl: "Notes:",
        finder_eyebrow: "Smart Fragrance Concierge",
        finder_title: "Not sure what to pick? Let us curate for you",
        finder_sub: "Choose your preferred olfactory mood and category to get an instant MARIO recommendation.",
        finder_vibe_lbl: "1. Preferred Mood:",
        finder_cat_lbl: "2. Category:",
        vibe_warm: "🔥 Warm & Seductive (Vanilla/Amber)",
        vibe_fresh: "🌊 Fresh & Crisp (Citrus/Aromatic)",
        vibe_sweet: "🍓 Sweet & Velvet (Fruity/Floral)",
        vibe_woody: "🪵 Woody & Rich (Oud/Tobacco)",
        craft_eyebrow: "The House Standard",
        craft_title: "Why Fragrance Lovers Choose MARIO",
        pillar_1_t: "Pure French Oils",
        pillar_1_d: "Precision-macerated blends delivering clean projection and rich dry-down.",
        pillar_2_t: "Exceptional Longevity",
        pillar_2_d: "High-concentration Extrait & EDP formulas built to linger all day.",
        pillar_3_t: "Protected Express Delivery",
        pillar_3_d: "Gift-worthy protective packaging delivered safely anywhere in Egypt.",
        pillar_4_t: "Flexible Verified Checkout",
        pillar_4_d: "Pay on delivery or via Mobile Cash with instant WhatsApp confirmation.",
        cart_title: "Smart Shopping Cart",
        cart_sub: "Review your fragrance selection",
        smart_suggest_lbl: "✨ Smart Pairing Suggestion:",
        btn_add_short: "+ Add",
        total_lbl: "Total:",
        lbl_payment_method: "Select Payment Method:",
        btn_confirm_order: "Confirm Order & Send to Store WhatsApp",
        chat_btn: "WhatsApp Support",
        admin_title: "Owner Dashboard",
        admin_sub: "Manage perfumes, prices, orders & live cloud sync (Brand identity is locked)",
        back_store: "← Back to Store",
        btn_logout: "Logout",
        stat_sales: "Total Revenue",
        stat_orders: "Total Orders",
        stat_stock: "Bottles in Stock",
        ui_customizer_title: "Store Settings, WhatsApp & Wallet",
        lbl_owner_whatsapp: "Owner & Support WhatsApp Number",
        lbl_owner_pass: "Owner Password",
        lbl_vf_wallet: "Cash Wallet Number",
        lbl_accent_color: "Brand Accent Color",
        btn_save_ui: "Save & Publish Settings",
        add_product_title: "Add New Perfume",
        btn_add_perfume: "Add Perfume",
        orders_list_title: "Incoming Customer Orders (Owner Box)",
        auth_modal_title: "Owner Only Access",
        auth_modal_sub: "Please enter the Owner Password to access management tools and inventory",
        btn_login_admin: "Login as Owner",
        btn_cancel: "Cancel & Back to Store",
        order_success_title: "Order Confirmed!",
        order_success_wa: "Send Invoice via WhatsApp Now",
        btn_continue_shopping: "Continue Shopping",
        faq_eyebrow: "Clear Answers",
        faq_title: "Frequently Asked Questions",
        faq_q1: "What is the concentration and longevity of MARIO perfumes?",
        faq_a1: "We craft pure French fragrance oils at high concentration (Extrait / EDP) delivering strong projection and 12 to 24+ hours of longevity on fabrics.",
        faq_q2: "How long does delivery take and do you ship across all of Egypt?",
        faq_a2: "Yes, we deliver safely across all Egyptian governorates in protective packaging within 24 to 72 business hours.",
        faq_q3: "What payment methods are accepted?",
        faq_a3: "You can pay via Cash on Delivery or through Mobile Wallets such as Vodafone Cash and Orange Cash.",
        faq_q4: "How do I confirm my order or pick the right fragrance?",
        faq_a4: "Once you submit your cart, your order is logged immediately and a ready WhatsApp invoice opens for quick confirmation. You can also try our Smart Scent Finder or message us directly."
    }
};

// ==========================================
// UTILITY HELPERS
// ==========================================

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function hasValidImage(product) {
    if (!product || !product.image) return false;
    const img = String(product.image).trim();
    return Boolean(img && img !== 'null' && img !== 'undefined');
}

function findProductById(id) {
    return products.find(p => String(p.id) === String(id));
}

let pendingConfirmCallback = null;

function openAppConfirm(message, onConfirm) {
    const modal = document.getElementById('app-confirm-modal');
    const msgEl = document.getElementById('app-confirm-message');
    const okBtn = document.getElementById('app-confirm-ok-btn');
    if (!modal || !msgEl || !okBtn) {
        if (window.confirm(message) && typeof onConfirm === 'function') onConfirm();
        return;
    }
    msgEl.innerText = message;
    pendingConfirmCallback = onConfirm;
    okBtn.onclick = () => {
        const cb = pendingConfirmCallback;
        closeAppConfirm();
        if (typeof cb === 'function') cb();
    };
    modal.classList.remove('hidden');
}

function closeAppConfirm() {
    const modal = document.getElementById('app-confirm-modal');
    if (modal) modal.classList.add('hidden');
    pendingConfirmCallback = null;
}

function markLocalDirty() {
    localStorage.setItem('mario_local_dirty', 'true');
    localStorage.setItem('mario_local_updated_at', String(Date.now()));
}

function playNewOrderChime() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const notes = [659.25, 880];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
            gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + idx * 0.14);
            osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
        });
    } catch (_) {
        // Ignore audio restrictions before user interaction
    }
}

function showToast(message, type = 'gold') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const styles = {
        gold: 'border-[#D4AF37]/60 bg-[#121217]/95 text-white',
        success: 'border-emerald-500/60 bg-emerald-950/90 text-emerald-100',
        error: 'border-red-500/60 bg-red-950/90 text-red-100'
    };
    const dotColors = {
        gold: 'bg-[#D4AF37]',
        success: 'bg-emerald-400',
        error: 'bg-red-400'
    };

    const toast = document.createElement('div');
    toast.className = `toast-item pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl text-xs md:text-sm font-medium ${styles[type] || styles.gold}`;
    toast.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0 ${dotColors[type] || dotColors.gold}"></span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'all 0.25s ease';
        setTimeout(() => toast.remove(), 260);
    }, 3600);
}

function formatDisplayPhone(phone) {
    const clean = (phone || '').replace(/\D/g, '');
    if (clean.startsWith('20') && clean.length === 12) {
        return '0' + clean.substring(2);
    }
    return clean || '01284955769';
}

function cleanWhatsAppNumber(phone) {
    let num = (phone || '').replace(/\D/g, '');
    if (num.startsWith('002')) num = num.substring(2);
    if (num.startsWith('01') && num.length === 11) {
        num = '2' + num;
    }
    return num || '201284955769';
}

// ==========================================
// BRANDING & TEXT APPLICATION
// ==========================================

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
            if (el) el.innerText = val;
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

function updateWhatsAppLinks() {
    const num = cleanWhatsAppNumber(ownerWhatsApp);
    const displayPhone = formatDisplayPhone(num);
    const text = currentLang === 'ar'
        ? encodeURIComponent('مرحباً متجر MARIO للعطور، أود الاستفسار بخصوص أحد العطور وطلب المساعدة.')
        : encodeURIComponent('Hello MARIO Perfumes, I would like to inquire about your fragrance collection.');

    const waBtn = document.getElementById('whatsapp-support-btn');
    if (waBtn) {
        waBtn.href = `https://api.whatsapp.com/send?phone=${num}&text=${text}`;
    }

    const adminActiveWa = document.getElementById('admin-active-wa-display');
    if (adminActiveWa) adminActiveWa.innerText = displayPhone;

    const adminOrdersWa = document.getElementById('admin-orders-wa-badge');
    if (adminOrdersWa) adminOrdersWa.innerText = `تصلك أيضاً على واتسابك: ${displayPhone}`;

    const checkoutWaNote = document.getElementById('checkout-wa-note');
    if (checkoutWaNote) {
        checkoutWaNote.innerText = currentLang === 'ar'
            ? `يتم تسجيل الطلب في لوحة تحكم المالك فوراً وتحويل الفاتورة مباشرة لواتساب ${displayPhone}`
            : `Order is logged instantly and invoice opens in store WhatsApp (${displayPhone})`;
    }
}

// ==========================================
// BESPOKE SVG BOTTLE & NOTES PARSER
// ==========================================

function renderBottleSvg(product, sizeClass = 'w-32 h-40') {
    const uid = String(product.id || Math.floor(Math.random() * 100000)).replace(/\W/g, '');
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

function parseFragranceNotes(notesText) {
    const raw = (notesText || '').trim();
    const fallback = { top: raw || '—', heart: '', base: '' };
    if (!raw) return fallback;

    const hasMarkers = /(الافتتاحية|القلب|القاعدة|Top Notes|Heart Notes|Base Notes|Top:|Heart:|Base:)/i.test(raw);
    if (!hasMarkers) {
        const parts = raw.split(/[،,]/).map(s => s.trim()).filter(Boolean);
        if (parts.length >= 3) {
            return {
                top: parts[0],
                heart: parts[1],
                base: parts.slice(2).join(' • ')
            };
        }
        return fallback;
    }

    const extractBetween = (pattern) => {
        const m = raw.match(pattern);
        return m ? m[1].replace(/[،,.]\s*$/, '').trim() : '';
    };

    const top = extractBetween(/(?:الافتتاحية|Top Notes|Top)\s*[:：]\s*(.+?)(?=(?:القلب|Heart Notes|Heart|القاعدة|Base Notes|Base)\s*[:：]|$)/i);
    const heart = extractBetween(/(?:القلب|Heart Notes|Heart)\s*[:：]\s*(.+?)(?=(?:القاعدة|Base Notes|Base)\s*[:：]|$)/i);
    const base = extractBetween(/(?:القاعدة|Base Notes|Base)\s*[:：]\s*(.+?)$/i);

    return {
        top: top || raw,
        heart: heart || '',
        base: base || ''
    };
}

function getCategoryLabel(cat) {
    if (currentLang === 'ar') {
        if (cat === 'men') return 'رجالي';
        if (cat === 'women') return 'حريمي';
        return 'للجنسين';
    }
    return (cat || 'unisex').toUpperCase();
}

// ==========================================
// OWNER AUTHENTICATION SYSTEM
// ==========================================

function isOwnerAuthenticated() {
    return sessionStorage.getItem('mario_owner_authenticated') === 'true';
}

function clearAdminHash() {
    if (window.location.hash.trim().toLowerCase() === '#admin') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
}

function handleAdminRoute() {
    if (window.location.hash.trim().toLowerCase() === '#admin') {
        openAdminAuth();
    }
}

function openAdminAuth() {
    if (isOwnerAuthenticated()) {
        switchView('admin');
        return;
    }
    const modal = document.getElementById('admin-auth-modal');
    const input = document.getElementById('admin-pass-input');
    const err = document.getElementById('admin-auth-error');
    if (err) err.classList.add('hidden');
    if (input) {
        input.value = '';
        input.type = 'password';
        input.classList.remove('shake-input');
    }
    if (modal) modal.classList.remove('hidden');
    setTimeout(() => { if (input) input.focus(); }, 150);
}

function closeAdminAuth(clearHash = true) {
    const modal = document.getElementById('admin-auth-modal');
    if (modal) modal.classList.add('hidden');
    if (clearHash) clearAdminHash();
}

function toggleAuthPassVisibility() {
    const input = document.getElementById('admin-pass-input');
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
}

function handleAdminLogin(e) {
    e.preventDefault();
    const input = document.getElementById('admin-pass-input');
    const err = document.getElementById('admin-auth-error');
    const entered = (input ? input.value : '').trim();

    if (entered === ownerPassword) {
        sessionStorage.setItem('mario_owner_authenticated', 'true');
        closeAdminAuth(false);
        switchView('admin');
        showToast(currentLang === 'ar' ? 'أهلاً بك في لوحة تحكم المالك 👑' : 'Welcome to Owner Dashboard', 'success');
    } else {
        if (err) {
            err.innerText = currentLang === 'ar' ? 'عفواً! كلمة المرور غير صحيحة.' : 'Incorrect Password! Access Denied.';
            err.classList.remove('hidden');
        }
        if (input) {
            input.classList.remove('shake-input');
            void input.offsetWidth;
            input.classList.add('shake-input');
            input.focus();
        }
    }
}

function adminLogout() {
    sessionStorage.removeItem('mario_owner_authenticated');
    stopOrdersLiveSync();
    switchView('store');
    showToast(currentLang === 'ar' ? 'تم تسجيل خروج المالك بنجاح.' : 'Logged out successfully.', 'gold');
}

// ==========================================
// PAYMENT OPTION TOGGLE
// ==========================================

function handlePaymentChange() {
    const paymentSelect = document.getElementById('payment-method');
    if (!paymentSelect) return;
    const method = paymentSelect.value;
    const vfBox = document.getElementById('vf-cash-box');
    const vfDisplay = document.getElementById('vf-wallet-display');
    if (vfDisplay) vfDisplay.innerText = vfWallet;
    if (vfBox) {
        if (method === 'vodafone_cash') {
            vfBox.classList.remove('hidden');
        } else {
            vfBox.classList.add('hidden');
        }
    }
}

// ==========================================
// STOREFRONT CATALOG: RENDER, SEARCH, SORT
// ==========================================

function handleCatalogSearchOrSort() {
    renderProducts(currentFilter);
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

    if (list.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-16 px-6 rounded-3xl glass-panel border border-white/10">
                <p class="text-zinc-400 text-sm md:text-base">${
                    currentLang === 'ar'
                        ? 'لا توجد عطور مطابقة لبحثك حالياً. جرّب تصفية أخرى أو أضف عطوراً من لوحة التحكم.'
                        : 'No matching fragrances found. Try another filter or add scents from the Owner Dashboard.'
                }</p>
            </div>`;
        return;
    }

    list.forEach((product, idx) => {
        const name = currentLang === 'ar' ? product.name_ar : (product.name_en || product.name_ar);
        const altName = currentLang === 'ar' ? (product.name_en || '') : (product.name_ar || '');
        const notes = currentLang === 'ar' ? product.notes_ar : (product.notes_en || product.notes_ar);
        const btnText = product.stock > 0 ? i18n[currentLang].add_to_cart : i18n[currentLang].out_of_stock;
        const stockBadge = product.stock === 0
            ? `<span class="text-[10px] px-2.5 py-0.5 rounded-full bg-red-950/80 border border-red-700/60 text-red-300 font-semibold">${currentLang === 'ar' ? 'نفد المخزون' : 'Sold Out'}</span>`
            : product.stock <= 3
                ? `<span class="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-600/60 text-amber-300 font-semibold">${currentLang === 'ar' ? `متبقي ${product.stock}` : `Only ${product.stock} left`}</span>`
                : '';

        const visualHtml = hasValidImage(product)
            ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(name)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-700">`
            : renderBottleSvg(product, 'w-32 h-44');

        const safeId = escapeHtml(String(product.id));
        const card = document.createElement('article');
        card.className = 'luxury-card rounded-3xl overflow-hidden flex flex-col justify-between group animate-fade-up';
        card.style.animationDelay = `${Math.min(idx * 60, 300)}ms`;
        card.innerHTML = `
            <div>
                <div onclick="openProductDetail('${safeId}')" class="cursor-pointer h-64 bg-gradient-to-b ${escapeHtml(product.color || 'from-zinc-900 to-black')} flex flex-col items-center justify-center relative overflow-hidden border-b border-white/5">
                    <div class="hero-orb w-32 h-32 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-60 pointer-events-none"></div>
                    ${visualHtml}
                    <span class="absolute top-3.5 right-3.5 text-[11px] bg-black/75 backdrop-blur-md px-3 py-1 rounded-full text-zinc-200 border border-white/10 font-medium">
                        ${escapeHtml(getCategoryLabel(product.category))} • ${escapeHtml(product.size || '50ml')}
                    </span>
                    <div class="absolute top-3.5 left-3.5">${stockBadge}</div>
                    <span class="opacity-0 group-hover:opacity-100 transition duration-300 absolute bottom-3 px-3 py-1 rounded-full bg-black/80 border border-[#D4AF37]/50 text-[11px] gold-text font-semibold backdrop-blur-md">
                        ${escapeHtml(i18n[currentLang].details_btn)} ↗
                    </span>
                </div>

                <div class="p-6">
                    <div class="flex justify-between items-start gap-3 mb-2">
                        <div>
                            <h3 onclick="openProductDetail('${safeId}')" class="cursor-pointer text-lg font-bold text-white group-hover:text-[#D4AF37] transition leading-snug">${escapeHtml(name)}</h3>
                            ${altName && altName !== name ? `<p class="text-[11px] text-zinc-500 mt-0.5 brand-font italic">${escapeHtml(altName)}</p>` : ''}
                        </div>
                        <span class="font-extrabold gold-text text-lg whitespace-nowrap">${Number(product.price)} <span class="text-xs font-semibold">EGP</span></span>
                    </div>
                    <p class="text-xs text-zinc-400 leading-relaxed line-clamp-2 mt-2">
                        <strong class="text-zinc-300">${escapeHtml(i18n[currentLang].notes_lbl)}</strong> ${escapeHtml(notes)}
                    </p>
                </div>
            </div>

            <div class="px-6 pb-6 flex items-center gap-2.5">
                <button onclick="addToCart('${safeId}')" ${product.stock === 0 ? 'disabled' : ''}
                    class="btn-luxury flex-grow py-3 rounded-xl font-bold text-xs md:text-sm transition ${product.stock > 0 ? 'gold-bg text-black' : 'bg-zinc-800/80 text-zinc-500 cursor-not-allowed'}">
                    ${escapeHtml(btnText)}
                </button>
                <button type="button" onclick="openProductDetail('${safeId}')" title="${escapeHtml(i18n[currentLang].details_btn)}"
                    class="px-3.5 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#D4AF37]/60 text-zinc-300 hover:text-[#D4AF37] text-xs font-semibold transition shrink-0">
                    ✨
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function filterProducts(cat) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('gold-bg', 'text-black', 'font-semibold', 'border-[#D4AF37]');
        btn.classList.add('border-white/15', 'bg-white/[0.03]');
        if (btn.dataset.filter === cat) {
            btn.classList.remove('border-white/15', 'bg-white/[0.03]');
            btn.classList.add('gold-bg', 'text-black', 'font-semibold', 'border-[#D4AF37]');
        }
    });
    renderProducts(cat);
}

// ==========================================
// PRODUCT QUICK-VIEW / OLFACTORY PYRAMID MODAL
// ==========================================

function openProductDetail(id) {
    const product = findProductById(id);
    if (!product) return;

    const modal = document.getElementById('product-detail-modal');
    const body = document.getElementById('product-detail-body');
    if (!modal || !body) return;

    const name = currentLang === 'ar' ? product.name_ar : (product.name_en || product.name_ar);
    const notesText = currentLang === 'ar' ? product.notes_ar : (product.notes_en || product.notes_ar);
    const parsed = parseFragranceNotes(notesText);
    const safeId = escapeHtml(String(product.id));

    const visualHtml = hasValidImage(product)
        ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(name)}" class="w-full h-full object-cover min-h-[260px]">`
        : `<div class="py-10 flex items-center justify-center">${renderBottleSvg(product, 'w-40 h-52')}</div>`;

    const labels = currentLang === 'ar'
        ? { top: 'الافتتاحية (Top Notes)', heart: 'قلب العطر (Heart Notes)', base: 'القاعدة (Base Notes)', sillage: 'الفوحان', longevity: 'الثبات', stock: 'المتاح بالمخزون' }
        : { top: 'Top Notes', heart: 'Heart Notes', base: 'Base Notes', sillage: 'Sillage', longevity: 'Longevity', stock: 'In Stock' };

    body.innerHTML = `
        <div class="md:col-span-5 bg-gradient-to-b ${escapeHtml(product.color || 'from-zinc-900 to-black')} flex items-center justify-center relative border-b md:border-b-0 md:border-l border-white/10">
            ${visualHtml}
            <span class="absolute top-4 right-4 text-[11px] bg-black/75 px-3 py-1 rounded-full text-zinc-200 border border-white/15">
                ${escapeHtml(getCategoryLabel(product.category))} • ${escapeHtml(product.size || '50ml')}
            </span>
        </div>
        <div class="md:col-span-7 p-6 md:p-8 flex flex-col justify-between space-y-5">
            <div>
                <div class="flex items-start justify-between gap-3 mb-2">
                    <div>
                        <h3 class="text-2xl font-extrabold text-white">${escapeHtml(name)}</h3>
                        <p class="text-xs text-zinc-500 mt-0.5">${escapeHtml(labels.stock)}: <span class="${product.stock > 0 ? 'text-emerald-400' : 'text-red-400'} font-bold">${product.stock}</span></p>
                    </div>
                    <span class="text-2xl font-extrabold gold-text whitespace-nowrap">${Number(product.price)} EGP</span>
                </div>

                <!-- Olfactory Pyramid -->
                <div class="mt-5 space-y-2.5">
                    <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                        <p class="text-[11px] gold-text font-bold mb-0.5">🌿 ${escapeHtml(labels.top)}</p>
                        <p class="text-xs text-zinc-200">${escapeHtml(parsed.top)}</p>
                    </div>
                    ${parsed.heart ? `
                    <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                        <p class="text-[11px] gold-text font-bold mb-0.5">🌸 ${escapeHtml(labels.heart)}</p>
                        <p class="text-xs text-zinc-200">${escapeHtml(parsed.heart)}</p>
                    </div>` : ''}
                    ${parsed.base ? `
                    <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                        <p class="text-[11px] gold-text font-bold mb-0.5">🪵 ${escapeHtml(labels.base)}</p>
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

            <button onclick="addToCart('${safeId}'); closeProductDetail();" ${product.stock === 0 ? 'disabled' : ''}
                class="btn-luxury w-full py-3.5 rounded-xl font-bold text-sm transition ${product.stock > 0 ? 'gold-bg text-black' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'}">
                ${escapeHtml(product.stock > 0 ? i18n[currentLang].add_to_cart : i18n[currentLang].out_of_stock)}
            </button>
        </div>
    `;

    modal.classList.remove('hidden');
}

function closeProductDetail() {
    const modal = document.getElementById('product-detail-modal');
    if (modal) modal.classList.add('hidden');
}

// ==========================================
// INTERACTIVE SCENT FINDER
// ==========================================

function setFinderPref(key, value) {
    finderPrefs[key] = value;
    if (key === 'vibe') {
        document.querySelectorAll('.finder-vibe-btn').forEach(btn => {
            const active = btn.dataset.vibe === value;
            btn.className = `finder-vibe-btn px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                active ? 'active border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]' : 'border-white/10 bg-white/5 text-zinc-300 hover:border-[#D4AF37]/50'
            }`;
        });
    } else {
        document.querySelectorAll('.finder-cat-btn').forEach(btn => {
            const active = btn.dataset.fcat === value;
            btn.className = `finder-cat-btn px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                active ? 'active border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]' : 'border-white/10 bg-white/5 text-zinc-300 hover:border-[#D4AF37]/50'
            }`;
        });
    }
    renderScentFinder();
}

function renderScentFinder() {
    const box = document.getElementById('scent-finder-result');
    if (!box) return;

    const available = products.filter(p => p.stock > 0);
    const pool = available.length ? available : products;
    if (!pool.length) {
        box.innerHTML = `<p class="text-xs text-zinc-400 text-center py-8">${currentLang === 'ar' ? 'أضف عطور للمتجر لتفعيل الترشيحات الذكية.' : 'Add perfumes to enable smart recommendations.'}</p>`;
        return;
    }

    const vibeKeywords = {
        warm: ['فانيليا', 'عنبر', 'عسل', 'تونكا', 'vanilla', 'amber', 'honey', 'tonka'],
        fresh: ['برغموت', 'ليمون', 'نعناع', 'لافندر', 'bergamot', 'lemon', 'mint', 'lavender', 'sage'],
        sweet: ['فراولة', 'يوسفي', 'كشمش', 'مسك', 'حلوى', 'candy', 'strawberry', 'tangerine', 'musk', 'rose'],
        woody: ['عود', 'خشب', 'تبغ', 'صندل', 'فلفل', 'wood', 'oud', 'tobacco', 'sandalwood', 'pepper']
    };

    const keywords = vibeKeywords[finderPrefs.vibe] || [];
    let scored = pool
        .filter(p => finderPrefs.category === 'all' || p.category === finderPrefs.category)
        .map(p => {
            const haystack = `${p.name_ar} ${p.name_en} ${p.notes_ar} ${p.notes_en}`.toLowerCase();
            const hits = keywords.reduce((acc, kw) => acc + (haystack.includes(kw) ? 1 : 0), 0);
            return { product: p, score: hits };
        });

    if (scored.length === 0) scored = pool.map(p => ({ product: p, score: 0 }));
    scored.sort((a, b) => b.score - a.score);

    const best = scored[0].product;
    const bestSafeId = escapeHtml(String(best.id));
    const name = currentLang === 'ar' ? best.name_ar : (best.name_en || best.name_ar);
    const notes = currentLang === 'ar' ? best.notes_ar : (best.notes_en || best.notes_ar);
    const badgeLabel = currentLang === 'ar' ? 'أفضل ترشيح لك الآن' : 'Top Match For You';

    box.innerHTML = `
        <div class="flex items-center justify-between mb-4">
            <span class="text-[11px] uppercase tracking-wider px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 gold-text font-bold">✦ ${escapeHtml(badgeLabel)}</span>
            <span class="text-xs text-zinc-400">${escapeHtml(getCategoryLabel(best.category))} • ${escapeHtml(best.size || '50ml')}</span>
        </div>
        <div class="flex flex-col sm:flex-row items-center gap-5">
            <div class="w-28 h-32 rounded-2xl bg-gradient-to-b ${escapeHtml(best.color || 'from-zinc-900 to-black')} border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                ${hasValidImage(best) ? `<img src="${escapeHtml(best.image)}" alt="${escapeHtml(name)}" class="w-full h-full object-cover">` : renderBottleSvg(best, 'w-20 h-28')}
            </div>
            <div class="flex-grow text-center sm:text-start">
                <h4 class="text-xl font-bold text-white mb-1">${escapeHtml(name)}</h4>
                <p class="text-lg font-extrabold gold-text mb-2">${Number(best.price)} EGP</p>
                <p class="text-xs text-zinc-400 leading-relaxed mb-4">${escapeHtml(notes)}</p>
                <div class="flex flex-wrap gap-2 justify-center sm:justify-start">
                    <button type="button" onclick="addToCart('${bestSafeId}')" ${best.stock === 0 ? 'disabled' : ''} class="btn-luxury gold-bg text-black font-bold text-xs px-5 py-2.5 rounded-xl">
                        ${escapeHtml(best.stock > 0 ? i18n[currentLang].add_to_cart : i18n[currentLang].out_of_stock)}
                    </button>
                    <button type="button" onclick="openProductDetail('${bestSafeId}')" class="text-xs border border-white/15 bg-white/5 hover:border-[#D4AF37]/50 text-zinc-200 px-4 py-2.5 rounded-xl transition">
                        ${escapeHtml(i18n[currentLang].details_btn)}
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ==========================================
// SHOPPING CART & CHECKOUT
// ==========================================

function addToCart(id, qtyToAdd = 1) {
    const product = findProductById(id);
    if (!product || product.stock <= 0) {
        showToast(currentLang === 'ar' ? 'عذراً، هذا العطر غير متوفر حالياً.' : 'Sorry, this perfume is out of stock.', 'error');
        return;
    }

    const existing = cart.find(item => String(item.id) === String(id));
    const currentQty = existing ? existing.qty : 0;
    if (currentQty + qtyToAdd > product.stock) {
        showToast(currentLang === 'ar' ? `الحد الأقصى المتاح بالمخزون هو ${product.stock} زجاجات.` : `Maximum available stock is ${product.stock}.`, 'error');
        return;
    }

    if (existing) {
        existing.qty += qtyToAdd;
    } else {
        cart.push({
            id: product.id,
            name_ar: product.name_ar,
            name_en: product.name_en || product.name_ar,
            price: Number(product.price),
            qty: qtyToAdd
        });
    }

    saveAndRenderCart();
    toggleCart(true);
    const name = currentLang === 'ar' ? product.name_ar : (product.name_en || product.name_ar);
    showToast(currentLang === 'ar' ? `تمت إضافة "${name}" إلى السلة` : `Added "${name}" to cart`, 'success');
}

function updateCartQty(id, delta) {
    const item = cart.find(i => String(i.id) === String(id));
    if (!item) return;

    if (delta > 0 && String(id) !== '999') {
        const prod = findProductById(id);
        if (prod && item.qty + delta > prod.stock) {
            showToast(currentLang === 'ar' ? `المتاح في المخزون ${prod.stock} فقط` : `Only ${prod.stock} available in stock`, 'error');
            return;
        }
    }

    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter(i => String(i.id) !== String(id));
    }
    saveAndRenderCart();
}

function addUpsellToCart() {
    const existing = cart.find(item => item.id === 999);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({
            id: 999,
            name_ar: defaultTexts.upsellName,
            name_en: defaultTexts.upsellName,
            price: Number(defaultTexts.upsellPrice),
            qty: 1
        });
    }
    saveAndRenderCart();
    showToast(currentLang === 'ar' ? 'تمت إضافة العينة المقترحة للسلة ✨' : 'Added discovery sample to cart ✨', 'success');
}

function removeFromCart(id) {
    cart = cart.filter(item => String(item.id) !== String(id));
    saveAndRenderCart();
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
        <div class="flex justify-between items-center bg-black/50 p-3.5 rounded-2xl border border-white/10 gap-3">
            <div class="min-w-0">
                <p class="text-sm font-bold text-white truncate">${escapeHtml(currentLang === 'ar' ? item.name_ar : item.name_en)}</p>
                <p class="text-xs gold-text font-semibold mt-0.5">${Number(item.price) * item.qty} EGP <span class="text-zinc-500 font-normal">(${Number(item.price)} × ${item.qty})</span></p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
                <div class="flex items-center bg-white/5 border border-white/10 rounded-lg overflow-hidden">
                    <button type="button" onclick="updateCartQty('${escapeHtml(String(item.id))}', -1)" class="px-2.5 py-1 text-xs hover:bg-white/10 text-zinc-200">-</button>
                    <span class="px-2 text-xs font-bold text-white">${item.qty}</span>
                    <button type="button" onclick="updateCartQty('${escapeHtml(String(item.id))}', 1)" class="px-2.5 py-1 text-xs hover:bg-white/10 text-zinc-200">+</button>
                </div>
                <button type="button" onclick="removeFromCart('${escapeHtml(String(item.id))}')" class="text-red-400 hover:text-red-300 text-xs px-1.5" title="${currentLang === 'ar' ? 'حذف' : 'Remove'}">✕</button>
            </div>
        </div>
    `).join('');
}

function toggleCart(forceOpen = false) {
    const drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    handlePaymentChange();
    if (forceOpen) drawer.classList.remove('hidden');
    else drawer.classList.toggle('hidden');
}

async function submitOrder(e) {
    e.preventDefault();
    if (cart.length === 0) {
        showToast(currentLang === 'ar' ? 'أضف منتجات للسلة أولاً!' : 'Cart is empty!', 'error');
        return;
    }

    const submitBtn = document.getElementById('checkout-submit-btn');
    const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>⏳</span> <span>${currentLang === 'ar' ? 'جاري تسجيل الطلب وإرسال الفاتورة...' : 'Logging order & opening WhatsApp...'}</span>`;
    }

    try {
        const method = document.getElementById('payment-method').value;
        const senderPhone = document.getElementById('vf-sender-phone').value.trim();
        const custName = document.getElementById('cust-name').value.trim();
        const custPhone = document.getElementById('cust-phone').value.trim();
        const custAddress = document.getElementById('cust-address').value.trim();

        const paymentLabel = method === 'vodafone_cash'
            ? `دفع كاش / محفظة إلكترونية (رقم المحول: ${senderPhone || 'غير مسجل'})`
            : 'الدفع عند الاستلام (Cash on Delivery)';

        const now = new Date();
        const formattedDate = now.toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const orderTotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
        const orderItemsSummary = cart.map(i => `${i.name_ar} (${i.qty})`).join(' + ');

        const newOrder = {
            id: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
            date: formattedDate,
            createdAt: Date.now(),
            customer: custName,
            phone: custPhone,
            address: custAddress,
            items: orderItemsSummary,
            total: orderTotal,
            payment: paymentLabel,
            method: method,
            status: 'جديد (قيد المراجعة)'
        };

        // Deduct stock locally and patch only the stock field in Firebase (without overwriting owner catalog/settings)
        cart.forEach(item => {
            const prod = findProductById(item.id);
            if (prod) {
                prod.stock = Math.max(0, prod.stock - item.qty);
                syncProductStockToCloud(prod);
            }
        });

        knownOrderIds.add(newOrder.id);
        orders.unshift(newOrder);
        localStorage.setItem('mario_orders', JSON.stringify(orders));
        localStorage.setItem('mario_products', JSON.stringify(products));

        // Wait for order to reach Firebase BEFORE mobile browser switches to WhatsApp
        await Promise.race([
            pushOrderToCloud(newOrder),
            new Promise(resolve => setTimeout(resolve, 2500))
        ]);

        const itemsDetailText = cart.map(i => `• ${i.name_ar} × ${i.qty} = ${i.price * i.qty} EGP`).join('\n');
        const waOrderMessage = `🛍️ *طلب جديد من متجر ${LOCKED_BRAND.brandLogo} Perfumes*
----------------------------------------
📦 *رقم الطلب:* ${newOrder.id}
📅 *التاريخ:* ${formattedDate}

👤 *اسم العميل:* ${custName}
📞 *رقم الموبايل:* ${custPhone}
📍 *العنوان:* ${custAddress}

🧴 *المنتجات المطلوبة:*
${itemsDetailText}

💰 *الإجمالي المستحق:* ${orderTotal} EGP
💳 *طريقة الدفع:* ${paymentLabel}
----------------------------------------
تم تسجيل الطلب في لوحة تحكم المتجر بنجاح.`;

        const ownerNum = cleanWhatsAppNumber(ownerWhatsApp);
        const waUrl = `https://api.whatsapp.com/send?phone=${ownerNum}&text=${encodeURIComponent(waOrderMessage)}`;

        cart = [];
        saveAndRenderCart();
        renderProducts();
        renderScentFinder();
        if (isOwnerAuthenticated()) renderAdmin();
        toggleCart();
        e.target.reset();
        handlePaymentChange();

        showOrderSuccessModal(newOrder, waUrl);
        window.open(waUrl, '_blank', 'noopener,noreferrer');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origBtnHtml;
        }
    }
}

function showOrderSuccessModal(order, waUrl) {
    const modal = document.getElementById('order-success-modal');
    const idEl = document.getElementById('order-success-id');
    const summaryEl = document.getElementById('order-success-summary');
    const waLinkEl = document.getElementById('order-success-wa-link');
    if (!modal) return;

    if (idEl) idEl.innerText = `${order.id} • ${order.date}`;
    if (summaryEl) {
        summaryEl.innerHTML = `
            <p><strong class="text-zinc-400">${currentLang === 'ar' ? 'العميل:' : 'Customer:'}</strong> ${escapeHtml(order.customer)}</p>
            <p><strong class="text-zinc-400">${currentLang === 'ar' ? 'المنتجات:' : 'Items:'}</strong> ${escapeHtml(order.items)}</p>
            <p><strong class="text-zinc-400">${currentLang === 'ar' ? 'الإجمالي:' : 'Total:'}</strong> <span class="gold-text font-bold">${order.total} EGP</span></p>
        `;
    }
    if (waLinkEl) waLinkEl.href = waUrl;
    modal.classList.remove('hidden');
}

function closeOrderSuccessModal() {
    const modal = document.getElementById('order-success-modal');
    if (modal) modal.classList.add('hidden');
}

// ==========================================
// NAVIGATION & ADMIN TABS
// ==========================================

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setAdminTab(tab) {
    currentAdminTab = tab;
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.admintab === tab);
    });

    const secCloud = document.getElementById('admin-sec-cloud');
    const secStats = document.getElementById('admin-sec-stats');
    const secSettings = document.getElementById('admin-sec-settings');
    const secProdForm = document.getElementById('admin-sec-product-form');
    const secProdTable = document.getElementById('admin-sec-products-table');
    const secOrders = document.getElementById('admin-sec-orders');

    const showAll = tab === 'all';
    if (secCloud) secCloud.classList.toggle('hidden', !(showAll || tab === 'settings'));
    if (secStats) secStats.classList.toggle('hidden', !showAll);
    if (secSettings) secSettings.classList.toggle('hidden', !(showAll || tab === 'settings'));
    if (secProdForm) secProdForm.classList.toggle('hidden', !(showAll || tab === 'products'));
    if (secProdTable) secProdTable.classList.toggle('hidden', !(showAll || tab === 'products'));
    if (secOrders) secOrders.classList.toggle('hidden', !(showAll || tab === 'orders'));
}

// ==========================================
// ADMIN ORDERS & INVENTORY MANAGEMENT
// ==========================================

function updateOrderStatus(orderId, newStatus) {
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = newStatus;
        localStorage.setItem('mario_orders', JSON.stringify(orders));
        renderAdmin();
        updateOrderStatusInCloud(orderId, newStatus);
        showToast(`تم تحديث حالة الطلب ${orderId}`, 'gold');
    }
}

function deleteOrder(orderId) {
    const confirmMsg = currentLang === 'ar'
        ? `هل أنت متأكد من حذف الطلب رقم ${orderId} نهائياً؟`
        : `Are you sure you want to permanently delete order ${orderId}?`;

    openAppConfirm(confirmMsg, () => {
        orders = orders.filter(o => o.id !== orderId);
        knownOrderIds.delete(orderId);
        localStorage.setItem('mario_orders', JSON.stringify(orders));
        renderAdmin();
        deleteOrderFromCloud(orderId);
        showToast(`تم حذف الطلب ${orderId}`, 'gold');
    });
}

function clearAllOrders() {
    if (orders.length === 0) {
        showToast(currentLang === 'ar' ? 'سجل الطلبات فارغ بالفعل!' : 'Orders log is already empty!', 'gold');
        return;
    }

    const confirmMsg = currentLang === 'ar'
        ? 'تحذير: هل أنت متأكد من مسح جميع الطلبات المسجلة بالكامل؟ لا يمكن التراجع عن هذا الإجراء.'
        : 'Warning: Are you sure you want to clear all recorded orders?';

    openAppConfirm(confirmMsg, () => {
        orders = [];
        knownOrderIds.clear();
        localStorage.setItem('mario_orders', JSON.stringify(orders));
        renderAdmin();
        clearAllOrdersInCloud();
        showToast(currentLang === 'ar' ? 'تم مسح سجل الطلبات بالكامل.' : 'All orders cleared successfully.', 'success');
    });
}

function contactCustomerWhatsApp(phone, orderId) {
    const num = cleanWhatsAppNumber(phone);
    const msg = encodeURIComponent(`مرحباً بك من متجر ${LOCKED_BRAND.brandLogo} للعطور! بخصوص طلبك رقم ${orderId}، نود إخبارك بأنه تم استلامه وجاري تجهيزه.`);
    window.open(`https://api.whatsapp.com/send?phone=${num}&text=${msg}`, '_blank', 'noopener,noreferrer');
}

function quickUpdateProduct(id, field, value) {
    const prod = findProductById(id);
    if (!prod) return;
    const numVal = Number(value);
    if (isNaN(numVal) || numVal < 0) return;
    prod[field] = numVal;
    markLocalDirty();
    localStorage.setItem('mario_products', JSON.stringify(products));
    renderProducts();
    renderScentFinder();
    updateDashboardStatsOnly();
    pushStoreDataToCloud();
    showToast('تم حفظ التعديل ومزامنته سحابياً ✓', 'success');
}

function updateDashboardStatsOnly() {
    const totalSales = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const totalStock = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const newOrdersCount = orders.filter(o => o.status === 'جديد (قيد المراجعة)').length;

    const statSalesEl = document.getElementById('stat-total-sales');
    const statOrdersEl = document.getElementById('stat-total-orders');
    const statStockEl = document.getElementById('stat-total-stock');
    const newOrdersBadge = document.getElementById('admin-new-orders-badge');

    if (statSalesEl) statSalesEl.innerText = `${totalSales} EGP`;
    if (statOrdersEl) statOrdersEl.innerText = orders.length;
    if (statStockEl) statStockEl.innerText = totalStock;

    if (newOrdersBadge) {
        if (newOrdersCount > 0) {
            newOrdersBadge.innerText = newOrdersCount;
            newOrdersBadge.classList.remove('hidden');
        } else {
            newOrdersBadge.classList.add('hidden');
        }
    }
}

function renderAdmin() {
    updateDashboardStatsOnly();
    updateCloudStatusBadge();

    const cloudInput = document.getElementById('cloud-endpoint-input');
    if (cloudInput) cloudInput.value = cloudEndpoint;

    const fieldMap = {
        'edit-hero-sub': defaultTexts.heroSub,
        'edit-upsell-name': defaultTexts.upsellName,
        'edit-upsell-price': defaultTexts.upsellPrice,
        'edit-vf-wallet': vfWallet,
        'edit-owner-pass': ownerPassword,
        'edit-owner-whatsapp': formatDisplayPhone(ownerWhatsApp)
    };

    Object.entries(fieldMap).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
    });

    updateWhatsAppLinks();

    const clearAllImgsBtn = document.getElementById('clear-all-images-btn');
    if (clearAllImgsBtn) {
        clearAllImgsBtn.classList.toggle('hidden', !products.some(p => hasValidImage(p)));
    }

    // Render Admin Products Table
    const prodTbody = document.getElementById('admin-products-table');
    if (prodTbody) {
        prodTbody.innerHTML = products.length ? products.map(p => {
            const safeId = escapeHtml(String(p.id));
            const hasImg = hasValidImage(p);
            return `
            <tr>
                <td class="py-3 font-bold text-white">
                    <div class="flex items-center gap-2.5">
                        ${hasImg
                            ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name_ar)}" class="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0">`
                            : `<span class="w-9 h-9 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center text-xs gold-text shrink-0" title="الشكل الافتراضي">🧴</span>`
                        }
                        <div>
                            <span>${escapeHtml(p.name_ar)}</span>
                            <span class="text-xs text-zinc-500 font-normal">(${escapeHtml(p.size || '50ml')})</span>
                        </div>
                    </div>
                </td>
                <td class="py-3 text-xs uppercase text-zinc-400">${escapeHtml(p.category)}</td>
                <td class="py-3">
                    <div class="flex items-center gap-1">
                        <input type="number" min="0" value="${Number(p.price)}" onchange="quickUpdateProduct('${safeId}', 'price', this.value)" class="w-20 bg-black/70 border border-white/10 focus:border-[#D4AF37] rounded-lg px-2 py-1 text-xs gold-text font-bold outline-none">
                        <span class="text-xs text-zinc-500">EGP</span>
                    </div>
                </td>
                <td class="py-3">
                    <input type="number" min="0" value="${Number(p.stock)}" onchange="quickUpdateProduct('${safeId}', 'stock', this.value)" class="w-16 bg-black/70 border border-white/10 focus:border-[#D4AF37] rounded-lg px-2 py-1 text-xs text-white outline-none">
                </td>
                <td class="py-3 flex flex-wrap gap-2">
                    <button type="button" onclick="editProduct('${safeId}')" class="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 rounded-lg text-amber-300 transition">تعديل كامل</button>
                    ${hasImg ? `<button type="button" onclick="removeProductImage('${safeId}')" class="text-xs bg-amber-950/50 hover:bg-amber-900/60 border border-amber-800/60 px-2.5 py-1 rounded-lg text-amber-200 transition">🖼️ حذف الصورة</button>` : ''}
                    <button type="button" onclick="deleteProduct('${safeId}')" class="text-xs bg-red-950/50 hover:bg-red-900/60 border border-red-900/50 px-2.5 py-1 rounded-lg text-red-400 transition">حذف</button>
                </td>
            </tr>`;
        }).join('') : `<tr><td colspan="5" class="py-6 text-center text-zinc-500">لا توجد عطور مضافة بعد</td></tr>`;
    }

    // Filter & Render Orders Table
    const orderFilterEl = document.getElementById('admin-order-filter');
    const orderFilter = orderFilterEl ? orderFilterEl.value : 'all';
    const filteredOrders = orderFilter === 'all' ? orders : orders.filter(o => o.status === orderFilter);

    const tbody = document.getElementById('orders-table-body');
    if (tbody) {
        tbody.innerHTML = filteredOrders.length ? filteredOrders.map(o => `
            <tr>
                <td class="py-3 font-mono gold-text">
                    ${escapeHtml(o.id)}<br>
                    <span class="text-[10px] text-zinc-500">${escapeHtml(o.date || '')}</span>
                </td>
                <td class="py-3 font-bold text-white">${escapeHtml(o.customer)}</td>
                <td class="py-3 text-xs text-zinc-400">${escapeHtml(o.phone)}<br>${escapeHtml(o.address)}</td>
                <td class="py-3 text-xs text-zinc-300 max-w-xs">${escapeHtml(o.items)}</td>
                <td class="py-3 font-bold gold-text whitespace-nowrap">${Number(o.total)} EGP</td>
                <td class="py-3 text-xs text-zinc-300">${escapeHtml(o.payment || '')}</td>
                <td class="py-3">
                    <select onchange="updateOrderStatus('${escapeHtml(o.id)}', this.value)" class="bg-black/70 border border-white/10 rounded-lg px-2 py-1 text-xs text-amber-300 outline-none">
                        <option value="جديد (قيد المراجعة)" ${o.status === 'جديد (قيد المراجعة)' ? 'selected' : ''}>جديد (قيد المراجعة)</option>
                        <option value="تم التأكيد" ${o.status === 'تم التأكيد' ? 'selected' : ''}>تم التأكيد</option>
                        <option value="جاري الشحن" ${o.status === 'جاري الشحن' ? 'selected' : ''}>جاري الشحن</option>
                        <option value="تم التسليم" ${o.status === 'تم التسليم' ? 'selected' : ''}>تم التسليم</option>
                        <option value="ملغي" ${o.status === 'ملغي' ? 'selected' : ''}>ملغي</option>
                    </select>
                </td>
                <td class="py-3">
                    <div class="flex items-center justify-center gap-1.5 flex-wrap">
                        <button onclick="contactCustomerWhatsApp('${escapeHtml(o.phone)}', '${escapeHtml(o.id)}')" class="text-xs bg-emerald-950/60 text-emerald-300 border border-emerald-800 hover:bg-emerald-900 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition" title="مراسلة الزبون على واتسابه">
                            <span>💬</span> <span>مراسلة</span>
                        </button>
                        <button onclick="deleteOrder('${escapeHtml(o.id)}')" class="text-xs bg-red-950/60 hover:bg-red-900/80 text-red-400 border border-red-800/80 px-2 py-1.5 rounded-lg flex items-center gap-1 transition" title="حذف هذا الطلب">
                            <span>🗑️</span> <span>حذف</span>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('') : `<tr><td colspan="8" class="py-8 text-center text-zinc-500">لا توجد طلبات مطابقة حالياً</td></tr>`;
    }
}

// ==========================================
// PRODUCT ADD / EDIT / DELETE
// ==========================================

function previewProductImage(event) {
    const file = event.target && event.target.files && event.target.files[0];
    const wrap = document.getElementById('new-image-preview-wrap');
    const img = document.getElementById('new-image-preview');
    if (!file || !wrap || !img) return;
    removeProductImageFlag = false;
    const reader = new FileReader();
    reader.onload = function(ev) {
        img.src = ev.target.result;
        wrap.classList.remove('hidden');
        wrap.classList.add('flex');
    };
    reader.readAsDataURL(file);
}

function clearFormProductImage(silent = false) {
    const fileInput = document.getElementById('new-image-file');
    const wrap = document.getElementById('new-image-preview-wrap');
    const img = document.getElementById('new-image-preview');
    const editIdEl = document.getElementById('edit-prod-id');
    const editId = editIdEl ? editIdEl.value : '';

    if (fileInput) fileInput.value = '';
    if (img) img.src = '';
    if (wrap) {
        wrap.classList.add('hidden');
        wrap.classList.remove('flex');
    }

    if (editId) {
        removeProductImageFlag = true;
        if (!silent) {
            const prod = findProductById(editId);
            if (prod && hasValidImage(prod)) {
                prod.image = '';
                markLocalDirty();
                localStorage.setItem('mario_products', JSON.stringify(products));
                renderProducts();
                renderScentFinder();
                renderAdmin();
                pushStoreDataToCloud();
            }
            showToast('تم حذف صورة العطر والعودة للزجاجة الافتراضية ✓', 'success');
        }
    }
}

function saveProduct(e) {
    e.preventDefault();
    const editId = document.getElementById('edit-prod-id').value;
    const fileInput = document.getElementById('new-image-file');

    const finalizeSave = (imgBase64) => {
        const cat = document.getElementById('new-cat').value;
        const catColor = cat === 'women' ? 'from-rose-950/60 to-black' : cat === 'men' ? 'from-amber-950/60 to-black' : 'from-zinc-800 to-black';
        const existingProd = editId ? findProductById(editId) : null;

        const prodData = {
            id: existingProd ? existingProd.id : (editId || Date.now()),
            name_ar: document.getElementById('new-name-ar').value.trim(),
            name_en: document.getElementById('new-name-en').value.trim() || document.getElementById('new-name-ar').value.trim(),
            price: Number(document.getElementById('new-price').value),
            stock: Number(document.getElementById('new-stock').value),
            category: cat,
            size: document.getElementById('new-size').value.trim() || "100ml EDP",
            notes_ar: document.getElementById('new-notes-ar').value.trim(),
            notes_en: document.getElementById('new-notes-en').value.trim() || document.getElementById('new-notes-ar').value.trim(),
            image: imgBase64,
            color: catColor
        };

        if (editId) {
            const idx = products.findIndex(p => String(p.id) === String(editId));
            if (idx !== -1) {
                if (!imgBase64) {
                    prodData.image = removeProductImageFlag ? '' : products[idx].image;
                }
                products[idx] = prodData;
            }
        } else {
            products.push(prodData);
        }

        markLocalDirty();
        localStorage.setItem('mario_products', JSON.stringify(products));
        renderProducts();
        renderScentFinder();
        renderAdmin();
        resetProductForm();
        pushStoreDataToCloud();
        showToast(editId ? 'تم تعديل العطر ونشره بنجاح!' : 'تمت إضافة العطر للمتجر ونشره بنجاح!', 'success');
    };

    if (fileInput && fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(ev) {
            finalizeSave(ev.target.result);
        };
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        finalizeSave('');
    }
}

function editProduct(id) {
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
    document.getElementById('product-form').scrollIntoView({ behavior: 'smooth' });
}

function resetProductForm() {
    const form = document.getElementById('product-form');
    if (form) form.reset();
    removeProductImageFlag = false;
    document.getElementById('edit-prod-id').value = '';
    document.getElementById('product-form-heading').innerText = 'إضافة عطر جديد للمتجر';
    document.getElementById('save-prod-btn').innerText = 'إضافة العطر';
    document.getElementById('cancel-edit-btn').classList.add('hidden');
    const wrap = document.getElementById('new-image-preview-wrap');
    if (wrap) {
        wrap.classList.add('hidden');
        wrap.classList.remove('flex');
    }
}

function removeProductImage(id) {
    const prod = findProductById(id);
    if (!prod || !hasValidImage(prod)) return;

    prod.image = '';
    markLocalDirty();
    localStorage.setItem('mario_products', JSON.stringify(products));

    const editIdEl = document.getElementById('edit-prod-id');
    if (editIdEl && String(editIdEl.value) === String(id)) {
        clearFormProductImage(true);
    }

    renderProducts();
    renderScentFinder();
    renderAdmin();
    pushStoreDataToCloud();
    showToast('تم حذف صورة العطر والعودة للزجاجة الافتراضية ✓', 'success');
}

function clearAllProductImages() {
    if (!products.some(p => hasValidImage(p))) return;
    openAppConfirm('هل أنت متأكد من حذف صور جميع العطور والعودة للزجاجة الافتراضية؟', () => {
        products.forEach(p => { p.image = ''; });
        markLocalDirty();
        localStorage.setItem('mario_products', JSON.stringify(products));

        const editIdEl = document.getElementById('edit-prod-id');
        if (editIdEl && editIdEl.value) {
            clearFormProductImage(true);
        }

        renderProducts();
        renderScentFinder();
        renderAdmin();
        pushStoreDataToCloud();
        showToast('تم حذف صور جميع العطور ومزامنة المتجر ✓', 'success');
    });
}

function deleteProduct(id) {
    openAppConfirm('هل أنت متأكد من حذف هذا العطر؟', () => {
        products = products.filter(p => String(p.id) !== String(id));
        markLocalDirty();
        localStorage.setItem('mario_products', JSON.stringify(products));
        renderProducts();
        renderScentFinder();
        renderAdmin();
        pushStoreDataToCloud();
        showToast('تم حذف العطر من المتجر', 'gold');
    });
}

function clearDemoProducts() {
    openAppConfirm('سيتم مسح جميع العطور الحالية لتبدأ بإضافة عطورك من الصفر. هل أنت متأكد؟', () => {
        products = [];
        markLocalDirty();
        localStorage.setItem('mario_products', JSON.stringify(products));
        renderProducts();
        renderScentFinder();
        renderAdmin();
        pushStoreDataToCloud();
        showToast('تم مسح جميع العطور', 'gold');
    });
}

// ==========================================
// SETTINGS, BACKUP & THEME
// ==========================================

function exportBackup() {
    const data = {
        ownerPassword,
        ownerWhatsApp,
        vfWallet,
        texts: defaultTexts,
        themeColor: savedThemeColor,
        products,
        orders
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MARIO_Store_Backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تنزيل النسخة الاحتياطية بنجاح 💾', 'success');
}

function changeThemeColor(hex) {
    savedThemeColor = hex;
    localStorage.setItem('mario_theme_color', hex);
    document.documentElement.style.setProperty('--primary-gold', hex);
    pushStoreDataToCloud();
    showToast('تم تحديث لون الهوية', 'success');
}

function saveStoreSettings() {
    const newWhatsApp = document.getElementById('edit-owner-whatsapp').value.trim();
    const newPass = document.getElementById('edit-owner-pass').value.trim();
    const newWallet = document.getElementById('edit-vf-wallet').value.trim();

    if (newWhatsApp) {
        ownerWhatsApp = cleanWhatsAppNumber(newWhatsApp);
        localStorage.setItem('mario_owner_whatsapp', ownerWhatsApp);
        document.getElementById('edit-owner-whatsapp').value = formatDisplayPhone(ownerWhatsApp);
    }
    if (newPass) {
        ownerPassword = newPass;
        localStorage.setItem('mario_owner_password', ownerPassword);
    }
    if (newWallet) {
        vfWallet = newWallet;
        localStorage.setItem('mario_vf_wallet', vfWallet);
        const vfDisp = document.getElementById('vf-wallet-display');
        if (vfDisp) vfDisp.innerText = vfWallet;
    }

    const heroSubEl = document.getElementById('edit-hero-sub');
    if (heroSubEl && heroSubEl.value.trim()) {
        defaultTexts.heroSub = heroSubEl.value.trim();
        localStorage.setItem('mario_hero_sub', defaultTexts.heroSub);
    }

    const upsellNameEl = document.getElementById('edit-upsell-name');
    if (upsellNameEl && upsellNameEl.value.trim()) {
        defaultTexts.upsellName = upsellNameEl.value.trim();
        localStorage.setItem('mario_upsell_name', defaultTexts.upsellName);
    }

    const upsellPriceEl = document.getElementById('edit-upsell-price');
    if (upsellPriceEl && upsellPriceEl.value !== '') {
        defaultTexts.upsellPrice = Number(upsellPriceEl.value);
        localStorage.setItem('mario_upsell_price', defaultTexts.upsellPrice);
    }

    applyCustomTexts();
    updateWhatsAppLinks();
    renderProducts();
    pushStoreDataToCloud();
    showToast(currentLang === 'ar' ? 'تم حفظ الإعدادات ومزامنتها بنجاح!' : 'Settings saved & synced successfully!', 'success');
}

function importBackup(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const data = JSON.parse(evt.target.result);
            if (data.products && Array.isArray(data.products) && data.products.length > 0) {
                products = data.products;
                localStorage.setItem('mario_products', JSON.stringify(products));
            }
            if (data.texts) {
                if (data.texts.heroSub) {
                    defaultTexts.heroSub = data.texts.heroSub;
                    localStorage.setItem('mario_hero_sub', defaultTexts.heroSub);
                }
                if (data.texts.upsellName) {
                    defaultTexts.upsellName = data.texts.upsellName;
                    localStorage.setItem('mario_upsell_name', defaultTexts.upsellName);
                }
                if (data.texts.upsellPrice !== undefined) {
                    defaultTexts.upsellPrice = Number(data.texts.upsellPrice);
                    localStorage.setItem('mario_upsell_price', defaultTexts.upsellPrice);
                }
            }
            if (data.themeColor) {
                savedThemeColor = data.themeColor;
                localStorage.setItem('mario_theme_color', savedThemeColor);
            }
            if (data.vfWallet) {
                vfWallet = data.vfWallet;
                localStorage.setItem('mario_vf_wallet', vfWallet);
            }
            if (data.orders && Array.isArray(data.orders) && data.orders.length > 0) {
                orders = data.orders;
                localStorage.setItem('mario_orders', JSON.stringify(orders));
                orders.forEach(o => {
                    if (o && o.id) knownOrderIds.add(o.id);
                    pushOrderToCloud(o);
                });
            }
            applyCustomTexts();
            renderProducts();
            renderScentFinder();
            if (isOwnerAuthenticated()) renderAdmin();
            pushStoreDataToCloud();
            showToast('تم استيراد المنتجات والإعدادات ومزامنتها بنجاح!', 'success');
        } catch (err) {
            showToast('عفواً، الملف الذي اخترته غير صالح أو به خطأ في التنسيق.', 'error');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}

function copyProductsCode() {
    const code = `const defaultProducts = ${JSON.stringify(products, null, 2)};`;
    navigator.clipboard.writeText(code).then(() => {
        showToast('تم نسخ كود المنتجات إلى الحافظة 📋', 'success');
    }).catch(() => {
        prompt('انسخ كود المنتجات يدوياً:', code);
    });
}

// ==========================================
// CLOUD SYNC SYSTEM (FIREBASE REALTIME DB)
// ==========================================

function formatFirebaseUrl(rawUrl) {
    let url = (rawUrl || '').trim();
    if (!url) return '';
    if (url.endsWith('/')) url = url.slice(0, -1);
    if (!url.endsWith('.json')) {
        url += '/mario_store_data.json';
    }
    return url;
}

function saveCloudEndpoint() {
    const input = document.getElementById('cloud-endpoint-input');
    const rawUrl = input ? input.value.trim() : '';
    const formattedUrl = formatFirebaseUrl(rawUrl);

    cloudEndpoint = formattedUrl;
    localStorage.setItem('mario_cloud_endpoint', formattedUrl);
    if (input) input.value = formattedUrl;
    updateCloudStatusBadge();

    if (formattedUrl) {
        pushStoreDataToCloud(true);
        if (isOwnerAuthenticated()) startOrdersLiveSync();
    } else {
        stopOrdersLiveSync();
        showToast('تم فصل المزامنة السحابية والعودة للتخزين المحلي فقط.', 'gold');
    }
}

function updateCloudStatusBadge() {
    const badge = document.getElementById('cloud-sync-status');
    if (!badge) return;
    if (cloudEndpoint) {
        badge.className = 'text-xs px-3 py-1 rounded-full border border-emerald-600 bg-emerald-950/60 text-emerald-300 flex items-center gap-1.5';
        badge.innerHTML = '<span>🟢</span> <span>متصل بالسحابة (يظهر للزوار فوراً)</span>';
    } else {
        badge.className = 'text-xs px-3 py-1 rounded-full border border-zinc-700 bg-zinc-900 text-zinc-400 flex items-center gap-1.5';
        badge.innerHTML = '<span>⚪</span> <span>غير متصل بالسحابة (تخزين محلي فقط)</span>';
    }
}

function syncProductStockToCloud(prod) {
    if (!cloudEndpoint || !prod) return;
    const idx = products.findIndex(p => String(p.id) === String(prod.id));
    if (idx === -1) return;
    const [basePath, queryPart] = cloudEndpoint.split('?');
    const qs = queryPart ? `?${queryPart}` : '';
    const prodUrl = `${basePath.replace(/\.json$/i, '')}/products/${idx}.json${qs}`;
    fetch(prodUrl, {
        method: 'PATCH',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: Number(prod.stock) })
    }).catch(err => console.error('Stock cloud patch error:', err));
}

function pushStoreDataToCloud(showAlert = false) {
    if (!cloudEndpoint) return;
    const payload = {
        products: products,
        texts: defaultTexts,
        themeColor: savedThemeColor,
        vfWallet: vfWallet,
        ownerWhatsApp: ownerWhatsApp,
        updatedAt: new Date().toISOString()
    };

    fetch(cloudEndpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        localStorage.removeItem('mario_local_dirty');
        if (showAlert) showToast('✅ تم الربط والمزامنة مع السحابة بنجاح!', 'success');
    })
    .catch(err => {
        console.error('Cloud Sync Error:', err);
        if (showAlert) showToast('❌ تعذر الاتصال بالسحابة. تأكد من رابط Firebase و Rules.', 'error');
    });
}

function fetchStoreDataFromCloud(showAlert = false) {
    if (!cloudEndpoint) return;
    if (!showAlert && localStorage.getItem('mario_local_dirty') === 'true') {
        pushStoreDataToCloud(false);
        return;
    }
    fetch(cloudEndpoint)
        .then(res => res.json())
        .then(data => {
            if (!data) {
                pushStoreDataToCloud(false);
                return;
            }
            if (Array.isArray(data) && data.length > 0) {
                products = data;
                localStorage.setItem('mario_products', JSON.stringify(products));
            } else if (typeof data === 'object') {
                if (data.products && Array.isArray(data.products)) {
                    products = data.products;
                    localStorage.setItem('mario_products', JSON.stringify(products));
                }
                if (data.texts) {
                    if (data.texts.heroSub) {
                        defaultTexts.heroSub = data.texts.heroSub;
                        localStorage.setItem('mario_hero_sub', defaultTexts.heroSub);
                    }
                    if (data.texts.upsellName) {
                        defaultTexts.upsellName = data.texts.upsellName;
                        localStorage.setItem('mario_upsell_name', defaultTexts.upsellName);
                    }
                    if (data.texts.upsellPrice !== undefined) {
                        defaultTexts.upsellPrice = Number(data.texts.upsellPrice);
                        localStorage.setItem('mario_upsell_price', defaultTexts.upsellPrice);
                    }
                }
                if (data.themeColor) {
                    savedThemeColor = data.themeColor;
                    localStorage.setItem('mario_theme_color', savedThemeColor);
                }
                if (data.vfWallet) {
                    vfWallet = data.vfWallet;
                    localStorage.setItem('mario_vf_wallet', vfWallet);
                }
                if (data.ownerWhatsApp) {
                    ownerWhatsApp = data.ownerWhatsApp;
                    localStorage.setItem('mario_owner_whatsapp', ownerWhatsApp);
                }
            }
            localStorage.removeItem('mario_local_dirty');
            applyCustomTexts();
            updateWhatsAppLinks();
            renderProducts();
            renderScentFinder();
            if (isOwnerAuthenticated()) renderAdmin();
            if (showAlert) showToast('✅ تم سحب أحدث البيانات من السحابة بنجاح!', 'success');
        })
        .catch(err => {
            console.log('Offline or Cloud Fetch Error, using local data.', err);
            if (showAlert) showToast('❌ تعذر سحب البيانات من السحابة.', 'error');
        });
}

// ==========================================
// FIREBASE ORDERS CLOUD SYNC (REALTIME MOBILE -> OWNER)
// ==========================================

function getOrdersCloudUrl(orderId = '') {
    if (!cloudEndpoint) return '';
    const [basePath, queryPart] = cloudEndpoint.split('?');
    const qs = queryPart ? `?${queryPart}` : '';
    const cleanBase = basePath.replace(/\.json$/i, '') + '_orders';
    if (orderId) {
        return `${cleanBase}/${encodeURIComponent(orderId)}.json${qs}`;
    }
    return `${cleanBase}.json${qs}`;
}

function updateOrdersLiveBadge(state = 'live') {
    const badge = document.getElementById('orders-live-sync-badge');
    if (!badge) return;
    if (state === 'live' && cloudEndpoint) {
        badge.className = 'text-xs text-emerald-300 bg-emerald-950/50 px-3 py-1 rounded-full border border-emerald-600/60 font-semibold flex items-center gap-1.5';
        badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span><span>بث مباشر للطلبات (Live)</span>';
    } else if (state === 'polling' && cloudEndpoint) {
        badge.className = 'text-xs text-amber-300 bg-amber-950/50 px-3 py-1 rounded-full border border-amber-600/60 font-semibold flex items-center gap-1.5';
        badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span><span>مزامنة تلقائية كل 6 ثوانٍ</span>';
    } else {
        badge.className = 'text-xs text-red-300 bg-red-950/50 px-3 py-1 rounded-full border border-red-600/60 font-semibold flex items-center gap-1.5';
        badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-red-400"></span><span>تعذر الاتصال بسحابة الطلبات</span>';
    }
}

function pushOrderToCloud(order) {
    const url = getOrdersCloudUrl(order && order.id);
    if (!url || !order) return Promise.resolve(false);
    const cleanOrder = { ...order };
    delete cleanOrder.pendingSync;

    return fetch(url, {
        method: 'PUT',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanOrder)
    })
    .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const localIdx = orders.findIndex(o => o.id === order.id);
        if (localIdx !== -1 && orders[localIdx].pendingSync) {
            delete orders[localIdx].pendingSync;
            localStorage.setItem('mario_orders', JSON.stringify(orders));
        }
        return true;
    })
    .catch(() => {
        const localIdx = orders.findIndex(o => o.id === order.id);
        if (localIdx !== -1) {
            orders[localIdx].pendingSync = true;
            localStorage.setItem('mario_orders', JSON.stringify(orders));
        }
        return false;
    });
}

function retryPendingOrdersSync() {
    const pending = orders.filter(o => o && o.pendingSync);
    pending.forEach(o => pushOrderToCloud(o));
}

function applyCloudOrdersSnapshot(data, notifyNew = false) {
    const pendingLocal = orders.filter(o => o && o.pendingSync);
    const cloudList = data && typeof data === 'object'
        ? (Array.isArray(data) ? data.filter(Boolean) : Object.values(data).filter(Boolean))
        : [];

    const newlyArrived = [];
    const mergedMap = new Map();

    cloudList.forEach(o => {
        if (o && o.id) {
            mergedMap.set(o.id, o);
            if (initialOrdersLoaded && !knownOrderIds.has(o.id)) {
                newlyArrived.push(o);
            }
            knownOrderIds.add(o.id);
        }
    });

    pendingLocal.forEach(o => {
        if (o && o.id && !mergedMap.has(o.id)) {
            mergedMap.set(o.id, o);
            knownOrderIds.add(o.id);
            pushOrderToCloud(o);
        }
    });

    initialOrdersLoaded = true;
    orders = Array.from(mergedMap.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    localStorage.setItem('mario_orders', JSON.stringify(orders));

    if (isOwnerAuthenticated()) renderAdmin();

    if (notifyNew && newlyArrived.length > 0) {
        playNewOrderChime();
        const latest = newlyArrived[0];
        showToast(`🔔 طلب جديد وارد (${latest.id}) من ${latest.customer} — ${latest.total} EGP`, 'success');
    }
}

function fetchOrdersFromCloud(showAlert = false, notifyNew = false) {
    const url = getOrdersCloudUrl();
    if (!url) return;

    fetch(url)
        .then(res => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        })
        .then(data => {
            applyCloudOrdersSnapshot(data, notifyNew);
            if (showAlert) showToast('✅ تم تحديث سجل الطلبات من السحابة بنجاح!', 'success');
        })
        .catch(() => {
            updateOrdersLiveBadge('error');
            if (showAlert) showToast('❌ تعذر سحب الطلبات من السحابة. تأكد من Rules في Firebase.', 'error');
        });
}

function startOrdersLiveSync() {
    stopOrdersLiveSync();
    const url = getOrdersCloudUrl();
    if (!url) return;

    // Initial HTTP fetch for immediate render
    fetchOrdersFromCloud(false, false);

    // Real-time Server-Sent Events (SSE) stream directly from Firebase Realtime Database
    if (typeof window.EventSource !== 'undefined') {
        try {
            ordersEventSource = new EventSource(url);

            ordersEventSource.addEventListener('put', (e) => {
                updateOrdersLiveBadge('live');
                const payload = JSON.parse(e.data);
                if (!payload) return;

                if (payload.path === '/') {
                    applyCloudOrdersSnapshot(payload.data, true);
                } else if (payload.path && payload.path.startsWith('/')) {
                    const orderId = decodeURIComponent(payload.path.slice(1));
                    if (payload.data && typeof payload.data === 'object') {
                        const isNew = initialOrdersLoaded && !knownOrderIds.has(orderId);
                        knownOrderIds.add(orderId);
                        const idx = orders.findIndex(o => o.id === orderId);
                        if (idx !== -1) orders[idx] = payload.data;
                        else orders.unshift(payload.data);
                        orders.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
                        localStorage.setItem('mario_orders', JSON.stringify(orders));
                        if (isOwnerAuthenticated()) renderAdmin();
                        if (isNew) {
                            playNewOrderChime();
                            showToast(`🔔 طلب جديد وارد (${payload.data.id}) من ${payload.data.customer} — ${payload.data.total} EGP`, 'success');
                        }
                    } else if (payload.data === null) {
                        knownOrderIds.delete(orderId);
                        orders = orders.filter(o => o.id !== orderId);
                        localStorage.setItem('mario_orders', JSON.stringify(orders));
                        if (isOwnerAuthenticated()) renderAdmin();
                    }
                }
            });

            ordersEventSource.addEventListener('patch', (e) => {
                updateOrdersLiveBadge('live');
                const payload = JSON.parse(e.data);
                if (!payload || !payload.data) return;

                if (payload.path === '/') {
                    Object.entries(payload.data).forEach(([id, val]) => {
                        if (val && typeof val === 'object') {
                            knownOrderIds.add(id);
                            const idx = orders.findIndex(o => o.id === id);
                            if (idx !== -1) orders[idx] = { ...orders[idx], ...val };
                            else orders.unshift(val);
                        }
                    });
                } else if (payload.path && payload.path.startsWith('/')) {
                    const orderId = decodeURIComponent(payload.path.slice(1));
                    const idx = orders.findIndex(o => o.id === orderId);
                    if (idx !== -1) {
                        orders[idx] = { ...orders[idx], ...payload.data };
                    }
                }
                localStorage.setItem('mario_orders', JSON.stringify(orders));
                if (isOwnerAuthenticated()) renderAdmin();
            });

            ordersEventSource.onerror = () => {
                updateOrdersLiveBadge('polling');
            };
        } catch (_) {
            updateOrdersLiveBadge('polling');
        }
    }

    // Fallback periodic sync every 6 seconds if SSE is interrupted
    ordersLiveTimer = setInterval(() => {
        const adminView = document.getElementById('admin-view');
        if (isOwnerAuthenticated() && adminView && !adminView.classList.contains('hidden')) {
            if (!ordersEventSource || ordersEventSource.readyState === EventSource.CLOSED) {
                updateOrdersLiveBadge('polling');
                fetchOrdersFromCloud(false, true);
            }
        }
    }, 6000);
}

function stopOrdersLiveSync() {
    if (ordersEventSource) {
        ordersEventSource.close();
        ordersEventSource = null;
    }
    if (ordersLiveTimer) {
        clearInterval(ordersLiveTimer);
        ordersLiveTimer = null;
    }
}

function updateOrderStatusInCloud(orderId, newStatus) {
    const url = getOrdersCloudUrl(orderId);
    if (!url) return;
    fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
    }).catch(err => console.error('Order status cloud sync error:', err));
}

function deleteOrderFromCloud(orderId) {
    const url = getOrdersCloudUrl(orderId);
    if (!url) return;
    fetch(url, { method: 'DELETE' }).catch(err => console.error('Order delete cloud sync error:', err));
}

function clearAllOrdersInCloud() {
    const url = getOrdersCloudUrl();
    if (!url) return;
    fetch(url, { method: 'DELETE' }).catch(err => console.error('Clear orders cloud sync error:', err));
}

// ==========================================
// FAQ ACCORDION
// ==========================================

function toggleFaq(btn) {
    const item = btn && btn.closest('.faq-item');
    if (!item) return;
    const answer = item.querySelector('.faq-answer');
    const isOpen = item.classList.contains('open');

    document.querySelectorAll('#faq-list .faq-item.open').forEach(openItem => {
        if (openItem !== item) {
            openItem.classList.remove('open');
            const ans = openItem.querySelector('.faq-answer');
            if (ans) ans.classList.add('hidden');
        }
    });

    item.classList.toggle('open', !isOpen);
    if (answer) answer.classList.toggle('hidden', isOpen);
}

// ==========================================
// MULTI-LANGUAGE TOGGLE (AR / EN)
// ==========================================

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
            ? 'ابحث باسم العطر أو النوتات (مثال: فانيليا، عود، برغموت)...'
            : 'Search by perfume name or notes (e.g., Vanilla, Oud, Bergamot)...';
    }

    if (currentLang === 'en') {
        const heroTagEl = document.getElementById('hero-tag-display');
        const heroTitleEl = document.getElementById('hero-title-display');
        const heroSubEl = document.getElementById('hero-sub-display');
        const heroCtaEl = document.getElementById('hero-cta-display');
        const colTitleEl = document.getElementById('collection-title-display');
        if (heroTagEl) heroTagEl.innerText = "SCENTS CRAFTED TO LAST";
        if (heroTitleEl) heroTitleEl.innerText = "Discover Your Signature Scent with MARIO";
        if (heroSubEl) heroSubEl.innerText = "Unique long-lasting luxury fragrances delivered to your doorstep with Cash on Delivery or Mobile Cash.";
        if (heroCtaEl) heroCtaEl.innerText = "Shop Collection";
        if (colTitleEl) colTitleEl.innerText = "MARIO Signature Collection";
    } else {
        applyCustomTexts();
    }

    updateWhatsAppLinks();
    renderProducts(currentFilter);
    renderScentFinder();
    saveAndRenderCart();
}

// ==========================================
// INITIAL BOOT & KEYBOARD SHORTCUTS
// ==========================================

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeAppConfirm();
        closeProductDetail();
        closeAdminAuth();
        closeOrderSuccessModal();
        const drawer = document.getElementById('cart-drawer');
        if (drawer && !drawer.classList.contains('hidden')) toggleCart();
    }
});

window.addEventListener('hashchange', handleAdminRoute);
window.addEventListener('online', retryPendingOrdersSync);

document.addEventListener('DOMContentLoaded', () => {
    ['mario_brand_logo', 'mario_hero_tag', 'mario_hero_title', 'mario_hero_cta', 'mario_collection_title', 'mario_footer_sub'].forEach(k => localStorage.removeItem(k));
    applyCustomTexts();
    updateWhatsAppLinks();
    renderProducts('all');
    renderScentFinder();
    saveAndRenderCart();
    handlePaymentChange();
    fetchStoreDataFromCloud();
    retryPendingOrdersSync();
    handleAdminRoute();
});
