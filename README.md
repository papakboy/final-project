# Mini E-Commerce REST API

Express.js + MySQL REST API with JWT authentication, role-based access (admin / user), categories and products.

## 1. Setup
```bash
npm install
cp .env.example .env        # then edit DB password and JWT_SECRET
# import the database (creates DB, tables, sample categories/products)
mysql -u root -p < database.sql
npm run seed                # creates admin@example.com / admin123 and user@example.com / user123 (bcrypt)
npm run dev                 # or: npm start
```
Import `Mini-Ecommerce-API.postman_collection.json` into Postman. Run **Login admin** and **Login user** first; they save tokens automatically.

## 2. Architecture
```
server.js                      app setup, global middleware, router mounting
config/database.js             mysql2 connection pool (mysql.createPool)
middleware/logger.middleware   logs HTTP method + URL
middleware/auth.middleware     authenticate (verify JWT) + authorize(role)
middleware/error.middleware    asyncHandler, 404 handler, JSON error handler
routes/auth.routes.js          register / login / logout
routes/user.routes.js          profile + user CRUD
routes/category.routes.js      category CRUD
routes/product.routes.js       product CRUD + search + filter
```
Flow: request -> logger -> router -> authenticate -> authorize -> handler -> (errorHandler on error).

## 3. Database design
- `users` (id PK, name, email UNIQUE, password, role, created_at)
- `categories` (id PK, name, description, created_at)
- `products` (id PK, name, description, price DECIMAL(10,2), stock, image, category_id FK -> categories.id, created_at)

One category has many products; each product belongs to one category.

## 4. Roles & security
- Public registration always creates role `user`; only an admin can change roles (`PUT /api/users/:id`).
- Passwords hashed with bcrypt. All SQL uses parameterized queries (`?`). Secrets live in `.env`.
- Admin: manage categories/products and all users. User: view categories/products, view/update own account.
- Logout: client discards the token; the server also blacklists it in memory (bonus feature, resets on restart).

## 5. Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/auth/register | public | Register |
| POST | /api/auth/login | public | Login, returns JWT |
| POST | /api/auth/logout | logged in | Logout |
| GET | /api/users/profile | logged in | Current profile |
| GET | /api/users | admin | All users |
| GET | /api/users/:id | admin / self | User by ID |
| PUT | /api/users/:id | admin / self | Update user |
| DELETE | /api/users/:id | admin | Delete user |
| GET | /api/categories, /:id | logged in | Read categories |
| POST/PUT/DELETE | /api/categories(/:id) | admin | Manage; delete blocked (409) if products exist |
| GET | /api/products, /:id | logged in | Read products (with category details) |
| GET | /api/products?search=laptop | logged in | Search by name |
| GET | /api/products?category_id=1 | logged in | Filter by category |
| POST/PUT/DELETE | /api/products(/:id) | admin | Manage products |

Status codes used: 200, 201, 400, 401, 403, 404, 409, 500. All responses are JSON.

## 6. Group members
1. Vann Channaroth (Authentication: registration, login, logout, JWT, and bcrypt)
2. Tain Chhivheng (User management: profile and user CRUD)
3. Keat  reahul (Category management and category validation and video for each member)
4. Chhorn pengchay (Product management, search, filtering, and product CRUD)
5. Eng Lykheang (Database)
6. Thach Panha (middleware,server setup)
7. Yin Hokchhai (Postman collection, and documentation)
