-- PrintedByMicah Database Schema

CREATE DATABASE IF NOT EXISTS printedbymicah_db;
USE printedbymicah_db;

-- Catalogues
CREATE TABLE CATALOGUES (
    Catalogue_ID INT AUTO_INCREMENT PRIMARY KEY,
    Catalogue_Code VARCHAR(30) NOT NULL UNIQUE,
    Catalogue_Name VARCHAR(100) NOT NULL,
    Catalogue_Description TEXT,
    Banner_Image VARCHAR(255),
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Selections
CREATE TABLE SELECTIONS (
    Selection_ID INT AUTO_INCREMENT PRIMARY KEY,
    Catalogue_ID INT NOT NULL,
    Selection_Code VARCHAR(30) NOT NULL UNIQUE,
    Selection_Name VARCHAR(100) NOT NULL,
    Selection_Description TEXT,
    Display_Image VARCHAR(255),
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Catalogue_ID) REFERENCES CATALOGUES(Catalogue_ID)
);

-- Design Slots
CREATE TABLE DESIGN_SLOTS (
      Slot_ID INT AUTO_INCREMENT PRIMARY KEY,
      Slot_Name VARCHAR(60) NOT NULL UNIQUE
);

-- Designs
CREATE TABLE DESIGNS (
     Design_ID INT AUTO_INCREMENT PRIMARY KEY,
     Catalogue_ID INT NOT NULL,
     Selection_ID INT,
     Slot_ID INT,
     Design_Code VARCHAR(30) NOT NULL UNIQUE,
     Design_Name VARCHAR(100) NOT NULL,
     Display_Image VARCHAR(255) NOT NULL,
     Is_Active BOOLEAN DEFAULT TRUE,
     Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (Catalogue_ID) REFERENCES CATALOGUES(Catalogue_ID),
     FOREIGN KEY (Selection_ID) REFERENCES SELECTIONS(Selection_ID),
     FOREIGN KEY (Slot_ID) REFERENCES DESIGN_SLOTS(Slot_ID)
);

-- Merch Types
CREATE TABLE MERCH_TYPES (
     Merch_Type_ID INT AUTO_INCREMENT PRIMARY KEY,
     Merch_Code VARCHAR(30) NOT NULL UNIQUE,
     Merch_Name VARCHAR(100) NOT NULL,
     Category ENUM('Accessory', 'Apparel') NOT NULL,
     Base_Price DECIMAL(10, 2) DEFAULT 0.00,
     Requires_Size_Color BOOLEAN DEFAULT FALSE,
     Allows_Back_Design BOOLEAN DEFAULT FALSE,
     Back_Design_Fee DECIMAL(10, 2) DEFAULT 0.00,
     Is_Active BOOLEAN DEFAULT TRUE
);

-- Materials
CREATE TABLE MATERIALS (
   Material_ID INT AUTO_INCREMENT PRIMARY KEY,
   Merch_Type_ID INT NOT NULL,
   Material_Name VARCHAR(100) NOT NULL,
   Size VARCHAR(20) DEFAULT 'STD',
   Color VARCHAR(30) DEFAULT 'NONE',
   Additional_Price DECIMAL(10, 2) DEFAULT 0.00,
   Stock INT DEFAULT 0,
   Is_Active BOOLEAN DEFAULT TRUE,
   FOREIGN KEY (Merch_Type_ID) REFERENCES MERCH_TYPES(Merch_Type_ID)
);

-- Variations
CREATE TABLE VARIATIONS (
    Variation_ID INT AUTO_INCREMENT PRIMARY KEY,
    Design_ID INT NOT NULL,
    Merch_Type_ID INT NOT NULL,
    Price_Override DECIMAL(10, 2),
    Is_Active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (Design_ID) REFERENCES DESIGNS(Design_ID),
    FOREIGN KEY (Merch_Type_ID) REFERENCES MERCH_TYPES(Merch_Type_ID)
);

