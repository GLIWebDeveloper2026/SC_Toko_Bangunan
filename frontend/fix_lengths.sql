ALTER TABLE products ALTER COLUMN image_url TYPE text;
ALTER TABLE products ALTER COLUMN name TYPE varchar(500);
ALTER TABLE products ALTER COLUMN sku TYPE varchar(150);
ALTER TABLE products ALTER COLUMN slug TYPE varchar(500);
ALTER TABLE categories ALTER COLUMN name TYPE varchar(255);
ALTER TABLE categories ALTER COLUMN slug TYPE varchar(500);
ALTER TABLE units ALTER COLUMN code TYPE varchar(100);
ALTER TABLE units ALTER COLUMN name TYPE varchar(150);
