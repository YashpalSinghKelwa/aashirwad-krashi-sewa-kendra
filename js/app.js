/* ==========================================================================
   Aashirwad Krashi Sewa Kendra — Shared Interactive Application Logic
   Handles: Bilingual Switcher (HI/EN), Products Catalog + Search/Filter,
   Enquiry Cart Drawer, Customer Auth, Seller Auth + Product Upload, WhatsApp Desk
   ========================================================================== */

(function () {
  const KEYS = {
    lang: "ashirwad_lang",
    sellerProducts: "ashirwad_seller_products_v1",
    cart: "ashirwad_cart_v1",
    customers: "ashirwad_customers_v1",
    activeCustomer: "ashirwad_active_customer_v1",
    sellers: "ashirwad_sellers_v1",
    activeSeller: "ashirwad_active_seller_v1",
    enquiries: "ashirwad_enquiries_v1"
  };

  const state = {
    lang: localStorage.getItem(KEYS.lang) || "hi",
    activeCategory: "all",
    searchQuery: "",
    activeAdvisoryTab: "soybean"
  };

  /* -------------------- Helpers -------------------- */
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function t(key) {
    const dict = window.I18N[state.lang] || window.I18N.hi;
    return dict[key] || (window.I18N.en && window.I18N.en[key]) || key;
  }

  function showToast(msg) {
    let el = document.getElementById("ashirwad-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "ashirwad-toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 2900);
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${window.ASHIRWAD_CONFIG.whatsappIntl}?text=${encodeURIComponent(text)}`;
  }

  /* -------------------- Product Catalog Store -------------------- */
  function getAllProducts() {
    const custom = readJSON(KEYS.sellerProducts, []);
    return [...custom, ...window.DEFAULT_PRODUCTS];
  }

  function getSellerProducts() {
    return readJSON(KEYS.sellerProducts, []);
  }

  function saveSellerProducts(list) {
    writeJSON(KEYS.sellerProducts, list);
  }

  /* -------------------- Auth Stores (Customer & Seller) -------------------- */
  function getCustomers() {
    const list = readJSON(KEYS.customers, []);
    if (!list.some((c) => c.phone === "9876543210")) {
      list.push({
        name: "रमेश पटेल (Demo Farmer)",
        phone: "9876543210",
        village: "रूपारखेड़ी / Roopakhedi",
        pin: "1234"
      });
      writeJSON(KEYS.customers, list);
    }
    return list;
  }

  function getActiveCustomer() {
    return readJSON(KEYS.activeCustomer, null);
  }

  function getSellers() {
    const list = readJSON(KEYS.sellers, []);
    if (!list.some((s) => s.phone === "9039692012")) {
      list.push({
        shopStaffName: "Aashirwad Owner (Shop Admin)",
        phone: "9039692012",
        pin: "2021"
      });
      writeJSON(KEYS.sellers, list);
    }
    return list;
  }

  function getActiveSeller() {
    return readJSON(KEYS.activeSeller, null);
  }

  /* -------------------- Cart Store -------------------- */
  function getCart() {
    return readJSON(KEYS.cart, []);
  }

  function saveCart(cart) {
    writeJSON(KEYS.cart, cart);
    updateHeaderBadges();
  }

  function addToCart(productId, packSize) {
    const prod = getAllProducts().find((p) => p.id === productId);
    if (!prod) return;
    const pack = packSize || (prod.packs && prod.packs[0]) || "500 ml";
    const cart = getCart();
    const existing = cart.find((item) => item.productId === productId && item.packSize === pack);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        productId: prod.id,
        name: prod.name,
        brand: prod.brand,
        packSize: pack,
        qty: 1,
        image: prod.image || "assets/images/products/bio-neem.jpg"
      });
    }
    saveCart(cart);
    renderCartDrawer();
    showToast(
      state.lang === "hi"
        ? `✅ ${prod.nameEn || prod.name} (${pack}) कार्ट में जोड़ा गया`
        : `✅ Added ${prod.nameEn || prod.name} (${pack}) to Enquiry Cart`
    );
  }

  function updateCartQty(index, delta) {
    const cart = getCart();
    if (!cart[index]) return;
    cart[index].qty += delta;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    }
    saveCart(cart);
    renderCartDrawer();
  }

  function removeFromCart(index) {
    const cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
    renderCartDrawer();
  }

  /* -------------------- Language & Static I18N Application -------------------- */
  function setLanguage(lang) {
    state.lang = lang === "en" ? "en" : "hi";
    localStorage.setItem(KEYS.lang, state.lang);
    document.documentElement.lang = state.lang === "hi" ? "hi" : "en";
    applyTranslations();
    renderAllDynamicSections();
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });
    document.querySelectorAll("[data-lang-hi][data-lang-en]").forEach((el) => {
      el.textContent = state.lang === "hi" ? el.getAttribute("data-lang-hi") : el.getAttribute("data-lang-en");
    });
    document.querySelectorAll("[data-ph-hi][data-ph-en]").forEach((el) => {
      el.placeholder = state.lang === "hi" ? el.getAttribute("data-ph-hi") : el.getAttribute("data-ph-en");
    });
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === state.lang);
    });
    updateHeaderBadges();
  }

  function updateHeaderBadges() {
    const cart = getCart();
    const totalCount = cart.reduce((acc, item) => acc + item.qty, 0);
    document.querySelectorAll(".cart-badge").forEach((b) => {
      b.textContent = String(totalCount);
    });

    const customer = getActiveCustomer();
    const custBtn = document.getElementById("nav-customer-btn");
    if (custBtn) {
      const label = custBtn.querySelector(".pill-label");
      if (customer) {
        if (label) label.textContent = customer.name.split(" ")[0];
        custBtn.title = `${customer.name} (${customer.village})`;
      } else if (label) {
        label.textContent = t("btnCustomerLogin");
      }
    }

    const seller = getActiveSeller();
    const sellerBtn = document.getElementById("nav-seller-btn");
    if (sellerBtn) {
      const label = sellerBtn.querySelector(".pill-label");
      if (seller) {
        if (label) {
          label.textContent = state.lang === "hi" ? "विक्रेता डैशबोर्ड" : "Seller Dashboard";
        }
      } else if (label) {
        label.textContent = t("btnSellerPortal");
      }
    }
  }

  /* -------------------- Shared Modals & Drawers Injection -------------------- */
  function injectSharedOverlays() {
    if (document.getElementById("ashirwad-shared-overlays")) return;

    const villageOptions = window.ASHIRWAD_CONFIG.villages
      .map((v) => `<option value="${escapeHtml(v.hi)} (${escapeHtml(v.en)})">${escapeHtml(v.hi)} (${escapeHtml(v.en)})</option>`)
      .join("");

    const wrapper = document.createElement("div");
    wrapper.id = "ashirwad-shared-overlays";
    wrapper.innerHTML = `
      <!-- Floating Quick Action Buttons -->
      <div class="floating-cta" aria-label="Quick Contact Actions">
        <a class="float-btn wa" target="_blank" rel="noopener" href="${buildWhatsAppUrl("नमस्ते आशीर्वाद कृषि सेवा केंद्र, मुझे फसल और कीटनाशक के बारे में सलाह चाहिए।")}">
          <span>💬</span><span class="txt">${state.lang === "hi" ? "WhatsApp सलाह" : "WhatsApp Help"}</span>
        </a>
        <a class="float-btn call" href="tel:+91${window.ASHIRWAD_CONFIG.phoneRaw}">
          <span>📞</span><span class="txt">${window.ASHIRWAD_CONFIG.phoneDisplay}</span>
        </a>
      </div>

      <!-- Slide-Over Cart Drawer -->
      <div id="cart-drawer" class="drawer-backdrop" aria-hidden="true">
        <div class="drawer-panel" role="dialog" aria-label="Enquiry Cart">
          <div class="modal-header">
            <h3 data-lang-hi="🛒 आपका ऑर्डर / भाव पूछताछ कार्ट" data-lang-en="🛒 Your Enquiry Cart">🛒 आपका ऑर्डर / भाव पूछताछ कार्ट</h3>
            <button type="button" class="modal-close" data-close-drawer>&times;</button>
          </div>
          <div id="cart-items-container" class="drawer-items"></div>
          <div class="drawer-footer">
            <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;font-weight:700;color:var(--slate-800);">
              <input type="checkbox" id="cart-bulk-check">
              <span data-lang-hi="बड़ा / थोक किसान ऑर्डर (Bulk Order Enquiry)" data-lang-en="Bulk / Large Farmer Order Enquiry">बड़ा / थोक किसान ऑर्डर (Bulk Order Enquiry)</span>
            </label>
            <input type="text" id="cart-customer-name" class="form-control" data-ph-hi="आपका नाम और गाँव (जैसे: रामप्रसाद, रूपारखेड़ी)" data-ph-en="Your Name & Village (e.g. Ramprasad, Roopakhedi)" placeholder="आपका नाम और गाँव (जैसे: रामप्रसाद, रूपारखेड़ी)">
            <p style="font-size:0.78rem;color:var(--slate-600);" data-lang-hi="ℹ️ कीमत फोन/WhatsApp पर कन्फर्म होगी · दुकान से पिकअप (8 AM – 8 PM)" data-lang-en="ℹ️ Rates confirmed via Call/WhatsApp · Shop Pickup Only (8 AM – 8 PM)">
              ℹ️ कीमत फोन/WhatsApp पर कन्फर्म होगी · दुकान से पिकअप (8 AM – 8 PM)
            </p>
            <button type="button" id="cart-whatsapp-btn" class="btn btn-whatsapp">
              💬 <span data-lang-hi="WhatsApp पर भाव व उपलब्धता पूछें" data-lang-en="Send Enquiry on WhatsApp">WhatsApp पर भाव व उपलब्धता पूछें</span>
            </button>
            <a href="tel:+91${window.ASHIRWAD_CONFIG.phoneRaw}" class="btn btn-primary">
              📞 <span data-lang-hi="सीधे दुकान पर कॉल करें (${window.ASHIRWAD_CONFIG.phoneDisplay})" data-lang-en="Call Seller for Price (${window.ASHIRWAD_CONFIG.phoneDisplay})">सीधे दुकान पर कॉल करें (${window.ASHIRWAD_CONFIG.phoneDisplay})</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Product Detail Modal -->
      <div id="product-detail-modal" class="modal-backdrop" aria-hidden="true">
        <div class="modal-card wide" role="dialog" aria-label="Product Information">
          <div class="modal-header">
            <h3 id="detail-modal-title">Product Details</h3>
            <button type="button" class="modal-close" data-close-modal="product-detail-modal">&times;</button>
          </div>
          <div id="detail-modal-body" class="modal-body"></div>
        </div>
      </div>

      <!-- Customer Login / Sign Up Modal -->
      <div id="customer-auth-modal" class="modal-backdrop" aria-hidden="true">
        <div class="modal-card" role="dialog" aria-label="Customer Login and Sign Up">
          <div class="modal-header">
            <h3 data-lang-hi="👨‍🌾 किसान / ग्राहक खाता (Customer Login)" data-lang-en="👨‍🌾 Farmer / Customer Account">👨‍🌾 किसान / ग्राहक खाता (Customer Login)</h3>
            <button type="button" class="modal-close" data-close-modal="customer-auth-modal">&times;</button>
          </div>
          <div id="customer-modal-body" class="modal-body">
            <div id="customer-logged-in-view" style="display:none;"></div>
            <div id="customer-auth-forms">
              <div class="auth-tabs">
                <button type="button" class="auth-tab active" data-cust-tab="login" data-lang-hi="लॉगिन (Login)" data-lang-en="Login">लॉगिन (Login)</button>
                <button type="button" class="auth-tab" data-cust-tab="signup" data-lang-hi="नया खाता (Sign Up)" data-lang-en="Sign Up">नया खाता (Sign Up)</button>
              </div>
              <div class="demo-hint">
                <strong data-lang-hi="त्वरित डेमो किसान लॉगिन:" data-lang-en="Quick Demo Farmer Login:">त्वरित डेमो किसान लॉगिन:</strong>
                9876543210 / PIN: 1234
                <button type="button" id="demo-customer-btn" class="btn btn-sm btn-green" style="margin-left:8px;padding:4px 10px;">1-Click Demo</button>
              </div>
              <form id="customer-login-form">
                <div class="form-group">
                  <label data-lang-hi="मोबाइल नंबर (10 अंक)" data-lang-en="Mobile Number (10 digits)">मोबाइल नंबर (10 अंक)</label>
                  <input type="tel" id="cust-login-phone" class="form-control" required pattern="[0-9]{10}" placeholder="9876543210">
                </div>
                <div class="form-group">
                  <label data-lang-hi="4-अंक पिन / पासवर्ड" data-lang-en="4-Digit PIN / Password">4-अंक पिन / पासवर्ड</label>
                  <input type="password" id="cust-login-pin" class="form-control" required placeholder="****">
                </div>
                <button type="submit" class="btn btn-green" style="width:100%;" data-lang-hi="ग्राहक लॉगिन करें" data-lang-en="Login as Farmer">ग्राहक लॉगिन करें</button>
              </form>
              <form id="customer-signup-form" style="display:none;">
                <div class="form-group">
                  <label data-lang-hi="आपका पूरा नाम" data-lang-en="Full Name">आपका पूरा नाम</label>
                  <input type="text" id="cust-signup-name" class="form-control" required placeholder="जैसे: राजेश पाटीदार">
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="मोबाइल नंबर" data-lang-en="Mobile Number">मोबाइल नंबर</label>
                    <input type="tel" id="cust-signup-phone" class="form-control" required pattern="[0-9]{10}" placeholder="10 अंकों का नंबर">
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="पिन / पासवर्ड बनाएं" data-lang-en="Create PIN / Password">पिन / पासवर्ड बनाएं</label>
                    <input type="password" id="cust-signup-pin" class="form-control" required minlength="4" placeholder="कम से कम 4 अक्षर">
                  </div>
                </div>
                <div class="form-group">
                  <label data-lang-hi="आपका गाँव" data-lang-en="Your Village">आपका गाँव</label>
                  <select id="cust-signup-village" class="form-control">
                    ${villageOptions}
                    <option value="अन्य आसपास का गाँव (Other Village)">अन्य आसपास का गाँव (Other Village)</option>
                  </select>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;" data-lang-hi="ग्राहक खाता बनाएं" data-lang-en="Create Farmer Account">ग्राहक खाता बनाएं</button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <!-- Seller Login / Sign Up & Product Upload Portal Modal -->
      <div id="seller-portal-modal" class="modal-backdrop" aria-hidden="true">
        <div class="modal-card wide" role="dialog" aria-label="Seller Portal and Product Upload">
          <div class="modal-header">
            <h3 data-lang-hi="🏪 विक्रेता पोर्टल व नया उत्पाद अपलोड (Seller Portal)" data-lang-en="🏪 Seller Login & Product Upload Portal">🏪 विक्रेता पोर्टल व नया उत्पाद अपलोड (Seller Portal)</h3>
            <button type="button" class="modal-close" data-close-modal="seller-portal-modal">&times;</button>
          </div>
          <div class="modal-body">
            <div id="seller-auth-view">
              <div class="auth-tabs">
                <button type="button" class="auth-tab active" data-seller-tab="login" data-lang-hi="विक्रेता लॉगिन (Seller Login)" data-lang-en="Seller Login">विक्रेता लॉगिन (Seller Login)</button>
                <button type="button" class="auth-tab" data-seller-tab="signup" data-lang-hi="नया विक्रेता पंजीयन (Sign Up)" data-lang-en="Seller Sign Up">नया विक्रेता पंजीयन (Sign Up)</button>
              </div>
              <div class="demo-hint">
                <strong data-lang-hi="दुकान मालिक / परीक्षक डेमो लॉगिन:" data-lang-en="Shop Owner / Evaluator Demo Login:">दुकान मालिक / परीक्षक डेमो लॉगिन:</strong>
                Phone: <code>9039692012</code> · PIN: <code>2021</code>
                <button type="button" id="demo-seller-btn" class="btn btn-sm btn-primary" style="margin-left:8px;padding:4px 10px;">1-Click Owner Login</button>
              </div>
              <form id="seller-login-form">
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="रजिस्टर्ड मोबाइल नंबर" data-lang-en="Seller Mobile Number">रजिस्टर्ड मोबाइल नंबर</label>
                    <input type="tel" id="seller-login-phone" class="form-control" required pattern="[0-9]{10}" placeholder="9039692012">
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="पिन / पासवर्ड" data-lang-en="PIN / Password">पिन / पासवर्ड</label>
                    <input type="password" id="seller-login-pin" class="form-control" required placeholder="2021">
                  </div>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;" data-lang-hi="विक्रेता डैशबोर्ड खोलें" data-lang-en="Login to Seller Dashboard">विक्रेता डैशबोर्ड खोलें</button>
              </form>
              <form id="seller-signup-form" style="display:none;">
                <div class="form-group">
                  <label data-lang-hi="दुकान / विक्रेता का नाम" data-lang-en="Shop / Seller Staff Name">दुकान / विक्रेता का नाम</label>
                  <input type="text" id="seller-signup-name" class="form-control" required placeholder="जैसे: आशीर्वाद स्टाफ">
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="मोबाइल नंबर" data-lang-en="Mobile Number">मोबाइल नंबर</label>
                    <input type="tel" id="seller-signup-phone" class="form-control" required pattern="[0-9]{10}" placeholder="10 अंकों का नंबर">
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="पिन / पासवर्ड" data-lang-en="PIN / Password">पिन / पासवर्ड</label>
                    <input type="password" id="seller-signup-pin" class="form-control" required minlength="4" placeholder="कम से कम 4 अक्षर">
                  </div>
                </div>
                <button type="submit" class="btn btn-green" style="width:100%;" data-lang-hi="विक्रेता खाता बनाएं" data-lang-en="Register Seller Account">विक्रेता खाता बनाएं</button>
              </form>
            </div>

            <div id="seller-dashboard-view" style="display:none;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-bottom:14px;margin-bottom:16px;border-bottom:1px solid var(--slate-200);">
                <div>
                  <strong id="seller-welcome-name" style="font-size:1.05rem;color:var(--green-900);"></strong>
                  <p style="font-size:0.82rem;color:var(--slate-600);" data-lang-hi="यहाँ से नया कीटनाशक या जैविक उत्पाद सीधे वेबसाइट कैटलॉग में जोड़ें।" data-lang-en="Upload new agricultural products directly to the live store catalog.">यहाँ से नया कीटनाशक या जैविक उत्पाद सीधे वेबसाइट कैटलॉग में जोड़ें।</p>
                </div>
                <button type="button" id="seller-logout-btn" class="btn btn-sm btn-outline" data-lang-hi="लॉगआउट" data-lang-en="Logout">लॉगआउट</button>
              </div>

              <form id="seller-upload-form" style="background:var(--bg-page);padding:16px;border-radius:var(--radius-md);border:1px solid var(--slate-200);margin-bottom:20px;">
                <h4 style="margin-bottom:12px;color:var(--saffron-700);" data-lang-hi="➕ बेचने के लिए नया उत्पाद अपलोड करें (Product Upload)" data-lang-en="➕ Upload New Product for Sale">➕ बेचने के लिए नया उत्पाद अपलोड करें (Product Upload)</h4>
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="उत्पाद का नाम *" data-lang-en="Product Name *">उत्पाद का नाम *</label>
                    <input type="text" id="up-name" class="form-control" required placeholder="जैसे: Coragen / Profex Super">
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="कंपनी / ब्रांड *" data-lang-en="Brand / Company *">कंपनी / ब्रांड *</label>
                    <input type="text" id="up-brand" class="form-control" required placeholder="जैसे: FMC / Nagarjuna">
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="श्रेणी (Category)" data-lang-en="Category">श्रेणी (Category)</label>
                    <select id="up-category" class="form-control">
                      <option value="insecticide">कीटनाशक (Insecticide)</option>
                      <option value="bio">जैविक / Bio-Pesticide</option>
                      <option value="fungicide">फफूंदनाशक (Fungicide)</option>
                      <option value="herbicide">खरपतवारनाशक (Herbicide)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="टेक्निकल कंटेंट (रसायन)" data-lang-en="Technical Ingredient">टेक्निकल कंटेंट (रसायन)</label>
                    <input type="text" id="up-tech" class="form-control" required placeholder="जैसे: Chlorantraniliprole 18.5% SC">
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="फसलें (कॉमा से लिखें)" data-lang-en="Recommended Crops">फसलें (कॉमा से लिखें)</label>
                    <input type="text" id="up-crops" class="form-control" required placeholder="सोयाबीन, गेहूँ, सब्ज़ियाँ">
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="लक्षित कीट / बीमारी" data-lang-en="Target Pests / Diseases">लक्षित कीट / बीमारी</label>
                    <input type="text" id="up-pests" class="form-control" required placeholder="इल्ली, माहू, सफेद मक्खी">
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label data-lang-hi="डोज़ / मात्रा प्रति एकड़" data-lang-en="Dosage per Acre">डोज़ / मात्रा प्रति एकड़</label>
                    <input type="text" id="up-dosage" class="form-control" required placeholder="जैसे: 60 मिली / एकड़">
                  </div>
                  <div class="form-group">
                    <label data-lang-hi="उपलब्ध पैक साइज़ (कॉमा से)" data-lang-en="Pack Sizes (comma-separated)">उपलब्ध पैक साइज़ (कॉमा से)</label>
                    <input type="text" id="up-packs" class="form-control" value="100 ml, 250 ml, 500 ml, 1 Litre">
                  </div>
                </div>
                <div class="form-group">
                  <label data-lang-hi="उत्पाद फोटो अपलोड करें (वैकल्पिक)" data-lang-en="Upload Product Photo (Optional)">उत्पाद फोटो अपलोड करें (वैकल्पिक)</label>
                  <input type="file" id="up-image" class="form-control" accept="image/*">
                  <img id="up-image-preview" alt="Preview" style="display:none;width:84px;height:84px;object-fit:contain;margin-top:8px;border:1px solid var(--slate-300);border-radius:8px;background:#fff;">
                </div>
                <button type="submit" class="btn btn-green" style="width:100%;" data-lang-hi="वेबसाइट पर उत्पाद लाइव करें" data-lang-en="Publish Product to Website">वेबसाइट पर उत्पाद लाइव करें</button>
              </form>

              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                  <h4 data-lang-hi="📦 विक्रेता द्वारा अपलोड किए गए उत्पाद" data-lang-en="📦 Seller-Uploaded Products">📦 विक्रेता द्वारा अपलोड किए गए उत्पाद</h4>
                  <span id="seller-upload-count" class="badge badge-green">0</span>
                </div>
                <div id="seller-uploaded-list" style="display:grid;gap:10px;"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper);
  }

  /* -------------------- Render Product Cards -------------------- */
  function createProductCardHTML(p) {
    const isHi = state.lang === "hi";
    const badge = isHi ? (p.badgeHi || "उपलब्ध") : (p.badgeEn || "Available");
    const pests = isHi ? p.pestsHi : p.pestsEn;
    const cropsDisplay = (p.crops || [])
      .filter((c) => (isHi ? /[^\x00-\x7F]/.test(c) : /^[\x00-\x7F]+$/.test(c)))
      .join(", ") || (p.crops || []).join(", ");
    const packs = p.packs && p.packs.length ? p.packs : ["250 ml", "500 ml"];
    const packOpts = packs.map((sz) => `<option value="${escapeHtml(sz)}">${escapeHtml(sz)}</option>`).join("");

    return `
      <article class="product-card" data-product-id="${escapeHtml(p.id)}">
        <div class="product-media">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">
          <div class="product-badges">
            <span class="badge ${p.category === "bio" ? "badge-green" : "badge-saffron"}">${escapeHtml(badge)}</span>
            ${p.sellerUploaded ? `<span class="badge badge-dark">${isHi ? "नया स्टॉक" : "Seller Added"}</span>` : ""}
          </div>
        </div>
        <div class="product-body">
          <div class="product-brand">${escapeHtml(p.brand)}</div>
          <h3 class="product-title">${escapeHtml(isHi ? p.name : (p.nameEn || p.name))}</h3>
          <div class="product-tech">${escapeHtml(p.technical)}</div>
          <p class="product-meta">
            <strong>${isHi ? "फ़सलें:" : "Crops:"}</strong> ${escapeHtml(cropsDisplay)}<br>
            <strong>${isHi ? "कीट नियंत्रण:" : "Targets:"}</strong> ${escapeHtml(pests)}
          </p>
          <div class="product-pack-row">
            <label>${t("packLabel")}</label>
            <select class="pack-select" data-pack-for="${escapeHtml(p.id)}">${packOpts}</select>
          </div>
          <div class="price-call-banner">
            <span>📞 ${t("callForPrice")}</span>
            <span>${window.ASHIRWAD_CONFIG.phoneDisplay}</span>
          </div>
          <div class="product-actions">
            <button type="button" class="btn btn-sm btn-green" data-add-cart="${escapeHtml(p.id)}">
              🛒 ${t("btnAddCart")}
            </button>
            <a href="tel:+91${window.ASHIRWAD_CONFIG.phoneRaw}" class="btn btn-sm btn-primary">
              📞 ${t("btnCallSeller")}
            </a>
          </div>
          <div class="product-actions-secondary">
            <button type="button" class="btn btn-sm btn-outline" data-view-product="${escapeHtml(p.id)}">
              ℹ️ ${t("btnDetails")}
            </button>
            <a target="_blank" rel="noopener" href="${buildWhatsAppUrl(`नमस्ते, मुझे ${p.name} (${p.technical}) के भाव और छिड़काव की जानकारी चाहिए।`)}" class="btn btn-sm btn-whatsapp">
              💬 ${t("btnWaProduct")}
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function renderFeaturedProducts() {
    const grid = document.getElementById("featured-products-grid");
    if (!grid) return;
    const all = getAllProducts();
    const list = all.slice(0, 6);
    grid.innerHTML = list.map(createProductCardHTML).join("");
  }

  function renderFullCatalog() {
    const grid = document.getElementById("catalog-products-grid");
    if (!grid) return;
    const q = state.searchQuery.trim().toLowerCase();
    const cat = state.activeCategory;
    const all = getAllProducts();

    const filtered = all.filter((p) => {
      let catMatch = true;
      if (cat === "insecticide") catMatch = p.category === "insecticide";
      else if (cat === "bio") catMatch = p.category === "bio";
      else if (cat === "soybean") catMatch = (p.crops || []).some((c) => /soybean|सोयाबीन/i.test(c));
      else if (cat === "wheat") catMatch = (p.crops || []).some((c) => /wheat|गेहूँ/i.test(c));
      else if (cat === "seller") catMatch = Boolean(p.sellerUploaded);

      if (!catMatch) return false;
      if (!q) return true;

      const haystack = [
        p.name,
        p.nameEn,
        p.brand,
        p.technical,
        p.pestsHi,
        p.pestsEn,
        ...(p.crops || [])
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    const countEl = document.getElementById("catalog-count-label");
    if (countEl) {
      countEl.textContent =
        state.lang === "hi"
          ? `दिखाए जा रहे उत्पाद: ${filtered.length}`
          : `Showing ${filtered.length} product(s)`;
    }

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="info-box" style="grid-column:1/-1;text-align:center;">
          <h3>${state.lang === "hi" ? "कोई उत्पाद नहीं मिला" : "No matching products found"}</h3>
          <p style="color:var(--slate-600);margin:8px 0 16px;">${
            state.lang === "hi"
              ? "कृपया दूसरा नाम खोजें या सीधे फोन/WhatsApp पर दवाई की उपलब्धता पूछें।"
              : "Try another search term or ask us directly on Call/WhatsApp."
          }</p>
          <a target="_blank" rel="noopener" href="${buildWhatsAppUrl("नमस्ते, मुझे एक दवाई की उपलब्धता पूछनी है।")}" class="btn btn-whatsapp">💬 WhatsApp Enquiry</a>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(createProductCardHTML).join("");
  }

  /* -------------------- Product Detail Modal -------------------- */
  function openProductDetailModal(productId) {
    const prod = getAllProducts().find((p) => p.id === productId);
    if (!prod) return;
    const isHi = state.lang === "hi";
    const modal = document.getElementById("product-detail-modal");
    document.getElementById("detail-modal-title").textContent = isHi ? prod.name : (prod.nameEn || prod.name);

    const packs = (prod.packs || ["250 ml", "500 ml"])
      .map((sz) => `<option value="${escapeHtml(sz)}">${escapeHtml(sz)}</option>`)
      .join("");

    document.getElementById("detail-modal-body").innerHTML = `
      <div class="two-col" style="align-items:center;">
        <div style="background:#fff;border:1px solid var(--slate-200);border-radius:var(--radius-lg);padding:20px;text-align:center;">
          <img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" style="max-height:280px;margin:0 auto;object-fit:contain;">
        </div>
        <div style="display:grid;gap:12px;">
          <span class="badge badge-saffron" style="justify-self:start;">${escapeHtml(prod.brand)}</span>
          <h2 style="font-size:1.35rem;color:var(--slate-900);">${escapeHtml(isHi ? prod.name : (prod.nameEn || prod.name))}</h2>
          <div class="product-tech">${escapeHtml(prod.technical)}</div>
          <p style="font-size:0.92rem;"><strong>${isHi ? "प्रमुख फसलें:" : "Recommended Crops:"}</strong> ${escapeHtml((prod.crops || []).join(", "))}</p>
          <p style="font-size:0.92rem;"><strong>${isHi ? "नियंत्रण:" : "Target Pests:"}</strong> ${escapeHtml(isHi ? prod.pestsHi : prod.pestsEn)}</p>
          <p style="font-size:0.92rem;"><strong>${isHi ? "मात्रा (लेबल अनुसार):" : "Label Dosage:"}</strong> ${escapeHtml(isHi ? prod.dosageHi : prod.dosageEn)}</p>
          <div class="demo-hint" style="margin:0;">
            <strong>${isHi ? "🌦️ मौसम व घोल सलाह:" : "🌦️ Weather & Spray Note:"}</strong>
            <span>${escapeHtml(isHi ? (prod.weatherTipHi || "साफ पानी में सही घोल बनाएं।") : (prod.weatherTipEn || "Prepare clean solution per label instructions."))}</span>
          </div>
          <div class="product-pack-row">
            <label>${t("packLabel")}</label>
            <select id="modal-pack-select" class="pack-select">${packs}</select>
          </div>
          <div class="product-actions">
            <button type="button" class="btn btn-green" id="modal-add-cart-btn">🛒 ${t("btnAddCart")}</button>
            <a href="tel:+91${window.ASHIRWAD_CONFIG.phoneRaw}" class="btn btn-primary">📞 ${t("callForPrice")}</a>
          </div>
          <a target="_blank" rel="noopener" href="${buildWhatsAppUrl(`नमस्ते, मुझे ${prod.name} (${prod.technical}) के भाव और अपनी फसल के हिसाब से डोज़ पूछनी है।`)}" class="btn btn-whatsapp">
            💬 ${isHi ? "WhatsApp पर डोज़ व भाव पूछें" : "Ask Dosage & Rate on WhatsApp"}
          </a>
        </div>
      </div>
    `;

    document.getElementById("modal-add-cart-btn").onclick = () => {
      const sz = document.getElementById("modal-pack-select").value;
      addToCart(prod.id, sz);
    };

    openModal("product-detail-modal");
  }

  /* -------------------- Cart Drawer Rendering & WhatsApp Checkout -------------------- */
  function renderCartDrawer() {
    const container = document.getElementById("cart-items-container");
    if (!container) return;
    const cart = getCart();
    const isHi = state.lang === "hi";

    const customer = getActiveCustomer();
    const nameInput = document.getElementById("cart-customer-name");
    if (customer && nameInput && !nameInput.value) {
      nameInput.value = `${customer.name} (${customer.village})`;
    }

    if (!cart.length) {
      container.innerHTML = `
        <div style="text-align:center;padding:40px 16px;color:var(--slate-500);">
          <div style="font-size:2.4rem;margin-bottom:10px;">🛒</div>
          <h4 style="color:var(--slate-800);margin-bottom:6px;">${isHi ? "आपका कार्ट अभी खाली है" : "Your enquiry cart is empty"}</h4>
          <p style="font-size:0.88rem;">${isHi ? "कीटनाशक चुनें, पैक साइज़ सेलेक्ट करें और कार्ट में जोड़ें।" : "Select any product pack size and add it to send a quick enquiry."}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = cart
      .map(
        (item, idx) => `
        <div class="cart-item">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
          <div class="cart-item-info">
            <h4>${escapeHtml(item.name)}</h4>
            <p>${escapeHtml(item.brand)} · <strong>${escapeHtml(item.packSize)}</strong> · ${isHi ? "भाव: कॉल/WhatsApp" : "Call for Price"}</p>
            <div class="qty-controls">
              <button type="button" class="qty-btn" data-cart-dec="${idx}">-</button>
              <strong style="min-width:22px;text-align:center;">${item.qty}</strong>
              <button type="button" class="qty-btn" data-cart-inc="${idx}">+</button>
              <button type="button" class="btn btn-sm btn-danger" style="padding:3px 8px;margin-left:8px;font-size:0.75rem;" data-cart-del="${idx}">✕</button>
            </div>
          </div>
        </div>
      `
      )
      .join("");
  }

  function handleCartWhatsAppSubmit() {
    const cart = getCart();
    if (!cart.length) {
      showToast(state.lang === "hi" ? "पहले कार्ट में कम से कम 1 उत्पाद जोड़ें" : "Please add at least 1 product to your cart first");
      return;
    }
    const custName = (document.getElementById("cart-customer-name")?.value || "").trim() || "किसान भाई";
    const isBulk = Boolean(document.getElementById("cart-bulk-check")?.checked);

    const lines = cart.map((item, i) => `${i + 1}. ${item.name} — पैक: ${item.packSize} × ${item.qty}`);
    const msg = [
      `नमस्ते आशीर्वाद कृषि सेवा केंद्र,`,
      `नाम / गाँव: ${custName}`,
      isBulk ? `ऑर्डर प्रकार: थोक / बड़ा ऑर्डर (Bulk Order)` : `ऑर्डर प्रकार: दुकान पिकअप पूछताछ`,
      ``,
      `मुझे इन उत्पादों का भाव और उपलब्धता जाननी है:`,
      ...lines,
      ``,
      `कृपया सही रेट और उपलब्धता बताएं। धन्यवाद!`
    ].join("\n");

    const activeCust = getActiveCustomer();
    if (activeCust) {
      const history = readJSON(KEYS.enquiries, []);
      history.unshift({
        phone: activeCust.phone,
        date: new Date().toLocaleString(),
        summary: cart.map((c) => `${c.name} (${c.packSize} x${c.qty})`).join(", ")
      });
      writeJSON(KEYS.enquiries, history.slice(0, 20));
    }

    window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
  }

  /* -------------------- Crop Advisory Interactive Tabs -------------------- */
  function renderCropAdvisory() {
    const panel = document.getElementById("advisory-panel-content");
    if (!panel) return;
    const isHi = state.lang === "hi";
    const tab = state.activeAdvisoryTab;

    const data = {
      soybean: {
        titleHi: "🌱 सोयाबीन (खरीफ) — मुख्य कीट व सुरक्षा सलाह",
        titleEn: "🌱 Soybean (Kharif) — Major Pest Protection",
        descHi: "रूपारखेड़ी व मालवा क्षेत्र की मुख्य खरीफ फसल। इल्ली, तना मक्खी और गर्डल बीटल के शुरुआती लक्षण दिखते ही सही स्प्रे करें।",
        descEn: "Main Kharif crop of the Malwa region. Act early against Semilooper, Girdle Beetle & Stem Fly.",
        cards: [
          {
            h: isHi ? "सेमीलूपर इल्ली व गर्डल बीटल" : "Semilooper & Girdle Beetle",
            p: isHi ? "पत्ते कटे दिखें या तना सूखता दिखे तो तुरंत लेबल अनुसार स्प्रे करें।" : "Use targeted larval + beetle spray as soon as leaf cutting or stem rings appear.",
            rec: "Ampligo (80 ml/acre) / Celcron (300–400 ml/acre)"
          },
          {
            h: isHi ? "बड़ी इल्ली व अंडा नियंत्रण" : "Heavy Larvae + Egg Control",
            p: isHi ? "इल्ली और अंडों दोनों पर तेज़ दोहरा असर चाहने पर।" : "Strong dual contact & translaminar action for multi-stage infestations.",
            rec: "Polytrin C (400–500 ml/acre) / Tata Reeva"
          },
          {
            h: isHi ? "सफेद मक्खी व पीला मोज़ेक बचाव" : "Whitefly & Sucking Pests",
            p: isHi ? "पीला मोज़ेक फैलाने वाली सफेद मक्खी को शुरू में ही रोकें।" : "Control whitefly and aphids early to protect against Yellow Mosaic stress.",
            rec: "Dhanuka Media / Dhanuka Areva"
          }
        ]
      },
      wheat: {
        titleHi: "🌾 गेहूँ (रबी) — माहू और कीट नियंत्रण",
        titleEn: "🌾 Wheat (Rabi) — Aphid & Pest Control",
        descHi: "रबी सीज़न में गेहूँ की बालियों और पत्तों को रस चूसने वाले माहू (Aphids) व दीमक/कीटों से बचाएँ।",
        descEn: "Protect wheat spikes and leaves from Aphids (Mahu) and foliar pests during Rabi season.",
        cards: [
          {
            h: isHi ? "गेहूँ का माहू / चेंपा (Aphids)" : "Wheat Aphids (Mahu)",
            p: isHi ? "बालियों पर काले/हरे माहू दिखते ही हल्की सिस्टमिक दवाई का छिड़काव।" : "Targeted systemic spray on spikes and foliage to stop sap loss.",
            rec: "Dhanuka Areva (20 g/acre) / Dhanuka Media"
          },
          {
            h: isHi ? "कटुआ व पत्ती खाने वाली इल्ली" : "Foliar Caterpillars & Cutworms",
            p: isHi ? "शाम या सुबह साफ मौसम में तेज़ नॉकडाउन स्प्रे।" : "Rapid knockdown pyrethroid control in calm weather.",
            rec: "Tata Reeva (Lambda-cyhalothrin 5% EC)"
          },
          {
            h: isHi ? "जैविक सुरक्षा व रोकथाम" : "Preventive Bio-Care",
            p: isHi ? "शुरुआती अवस्था में नीम-आधारित सुरक्षित छिड़काव।" : "Gentle neem-based early preventive spray safe for beneficial insects.",
            rec: isHi ? "जैविक नीम रक्षक (1500 PPM)" : "Neem Bio-Care (1500 PPM)"
          }
        ]
      },
      vegetables: {
        titleHi: "🥬 सब्ज़ियाँ व अन्य फसलें — संपूर्ण सुरक्षा",
        titleEn: "🥬 Vegetables & Pulses — Complete Care",
        descHi: "मिर्च, टमाटर, भिंडी, बैंगन व दलहन में थ्रिप्स, मक्खी और फल छेदक इल्ली का सटीक समाधान।",
        descEn: "Control thrips, whitefly, and fruit/pod borers in chilli, tomato, okra, brinjal & pulses.",
        cards: [
          {
            h: isHi ? "थ्रिप्स, मक्खी व पत्ती मुड़ना" : "Thrips, Whitefly & Leaf Curl",
            p: isHi ? "मिर्च और टमाटर में रस चूसक कीटों पर लंबा असर।" : "Long-lasting systemic protection against sucking vectors.",
            rec: "Dhanuka Media / Dhanuka Areva"
          },
          {
            h: isHi ? "फल व तना छेदक इल्ली" : "Fruit & Shoot Borer",
            p: isHi ? "फूल से फली बनते समय सही अंतराल पर छिड़काव।" : "Protects flowering and fruiting stages from boring pests.",
            rec: "Ampligo / Tata Reeva"
          },
          {
            h: isHi ? "जैविक सब्ज़ी सुरक्षा" : "Organic Vegetable Shield",
            p: isHi ? "तुड़ाई के करीब बिना रासायनिक अवशेष वाली सुरक्षा।" : "Ideal eco-friendly option for frequent vegetable harvests.",
            rec: isHi ? "जैविक नीम रक्षक (1500 PPM)" : "Neem Bio-Care (1500 PPM)"
          }
        ]
      },
      bio: {
        titleHi: "🌿 जैविक / बायो-कीटनाशक रेंज (Q18)",
        titleEn: "🌿 Organic & Bio-Pesticide Range",
        descHi: "आशीर्वाद कृषि सेवा केंद्र पर रासायनिक कीटनाशकों के साथ-साथ जैविक व बायो-कीटनाशक रेंज भी उपलब्ध है।",
        descEn: "Eco-friendly bio-pesticides available alongside standard crop-protection products.",
        cards: [
          {
            h: isHi ? "नीम-आधारित जैविक सुरक्षा" : "Neem-Based Bio Shield",
            p: isHi ? "कीटों की भूख व अंडे देने की क्षमता रोकता है, मित्र कीट सुरक्षित रहते हैं।" : "Antifeedant & repellent action safe for pollinators and soil microbes.",
            rec: "Azadirachtin 1500 PPM (250 ml – 1 L)"
          },
          {
            h: isHi ? "एकीकृत कीट प्रबंधन (IPM)" : "Integrated Pest Management",
            p: isHi ? "फसल के शुरुआती 20–30 दिनों में कम लागत में सुरक्षा।" : "Cost-effective early preventive stage spray before heavy pest pressure.",
            rec: isHi ? "दुकान से फसल अनुसार डोज़ पूछें" : "Consult shop for crop-wise IPM plan"
          },
          {
            h: isHi ? "WhatsApp फोटो पर सलाह" : "WhatsApp Photo Diagnosis",
            p: isHi ? "खेत के पत्ते या कीड़े की फोटो भेजकर सही जैविक/रासायनिक सलाह लें।" : "Send a crop photo on WhatsApp for tailored spray guidance.",
            rec: window.ASHIRWAD_CONFIG.phoneDisplay
          }
        ]
      }
    };

    const current = data[tab] || data.soybean;
    panel.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <h3 style="font-size:1.3rem;color:var(--green-900);margin-bottom:4px;">${isHi ? current.titleHi : current.titleEn}</h3>
          <p style="color:var(--slate-600);font-size:0.94rem;">${isHi ? current.descHi : current.descEn}</p>
        </div>
        <a target="_blank" rel="noopener" href="${buildWhatsAppUrl(`नमस्ते, मुझे ${isHi ? current.titleHi : current.titleEn} के लिए सही दवाई और डोज़ की सलाह चाहिए।`)}" class="btn btn-whatsapp">
          💬 ${isHi ? "WhatsApp पर पूछें" : "Ask on WhatsApp"}
        </a>
      </div>
      <div class="advisory-grid">
        ${current.cards
          .map(
            (c) => `
          <div class="advisory-card">
            <h4>${c.h}</h4>
            <p>${c.p}</p>
            <span class="badge badge-green">${c.rec}</span>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  /* -------------------- Auth Views & Handlers -------------------- */
  function renderCustomerModalState() {
    const active = getActiveCustomer();
    const loggedView = document.getElementById("customer-logged-in-view");
    const formsView = document.getElementById("customer-auth-forms");
    if (!loggedView || !formsView) return;

    const isHi = state.lang === "hi";
    if (!active) {
      loggedView.style.display = "none";
      formsView.style.display = "block";
      return;
    }

    const enquiries = readJSON(KEYS.enquiries, []).filter((e) => e.phone === active.phone);
    loggedView.style.display = "block";
    formsView.style.display = "none";
    loggedView.innerHTML = `
      <div class="demo-hint">
        <h4 style="margin-bottom:4px;">👋 ${isHi ? "नमस्ते," : "Welcome,"} ${escapeHtml(active.name)}</h4>
        <p style="font-size:0.86rem;">📱 ${escapeHtml(active.phone)} · 📍 ${escapeHtml(active.village)}</p>
      </div>
      <h4 style="margin-bottom:8px;">${isHi ? "आपकी पिछली पूछताछ (Enquiry History)" : "Your Recent Enquiries"}</h4>
      ${
        enquiries.length
          ? enquiries
              .map(
                (e) => `
            <div style="padding:10px;border:1px solid var(--slate-200);border-radius:8px;margin-bottom:8px;font-size:0.84rem;">
              <strong>${escapeHtml(e.date)}</strong><br>${escapeHtml(e.summary)}
            </div>
          `
              )
              .join("")
          : `<p style="font-size:0.86rem;color:var(--slate-600);margin-bottom:16px;">${
              isHi ? "अभी तक कोई कार्ट पूछताछ सेव नहीं हुई है।" : "No saved cart enquiries yet."
            }</p>`
      }
      <button type="button" id="customer-logout-btn" class="btn btn-outline" style="width:100%;">
        ${isHi ? "लॉगआउट करें (Logout)" : "Logout"}
      </button>
    `;
    document.getElementById("customer-logout-btn").onclick = () => {
      localStorage.removeItem(KEYS.activeCustomer);
      updateHeaderBadges();
      renderCustomerModalState();
      showToast(isHi ? "ग्राहक खाता लॉगआउट हो गया" : "Customer logged out");
    };
  }

  function renderSellerPortalState() {
    const activeSeller = getActiveSeller();
    const authView = document.getElementById("seller-auth-view");
    const dashView = document.getElementById("seller-dashboard-view");
    if (!authView || !dashView) return;

    const isHi = state.lang === "hi";
    if (!activeSeller) {
      authView.style.display = "block";
      dashView.style.display = "none";
      return;
    }

    authView.style.display = "none";
    dashView.style.display = "block";
    document.getElementById("seller-welcome-name").textContent = `🏪 ${activeSeller.shopStaffName} (${activeSeller.phone})`;

    const uploaded = getSellerProducts();
    document.getElementById("seller-upload-count").textContent = String(uploaded.length);
    const listEl = document.getElementById("seller-uploaded-list");

    if (!uploaded.length) {
      listEl.innerHTML = `<p style="font-size:0.86rem;color:var(--slate-600);">${
        isHi
          ? "अभी तक कोई नया कस्टम उत्पाद अपलोड नहीं किया गया है। ऊपर दिए गए फॉर्म से उत्पाद जोड़ें!"
          : "No custom seller products uploaded yet. Use the form above to add a product!"
      }</p>`;
    } else {
      listEl.innerHTML = uploaded
        .map(
          (p) => `
          <div class="seller-product-row">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">
              <div style="min-width:0;">
                <strong style="display:block;font-size:0.9rem;">${escapeHtml(p.name)}</strong>
                <span style="font-size:0.78rem;color:var(--slate-600);">${escapeHtml(p.brand)} · ${escapeHtml(p.technical)}</span>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-danger" data-delete-seller-prod="${escapeHtml(p.id)}">
              ${isHi ? "हटाएं" : "Delete"}
            </button>
          </div>
        `
        )
        .join("");
    }
  }

  /* -------------------- Modal & Drawer Controls -------------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }

  function openCartDrawer() {
    renderCartDrawer();
    const el = document.getElementById("cart-drawer");
    if (el) {
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
    }
  }

  function closeCartDrawer() {
    const el = document.getElementById("cart-drawer");
    if (el) {
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
  }

  /* -------------------- Image Compression for Seller Upload -------------------- */
  let pendingUploadedImageDataUrl = "";
  function handleSellerImagePick(file) {
    const preview = document.getElementById("up-image-preview");
    if (!file) {
      pendingUploadedImageDataUrl = "";
      if (preview) preview.style.display = "none";
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSide = 480;
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxSide) {
          h = Math.round((h * maxSide) / w);
          w = maxSide;
        } else if (h >= w && h > maxSide) {
          w = Math.round((w * maxSide) / h);
          h = maxSide;
        }
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext("2d");
        c.fillStyle = "#ffffff";
        c.fillRect(0, 0, w, h);
        c.drawImage(img, 0, 0, w, h);
        pendingUploadedImageDataUrl = canvas.toDataURL("image/jpeg", 0.82);
        if (preview) {
          preview.src = pendingUploadedImageDataUrl;
          preview.style.display = "block";
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* -------------------- Event Delegation & Form Bindings -------------------- */
  function bindEvents() {
    // Mobile Nav Toggle
    const menuBtn = document.getElementById("mobile-menu-btn");
    const navLinks = document.getElementById("nav-links");
    if (menuBtn && navLinks) {
      menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
    }

    // Global click delegation
    document.addEventListener("click", (e) => {
      const langBtn = e.target.closest(".lang-btn");
      if (langBtn) {
        setLanguage(langBtn.dataset.lang);
        return;
      }

      const addBtn = e.target.closest("[data-add-cart]");
      if (addBtn) {
        const pid = addBtn.getAttribute("data-add-cart");
        const sel = document.querySelector(`[data-pack-for="${pid}"]`);
        addToCart(pid, sel ? sel.value : null);
        return;
      }

      const viewBtn = e.target.closest("[data-view-product]");
      if (viewBtn) {
        openProductDetailModal(viewBtn.getAttribute("data-view-product"));
        return;
      }

      if (e.target.closest("#nav-cart-btn")) {
        openCartDrawer();
        return;
      }

      if (e.target.closest("[data-close-drawer]") || e.target.id === "cart-drawer") {
        closeCartDrawer();
        return;
      }

      if (e.target.closest("#nav-customer-btn")) {
        renderCustomerModalState();
        openModal("customer-auth-modal");
        return;
      }

      if (e.target.closest("#nav-seller-btn") || e.target.closest("[data-open-seller]")) {
        renderSellerPortalState();
        openModal("seller-portal-modal");
        return;
      }

      const closeM = e.target.closest("[data-close-modal]");
      if (closeM) {
        closeModal(closeM.getAttribute("data-close-modal"));
        return;
      }
      if (e.target.classList.contains("modal-backdrop")) {
        e.target.classList.remove("open");
        e.target.setAttribute("aria-hidden", "true");
        return;
      }

      const incBtn = e.target.closest("[data-cart-inc]");
      if (incBtn) {
        updateCartQty(Number(incBtn.getAttribute("data-cart-inc")), 1);
        return;
      }
      const decBtn = e.target.closest("[data-cart-dec]");
      if (decBtn) {
        updateCartQty(Number(decBtn.getAttribute("data-cart-dec")), -1);
        return;
      }
      const delBtn = e.target.closest("[data-cart-del]");
      if (delBtn) {
        removeFromCart(Number(delBtn.getAttribute("data-cart-del")));
        return;
      }

      const custTab = e.target.closest("[data-cust-tab]");
      if (custTab) {
        const mode = custTab.getAttribute("data-cust-tab");
        document.querySelectorAll("[data-cust-tab]").forEach((b) => b.classList.toggle("active", b === custTab));
        document.getElementById("customer-login-form").style.display = mode === "login" ? "block" : "none";
        document.getElementById("customer-signup-form").style.display = mode === "signup" ? "block" : "none";
        return;
      }

      const sellerTab = e.target.closest("[data-seller-tab]");
      if (sellerTab) {
        const mode = sellerTab.getAttribute("data-seller-tab");
        document.querySelectorAll("[data-seller-tab]").forEach((b) => b.classList.toggle("active", b === sellerTab));
        document.getElementById("seller-login-form").style.display = mode === "login" ? "block" : "none";
        document.getElementById("seller-signup-form").style.display = mode === "signup" ? "block" : "none";
        return;
      }

      const filterPill = e.target.closest("[data-cat-filter]");
      if (filterPill) {
        state.activeCategory = filterPill.getAttribute("data-cat-filter");
        document.querySelectorAll("[data-cat-filter]").forEach((b) => b.classList.toggle("active", b === filterPill));
        renderFullCatalog();
        return;
      }

      const cropTab = e.target.closest("[data-crop-tab]");
      if (cropTab) {
        state.activeAdvisoryTab = cropTab.getAttribute("data-crop-tab");
        document.querySelectorAll("[data-crop-tab]").forEach((b) => b.classList.toggle("active", b === cropTab));
        renderCropAdvisory();
        return;
      }

      const faqBtn = e.target.closest(".faq-question");
      if (faqBtn) {
        faqBtn.closest(".faq-item").classList.toggle("open");
        return;
      }

      const delSellerProd = e.target.closest("[data-delete-seller-prod]");
      if (delSellerProd) {
        const id = delSellerProd.getAttribute("data-delete-seller-prod");
        const next = getSellerProducts().filter((p) => p.id !== id);
        saveSellerProducts(next);
        renderSellerPortalState();
        renderFeaturedProducts();
        renderFullCatalog();
        showToast(state.lang === "hi" ? "उत्पाद हटाया गया" : "Product deleted from catalog");
        return;
      }
    });

    // Search Input
    const searchInput = document.getElementById("catalog-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value;
        renderFullCatalog();
      });
    }

    // Cart WhatsApp Checkout
    const cartWaBtn = document.getElementById("cart-whatsapp-btn");
    if (cartWaBtn) {
      cartWaBtn.addEventListener("click", handleCartWhatsAppSubmit);
    }

    // Demo Farmer Login
    const demoCustBtn = document.getElementById("demo-customer-btn");
    if (demoCustBtn) {
      demoCustBtn.addEventListener("click", () => {
        const cust = getCustomers().find((c) => c.phone === "9876543210");
        writeJSON(KEYS.activeCustomer, cust);
        updateHeaderBadges();
        renderCustomerModalState();
        showToast(state.lang === "hi" ? "✅ डेमो किसान लॉगिन सफल!" : "✅ Demo Farmer logged in!");
      });
    }

    // Customer Login Form
    const custLoginForm = document.getElementById("customer-login-form");
    if (custLoginForm) {
      custLoginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const phone = document.getElementById("cust-login-phone").value.trim();
        const pin = document.getElementById("cust-login-pin").value.trim();
        const found = getCustomers().find((c) => c.phone === phone && c.pin === pin);
        if (!found) {
          showToast(state.lang === "hi" ? "❌ मोबाइल नंबर या पिन गलत है" : "❌ Invalid mobile number or PIN");
          return;
        }
        writeJSON(KEYS.activeCustomer, found);
        updateHeaderBadges();
        renderCustomerModalState();
        showToast(state.lang === "hi" ? `✅ स्वागत है, ${found.name}` : `✅ Welcome, ${found.name}`);
      });
    }

    // Customer Sign Up Form
    const custSignupForm = document.getElementById("customer-signup-form");
    if (custSignupForm) {
      custSignupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("cust-signup-name").value.trim();
        const phone = document.getElementById("cust-signup-phone").value.trim();
        const pin = document.getElementById("cust-signup-pin").value.trim();
        const village = document.getElementById("cust-signup-village").value;
        const list = getCustomers().filter((c) => c.phone !== phone);
        const newCust = { name, phone, pin, village };
        list.push(newCust);
        writeJSON(KEYS.customers, list);
        writeJSON(KEYS.activeCustomer, newCust);
        updateHeaderBadges();
        renderCustomerModalState();
        showToast(state.lang === "hi" ? "✅ ग्राहक खाता बन गया!" : "✅ Farmer account created!");
      });
    }

    // Demo Seller Login
    const demoSellerBtn = document.getElementById("demo-seller-btn");
    if (demoSellerBtn) {
      demoSellerBtn.addEventListener("click", () => {
        const owner = getSellers().find((s) => s.phone === "9039692012");
        writeJSON(KEYS.activeSeller, owner);
        updateHeaderBadges();
        renderSellerPortalState();
        showToast(state.lang === "hi" ? "✅ विक्रेता डैशबोर्ड खुल गया!" : "✅ Seller Dashboard unlocked!");
      });
    }

    // Seller Login Form
    const sellerLoginForm = document.getElementById("seller-login-form");
    if (sellerLoginForm) {
      sellerLoginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const phone = document.getElementById("seller-login-phone").value.trim();
        const pin = document.getElementById("seller-login-pin").value.trim();
        const found = getSellers().find((s) => s.phone === phone && s.pin === pin);
        if (!found) {
          showToast(state.lang === "hi" ? "❌ विक्रेता मोबाइल या पिन गलत है" : "❌ Invalid seller phone or PIN");
          return;
        }
        writeJSON(KEYS.activeSeller, found);
        updateHeaderBadges();
        renderSellerPortalState();
        showToast(state.lang === "hi" ? "✅ विक्रेता लॉगिन सफल!" : "✅ Seller logged in!");
      });
    }

    // Seller Sign Up Form
    const sellerSignupForm = document.getElementById("seller-signup-form");
    if (sellerSignupForm) {
      sellerSignupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const shopStaffName = document.getElementById("seller-signup-name").value.trim();
        const phone = document.getElementById("seller-signup-phone").value.trim();
        const pin = document.getElementById("seller-signup-pin").value.trim();
        const list = getSellers().filter((s) => s.phone !== phone);
        const newSeller = { shopStaffName, phone, pin };
        list.push(newSeller);
        writeJSON(KEYS.sellers, list);
        writeJSON(KEYS.activeSeller, newSeller);
        updateHeaderBadges();
        renderSellerPortalState();
        showToast(state.lang === "hi" ? "✅ विक्रेता खाता बन गया!" : "✅ Seller account registered!");
      });
    }

    // Seller Logout
    const sellerLogoutBtn = document.getElementById("seller-logout-btn");
    if (sellerLogoutBtn) {
      sellerLogoutBtn.addEventListener("click", () => {
        localStorage.removeItem(KEYS.activeSeller);
        updateHeaderBadges();
        renderSellerPortalState();
        showToast(state.lang === "hi" ? "विक्रेता लॉगआउट सफल" : "Seller logged out");
      });
    }

    // Seller Product Image Upload Preview
    const upImageInput = document.getElementById("up-image");
    if (upImageInput) {
      upImageInput.addEventListener("change", (e) => {
        handleSellerImagePick(e.target.files[0]);
      });
    }

    // Seller Product Upload Submit
    const sellerUploadForm = document.getElementById("seller-upload-form");
    if (sellerUploadForm) {
      sellerUploadForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("up-name").value.trim();
        const brand = document.getElementById("up-brand").value.trim();
        const category = document.getElementById("up-category").value;
        const technical = document.getElementById("up-tech").value.trim();
        const cropsRaw = document.getElementById("up-crops").value.trim();
        const pests = document.getElementById("up-pests").value.trim();
        const dosage = document.getElementById("up-dosage").value.trim();
        const packsRaw = document.getElementById("up-packs").value.trim();

        const newProduct = {
          id: "seller-" + Date.now(),
          name,
          nameEn: name,
          brand,
          category,
          crops: cropsRaw.split(",").map((s) => s.trim()).filter(Boolean),
          badgeHi: "विक्रेता द्वारा नया",
          badgeEn: "New Arrival",
          technical,
          pestsHi: pests,
          pestsEn: pests,
          dosageHi: dosage,
          dosageEn: dosage,
          weatherTipHi: "छिड़काव से पहले लेबल पढ़ें या दुकान से घोल व मौसम की सलाह लें।",
          weatherTipEn: "Check label instructions or call shop for spray and weather timing.",
          packs: packsRaw.split(",").map((s) => s.trim()).filter(Boolean),
          image: pendingUploadedImageDataUrl || "assets/images/products/bio-neem.jpg",
          featured: true,
          sellerUploaded: true
        };

        const existing = getSellerProducts();
        existing.unshift(newProduct);
        saveSellerProducts(existing);

        sellerUploadForm.reset();
        pendingUploadedImageDataUrl = "";
        const preview = document.getElementById("up-image-preview");
        if (preview) preview.style.display = "none";

        renderSellerPortalState();
        renderFeaturedProducts();
        renderFullCatalog();
        showToast(state.lang === "hi" ? `✅ "${name}" वेबसाइट पर लाइव हो गया!` : `✅ "${name}" published to live catalog!`);
      });
    }

    // Quick WhatsApp Guidance Form (Homepage / Contact Page)
    document.querySelectorAll(".wa-guidance-form").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const crop = form.querySelector("[name='crop']")?.value || "सोयाबीन";
        const issue = form.querySelector("[name='issue']")?.value || "फसल की समस्या";
        const village = form.querySelector("[name='village']")?.value || "रूपारखेड़ी";
        const notes = form.querySelector("[name='notes']")?.value?.trim() || "";
        const msg = [
          `नमस्ते आशीर्वाद कृषि सेवा केंद्र,`,
          `गाँव: ${village}`,
          `फ़सल: ${crop}`,
          `सवाल / समस्या: ${issue}`,
          notes ? `अतिरिक्त जानकारी: ${notes}` : "",
          `कृपया सही दवाई, घोल की मात्रा और छिड़काव की सलाह दें।`
        ]
          .filter(Boolean)
          .join("\n");
        window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
      });
    });
  }

  function renderAllDynamicSections() {
    renderFeaturedProducts();
    renderFullCatalog();
    renderCropAdvisory();
    renderCartDrawer();
    renderCustomerModalState();
    renderSellerPortalState();
  }

  document.addEventListener("DOMContentLoaded", () => {
    injectSharedOverlays();
    bindEvents();
    applyTranslations();
    renderAllDynamicSections();
  });
})();
