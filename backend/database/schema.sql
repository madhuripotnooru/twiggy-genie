CREATE DATABASE IF NOT EXISTS twiggy_genie;

USE twiggy_genie;

CREATE TABLE IF NOT EXISTS restaurants (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    cuisine VARCHAR(100),
    description TEXT,
    lat DECIMAL(10,6),
    lng DECIMAL(10,6),
    rating DECIMAL(3,2),
    open_hours VARCHAR(50),
    is_open BOOLEAN DEFAULT TRUE,
    price_band INT
);

CREATE TABLE IF NOT EXISTS dishes (
    id VARCHAR(10) PRIMARY KEY,
    restaurant_id VARCHAR(10) NOT NULL,
    name VARCHAR(255) NOT NULL,
    veg_type ENUM('veg', 'egg', 'nonveg') NOT NULL,
    jain_friendly BOOLEAN DEFAULT FALSE,
    spice_level INT,
    allergens JSON,
    price DECIMAL(10,2) NOT NULL,
    prep_minutes INT,
    rating DECIMAL(3,2),

    FOREIGN KEY (restaurant_id)
        REFERENCES restaurants(id)
);

CREATE TABLE IF NOT EXISTS user_profiles (
    id VARCHAR(50) PRIMARY KEY,
    diet ENUM('veg', 'nonveg', 'jain', 'egg') NOT NULL,
    allergens JSON NOT NULL,
    city VARCHAR(100) NOT NULL,
    budget DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS carts (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES user_profiles(id)
);

CREATE TABLE IF NOT EXISTS cart_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cart_id VARCHAR(50) NOT NULL,
    dish_id VARCHAR(10) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),

    UNIQUE (cart_id, dish_id),

    FOREIGN KEY (cart_id)
        REFERENCES carts(id) ON DELETE CASCADE,

    FOREIGN KEY (dish_id)
        REFERENCES dishes(id)
);

CREATE TABLE IF NOT EXISTS order_confirmations (
    confirmation_id VARCHAR(50) PRIMARY KEY,
    cart_id VARCHAR(50) NOT NULL,
    user_id VARCHAR(50),
    total DECIMAL(10,2) NOT NULL,
    cart_snapshot JSON NOT NULL,
    profile_snapshot JSON,
    expires_at DATETIME NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    approved BOOLEAN NOT NULL DEFAULT FALSE,
    budget_approved BOOLEAN NOT NULL DEFAULT FALSE,
    approved_at DATETIME,
    approved_address VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (cart_id)
        REFERENCES carts(id),

    FOREIGN KEY (user_id)
        REFERENCES user_profiles(id)
);

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    cart_id VARCHAR(50) NOT NULL,
    user_id VARCHAR(50),
    confirmation_id VARCHAR(50) NOT NULL UNIQUE,
    total DECIMAL(10,2) NOT NULL,
    delivery_address TEXT NOT NULL,

    status ENUM(
        'placed',
        'preparing',
        'out_for_delivery',
        'delivered',
        'cancelled'
    ) DEFAULT 'placed',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (cart_id)
        REFERENCES carts(id),

    FOREIGN KEY (user_id)
        REFERENCES user_profiles(id),

    FOREIGN KEY (confirmation_id)
        REFERENCES order_confirmations(confirmation_id)
);

CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(50) NOT NULL,
    dish_id VARCHAR(10) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    price DECIMAL(10,2) NOT NULL,

    FOREIGN KEY (order_id)
        REFERENCES orders(id),

    FOREIGN KEY (dish_id)
        REFERENCES dishes(id)
);

INSERT IGNORE INTO user_profiles (
    id, diet, allergens, city, budget
)
VALUES (
    'user001',
    'veg',
    JSON_ARRAY('peanut'),
    'Bengaluru',
    500
);