-- Customers
CREATE TABLE CUSTOMERS (
   Customer_ID INT AUTO_INCREMENT PRIMARY KEY,
   Google_ID VARCHAR(100) NOT NULL UNIQUE,
   Full_Name VARCHAR(100) NOT NULL,
   Email VARCHAR(150) NOT NULL UNIQUE,
   Phone_Number VARCHAR(20),
   Default_Address TEXT,
   Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cart Items
CREATE TABLE CART_ITEMS (
    Cart_Item_ID INT AUTO_INCREMENT PRIMARY KEY,
    Customer_ID INT NOT NULL,
    Material_ID INT NOT NULL,
    Front_Design_ID INT NOT NULL,
    Back_Design_ID INT,
    Quantity INT DEFAULT 1,
    Added_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Customer_ID) REFERENCES CUSTOMERS(Customer_ID) ON DELETE CASCADE,
    FOREIGN KEY (Material_ID) REFERENCES MATERIALS(Material_ID),
    FOREIGN KEY (Front_Design_ID) REFERENCES DESIGNS(Design_ID),
    FOREIGN KEY (Back_Design_ID) REFERENCES DESIGNS(Design_ID)
);

-- Orders
CREATE TABLE ORDERS (
    Order_ID INT AUTO_INCREMENT PRIMARY KEY,
    Order_Number VARCHAR(30) NOT NULL UNIQUE,
    Customer_ID INT NOT NULL,
    Order_Status ENUM('Awaiting Shipping Fee', 'Pending Payment', 'Queued', 'In Production', 'Ready', 'Shipped',
        'Completed', 'Cancelled') DEFAULT 'Awaiting Shipping Fee',
    Discount_Amount DECIMAL(10, 2) DEFAULT 0.00,
    Total_Amount DECIMAL(10, 2) DEFAULT 0.00,
    Payment_Due_At DATETIME,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Customer_ID) REFERENCES CUSTOMERS(Customer_ID)
);

-- Order Items
CREATE TABLE ORDER_ITEMS (
     Order_Item_ID INT AUTO_INCREMENT PRIMARY KEY,
     Order_ID INT NOT NULL,
     Material_ID INT NOT NULL,
     Front_Design_ID INT NOT NULL,
     Back_Design_ID INT,
     Quantity INT DEFAULT 1,
     Unit_Price DECIMAL(10, 2) DEFAULT 0.00,
     Back_Design_Fee DECIMAL(10, 2) DEFAULT 0.00,
     Subtotal DECIMAL(10, 2) DEFAULT 0.00,
     FOREIGN KEY (Order_ID) REFERENCES ORDERS(Order_ID),
     FOREIGN KEY (Material_ID) REFERENCES MATERIALS(Material_ID),
     FOREIGN KEY (Front_Design_ID) REFERENCES DESIGNS(Design_ID),
     FOREIGN KEY (Back_Design_ID) REFERENCES DESIGNS(Design_ID)
);

-- Payments
CREATE TABLE PAYMENTS (
      Payment_ID INT AUTO_INCREMENT PRIMARY KEY,
      Order_ID INT NOT NULL,
      Payment_Method ENUM('GCash', 'Bank Transfer') DEFAULT 'GCash',
      Amount_Paid DECIMAL(10, 2) NOT NULL,
      Reference_Number VARCHAR(100) NOT NULL UNIQUE,
      Payment_Status ENUM('Pending', 'Paid', 'Failed', 'Refunded') DEFAULT 'Pending',
      Paid_At DATETIME,
      FOREIGN KEY (Order_ID) REFERENCES ORDERS(Order_ID)
);

-- Shipments
CREATE TABLE SHIPMENTS (
       Shipment_ID INT AUTO_INCREMENT PRIMARY KEY,
       Order_ID INT NOT NULL UNIQUE,
       Recipient_Name VARCHAR(100) NOT NULL,
       Recipient_Phone VARCHAR(20) NOT NULL,
       Shipping_Address TEXT NOT NULL,
       Map_Pin_Or_Notes VARCHAR(255),
       Courier ENUM('J&T Express', 'GrabExpress', 'Lalamove') NOT NULL,
       Tracking_Code VARCHAR(100),
       Tracking_URL VARCHAR(500),
       Shipping_Fee DECIMAL(10, 2) DEFAULT 0.00,
       Shipped_At DATETIME,
       FOREIGN KEY (Order_ID) REFERENCES ORDERS(Order_ID)
);