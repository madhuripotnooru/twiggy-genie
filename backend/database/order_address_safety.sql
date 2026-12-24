-- Migration for older databases only.
-- Not required for fresh databases created using schema.sql.

USE twiggy_genie;

ALTER TABLE order_confirmations
ADD COLUMN approved_address VARCHAR(500) DEFAULT NULL;