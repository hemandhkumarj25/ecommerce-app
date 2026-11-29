# E-Commerce Web Application

A full-stack e-commerce application with product listing, cart functionality, user authentication, and order management. The React frontend talks to a Node.js/Express backend over REST APIs, with MongoDB for storage.

**Tech stack:** React · Node.js · Express · HTML · CSS · MongoDB (Mongoose)

---

## 1. Features

### Customer
- Register, log in, log out (JWT-based authentication)
- Browse products with search, category filter, and sorting (price, newest)
- View product details (images, description, price, stock)
- Cart: add, update quantity, remove items, view totals (kept for each user, survives a refresh)
- Checkout: shipping address and order placement (payment is simulated)
- Order history and order detail/status tracking

### Admin
- Create, update, and delete products
- View all orders and update order status (`pending → processing → shipped → delivered`, or `cancelled`)

---

## 2. Architecture

```
┌──────────────────────┐        REST / JSON         ┌──────────────────────┐        ┌───────────┐
│  React (Vite) SPA    │ ─────────────────────────▶ │  Express API (Node)  │ ─────▶ │  MongoDB  │
│  - React Router      │   Authorization: Bearer    │  - JWT auth middleware│ Mongoose│           │
│  - Context API state │ ◀───────────────────────── │  - Controllers/Routes │ ◀───── │           │
└──────────────────────┘                            └──────────────────────┘        └───────────┘
       :5173                                                :5000
```

- The frontend stores the JWT in `localStorage` and sends it in the `Authorization` header.
- In development, Vite proxies `/api/*` to `http://localhost:5000`, so there are no CORS problems.

---

## 3. Project Structure

```
ecommerce-app/
├── README.md
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js            # App entry, middleware, route mounting
│       ├── config/db.js         # MongoDB connection
│       ├── models/              # User, Product, Cart, Order
│       ├── controllers/         # Business logic per resource
│       ├── routes/              # auth, products, cart, orders
│       ├── middleware/          # auth (protect, admin), error handler
│       └── seed.js              # Sample products + admin user
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx / App.jsx   # Router setup
        ├── api/client.js        # Fetch wrapper with token handling
        ├── context/             # AuthContext, CartContext
        ├── components/          # Navbar, ProductCard, ProtectedRoute, ...
        ├── pages/               # Home, ProductDetail, Cart, Checkout, Login,
        │                        # Register, Orders, OrderDetail, Admin
        └── styles/              # CSS
```

---

## 4. Data Models

| Model | Key Fields |
|---|---|
| **User** | `name`, `email` (unique), `password` (bcrypt hash), `isAdmin`, timestamps |
| **Product** | `name`, `description`, `price`, `category`, `image`, `stock`, timestamps |
| **Cart** | `user` (ref), `items: [{ product (ref), quantity }]` |
| **Order** | `user` (ref), `items: [{ product, name, price, quantity }]`, `shippingAddress`, `totalPrice`, `status`, `paidAt`, timestamps |

Each order item copies the product's name and price at checkout, so later price changes don't alter past orders.

---

## 5. REST API

Base URL: `/api`. 🔒 = needs a JWT, 🛡️ = admin only.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create an account and return a token |
| POST | `/auth/login` | Log in and return a token |
| GET | `/auth/me` 🔒 | Return the current user |

### Products
| Method | Endpoint | Description |
|---|---|---|
| GET | `/products?search=&category=&sort=&page=&limit=` | List products (`sort`: `newest`, `price_asc`, `price_desc`, `name`) |
| GET | `/products/categories` | List the distinct categories |
| GET | `/products/:id` | Return one product's details |
| POST | `/products` 🛡️ | Create a product |
| PUT | `/products/:id` 🛡️ | Update a product |
| DELETE | `/products/:id` 🛡️ | Delete a product |

### Cart
| Method | Endpoint | Description |
|---|---|---|
| GET | `/cart` 🔒 | Return the user's cart |
| POST | `/cart` 🔒 | Add an item `{ productId, quantity }` |
| PUT | `/cart/:productId` 🔒 | Update an item's quantity |
| DELETE | `/cart/:productId` 🔒 | Remove an item |
| DELETE | `/cart` 🔒 | Clear the cart |

### Orders
| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders` 🔒 | Place an order from the cart (checks and reduces stock, then clears the cart) |
| GET | `/orders/mine` 🔒 | Return the current user's orders |
| GET | `/orders/:id` 🔒 | Return one order (owner or admin) |
| GET | `/orders` 🛡️ | Return all orders |
| PUT | `/orders/:id/status` 🛡️ | Update an order's status |

Errors use one JSON shape: `{ "message": "..." }`, with a matching HTTP status code (400, 401, 403, 404, 500).

---

## 6. Frontend Pages

| Route | Page | Access |
|---|---|---|
| `/` | Product listing (search, filter, sort) | Public |
| `/product/:id` | Product detail and "Add to cart" | Public |
| `/login`, `/register` | Authentication forms | Public |
| `/cart` | Cart management | 🔒 |
| `/checkout` | Shipping form and order placement | 🔒 |
| `/orders`, `/orders/:id` | Order history and detail | 🔒 |
| `/admin` | Product management and order management | 🛡️ |

---

## 7. Security

- Passwords are hashed with **bcrypt**, and responses never include them.
- **JWT** tokens are signed with `JWT_SECRET` and expire after 7 days.
- The `protect` and `admin` middleware guard the protected routes.
- The server validates every input: it recalculates prices and totals itself and never trusts what the client sends.
- Secrets live in a `.env` file that git ignores.

---

## 8. Setup & Running

### Prerequisites
- Node.js 18+ (v24 detected on this machine)
- MongoDB, which is **not currently installed** on this machine. Pick one:
  - Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) locally, or
  - Use a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and paste its connection string into `.env`

### Backend
```bash
cd backend
npm install
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm run seed              # loads sample products and an admin user
npm run dev               # http://localhost:5000
```

`.env` variables:
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ecommerce
JWT_SECRET=change_me
```

### Frontend
```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

### Seeded admin account
```
email:    admin@example.com
password: admin123
```
These defaults are for local development. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to your own values before seeding a production database.

### Deployment
See **[DEPLOYMENT.md](DEPLOYMENT.md)**. It covers MongoDB Atlas, the backend on Render, and the frontend on Vercel, step by step.

### Notes
- `frontend/package.json` overrides Rollup with its WebAssembly build (`@rollup/wasm-node`). On this machine, Windows Smart App Control blocks Rollup's unsigned native binary. The WebAssembly build works the same on every platform, including Vercel.

---

## 9. Implementation Plan

1. **Backend scaffold:** Express server, DB connection, error handling
2. **Auth:** User model, register/login, JWT middleware
3. **Products:** model, CRUD routes, search/filter/sort, seed script
4. **Cart:** model and routes
5. **Orders:** placing an order, stock checks, history, admin status updates
6. **Frontend scaffold:** Vite + React Router, API client, Auth and Cart contexts
7. **Pages:** listing, detail, cart, checkout, orders, admin
8. **Styling:** responsive CSS
9. **End-to-end test:** register → browse → add to cart → checkout → view order → admin updates status
