# Aashirwad Krashi Sewa Kendra — Official Website

**Aashirwad Krashi Sewa Kendra (आशीर्वाद कृषि सेवा केंद्र)** is a trusted farmer-focused agrochemical and crop-protection shop serving **Roopakhedi** and **15 nearby villages** in Makdon Tehsil, Ujjain District, Madhya Pradesh since **14 June 2021**.

Built as a **Term 1 Web Development Final Project** for **IIMB BBA in Digital Business & Entrepreneurship (BBA DBE)** and designed for real-world use by the shop owner and local farmers.

---

## Live Shop Information (Verified from Owner Interview)

- **Shop Name:** Aashirwad Krashi Sewa Kendra
- **Address:** Ghoshala Road, Roopakhedi, Tehsil Makdon, District Ujjain, MP – 456668
- **GPS Location:** `23°28'30.4"N 75°58'09.8"E` (`23.475111, 75.969389`)
- **Phone & WhatsApp:** `+91 90396 92012`
- **Opening Hours:** `8:00 AM – 8:00 PM` (Daily)
- **Instagram:** [@aashirwadkrishi](https://www.instagram.com/aashirwadkrishi?dmpr=aGFpaHhzZHFnYm1v)
- **Facebook:** [Aashirwad Krashi Sewa Kendra](https://www.facebook.com/share/1CfUh33ZKf/)

---

## Key Features Implemented

1. **Bilingual Interface (`हिन्दी` default + 1-click `English` toggle):** Tailored for local Malwa farmers while remaining readable for academic evaluation.
2. **Official Logo Theme:** Crop Green (`#1B7A2F`) & Saffron (`#EB5E0B`) derived directly from the business's official logo (`A NEW BEGINNING | ENDLESS POSSIBILITIES`).
3. **Featured Crop-Protection Catalog:** Ampligo, Dhanuka Media, Polytrin C, Tata Reeva, Dhanuka Areva, Celcron, and Organic Neem Bio-Care with pack-size selection, technical ingredients, crop/pest info, and `"Call for Price"`.
4. **Customer Login / Sign Up:** Farmer registration/login with village selector, demo 1-click login, and saved enquiry history (`localStorage`).
5. **Seller Login / Sign Up & Product Upload Portal:** Authenticated shop staff/owner dashboard to publish new products with photo uploads directly into the live catalog (`localStorage`).
6. **Enquiry Cart + WhatsApp & Direct Call Checkout:** Add multiple products & pack sizes, flag bulk orders, send formatted enquiries directly via WhatsApp (`wa.me`), or call the seller directly.
7. **WhatsApp Crop Guidance & Weather/Mixing FAQs:** Interactive guidance desk tailored to Soybean (Kharif) and Wheat (Rabi) farmers, plus real farmer FAQs on weather, tank-mixing, and rates.

---

## Project Structure

```text
aashirwad-krashi-sewa-kendra/
├── index.html                 # Homepage (Hero, Pillars, Featured Products, Crop Guide, Villages, FAQs)
├── products.html              # Full Catalog, Search, Filters & Seller Upload Trigger
├── about.html                 # Shop Story, 15 Villages, Service Matrix, Photo/Review Showcase
├── contact.html               # Interactive Google Map, Timings, Social Links & WhatsApp Desk
├── css/
│   └── style.css              # Responsive Mobile-First Design System
├── js/
│   ├── data.js                # Verified Business Config, Default Products & HI/EN Dictionary
│   └── app.js                 # Cart, Customer/Seller Portals, Product Upload, Search & WhatsApp
├── assets/
│   └── images/
│       ├── logo.jpg           # Business's Official Logo
│       ├── hero-farm.jpg      # Malwa Soybean & Wheat Field Banner
│       └── products/          # Studio Packshots (Ampligo, Media, Polytrin C, Reeva, Areva, Celcron, Bio Neem)
└── docs/
    └── WD_FinalProject_Summary.html  # Complete Summary Report & Digital Wireframes (Print/Save as PDF)
```

---

## Tech Stack

- **HTML5** (Semantic multi-page architecture)
- **CSS3** (Custom properties, CSS Grid & Flexbox responsive layouts)
- **Vanilla JavaScript (ES6+)** (Dynamic catalog rendering, `localStorage` state persistence for Cart/Auth/Seller uploads, bilingual I18N)
- **Hosting:** Static deployment ready for **GitHub Pages**
