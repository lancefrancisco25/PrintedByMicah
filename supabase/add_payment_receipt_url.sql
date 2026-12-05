-- Add customer payment receipt screenshot URL to payments
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS receipt_image_url TEXT NULL;
