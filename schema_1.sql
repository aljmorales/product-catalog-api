-- =========================================================
-- Product Catalog API - Script de creación de base de datos
-- Motor: MySQL 8+
-- =========================================================

CREATE DATABASE IF NOT EXISTS product_catalog_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE product_catalog_db;

-- ---------------------------------------------------------
-- Tabla: users
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  refresh_token VARCHAR(255) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Tabla: categories
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Tabla: products
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description VARCHAR(500) NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  category_id INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Índices adicionales para mejorar performance de búsqueda
-- ---------------------------------------------------------
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_category ON products(category_id);

-- ---------------------------------------------------------
-- Datos de ejemplo (seed)
-- ---------------------------------------------------------
INSERT INTO categories (name) VALUES
  ('Electrónica'),
  ('Hogar'),
  ('Ropa');

INSERT INTO products (name, description, unit_price, stock, category_id) VALUES
  ('Laptop Lenovo ThinkPad', 'Laptop 14 pulgadas, 16GB RAM, 512GB SSD', 899.99, 25, 1),
  ('Mouse inalámbrico Logitech', 'Mouse ergonómico con receptor USB', 19.99, 100, 1),
  ('Juego de sábanas queen', 'Sábanas 100% algodón, 4 piezas', 34.50, 40, 2),
  ('Camiseta básica algodón', 'Camiseta unisex, varios colores', 9.99, 200, 3);
