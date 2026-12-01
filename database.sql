-- 1. Create database
DROP DATABASE IF EXISTS mini_ecommerce;
CREATE DATABASE mini_ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mini_ecommerce;

-- 2. Users table (PK + UNIQUE email)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Categories table
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Products table (FK -> categories.id)
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  image VARCHAR(255),
  category_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 5. Sample data
INSERT INTO categories (name, description) VALUES
  ('Laptops', 'Notebook computers for work and gaming'),
  ('Phones', 'Smartphones and accessories'),
  ('Accessories', 'Keyboards, mice and other peripherals');

INSERT INTO products (name, description, price, stock, image, category_id) VALUES
  ('Dell Inspiron 15', '15-inch laptop, 16GB RAM, 512GB SSD', 750.00, 10, NULL, 1),
  ('Lenovo ThinkPad E14', 'Business laptop, 8GB RAM', 680.00, 7, NULL, 1),
  ('Samsung Galaxy A55', '128GB, 5G smartphone', 420.00, 25, NULL, 2),
  ('Wireless Mouse', '2.4GHz wireless optical mouse', 12.50, 100, NULL, 3),
  ('Mechanical Keyboard', 'Blue switch, full size', 45.00, 40, NULL, 3);

-- Sample users (admin / user) are created with hashed passwords by:  npm run seed
--   admin@example.com / admin123  (role: admin)
--   user@example.com  / user123   (role: user)
