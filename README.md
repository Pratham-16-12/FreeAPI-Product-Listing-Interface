# ⚡ ShopFast — FreeAPI Product Listing Interface

> A clean, feature-rich e-commerce product listing UI built with vanilla HTML, CSS & JavaScript.
> Submitted for **ChaiCode Web Dev Cohort 2026** — FreeAPI Product Listing Interface.

## ✨ Features

- 🛍️ **Product grid / list view** — toggle between grid and list layouts
- 🔍 **Live search** — filter by product name, brand, or category in real-time
- 📂 **Category filter** — pill strip + dropdown select (auto-populated from API)
- ↕️ **Sort options** — Price (Low/High), Top Rated, Best Discount, A→Z
- 🖼️ **Product modal** — image gallery, star rating, price, discount, stock badge, brand info
- 🛒 **Cart drawer** — add/remove, adjust quantity, running total, checkout (demo)
- ❤️ **Wishlist** — save/remove items, persisted in localStorage
- 💀 **Skeleton loader** — shimmer cards while fetching
- 📄 **Server-side pagination** — 10 products/page, 10 pages (100 total)
- 📱 **Fully responsive** — mobile-first, stacked modal on small screens

## 🚀 Tech Stack

- **HTML5** — semantic markup, ARIA roles, OG meta tags
- **Vanilla CSS** — custom properties, light e-commerce theme, indigo accent
- **Vanilla JavaScript** — ES6+, async/await, localStorage for cart & wishlist
- **FreeAPI.app** — [Random Products API](https://api.freeapi.app/api/v1/public/randomproducts)

## 🔗 API

```
GET https://api.freeapi.app/api/v1/public/randomproducts?page=1&limit=10
```

**Response shape:**
```json
{
  "data": {
    "page": 1, "totalPages": 10, "totalItems": 100,
    "data": [
      {
        "id": 1,
        "title": "iPhone 9",
        "description": "An apple mobile which is nothing like apple",
        "price": 549,
        "discountPercentage": 12.96,
        "rating": 4.69,
        "stock": 94,
        "brand": "Apple",
        "category": "smartphones",
        "thumbnail": "https://...",
        "images": ["https://...", "https://..."]
      }
    ]
  }
}
```

## 📂 Project Structure

```
FreeAPI Product Listing Interface/
├── index.html   # App shell — header, controls, grid, modal, cart drawer
├── style.css    # Full design system — light e-commerce theme, modal, cart
├── app.js       # State, API fetch, filters, sort, modal, cart, wishlist
└── README.md    # This file
```

## 🖥️ Running Locally

No build step — pure static files.

```bash
# Option 1: Double-click index.html

# Option 2: VS Code Live Server
# Right-click index.html → Open with Live Server

# Option 3: http-server
npx http-server . -o
```

## 👤 Author

**Pratham Bhardwaj**
- Portfolio: [prathamdev.in](https://prathamdev.in)
- LinkedIn: [linkedin.com/in/pratham16](https://www.linkedin.com/in/pratham16)
- Email: Pratham@prathamdev.in

---

*Built with ❤️ as part of ChaiCode Web Dev Cohort 2026*
