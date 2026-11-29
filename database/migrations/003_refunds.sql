CREATE TABLE IF NOT EXISTS refunds (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, booking_id BIGINT UNSIGNED NOT NULL, payment_id BIGINT UNSIGNED NULL, amount DECIMAL(10,2) NOT NULL, status ENUM('pending','succeeded','failed') NOT NULL DEFAULT 'succeeded', transaction_ref VARCHAR(40) NOT NULL UNIQUE, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(booking_id) REFERENCES bookings(id), FOREIGN KEY(payment_id) REFERENCES payments(id), CHECK(amount>=0));
INSERT IGNORE INTO cancellation_policies(type,name,hours_before_departure,refund_percent) VALUES
('bus','Standard cancellation within 24 hours',0,50),('bus','Standard cancellation 24 hours ahead',24,90),
('train','Standard cancellation within 24 hours',0,50),('train','Standard cancellation 24 hours ahead',24,90),
('flight','Standard cancellation within 24 hours',0,50),('flight','Standard cancellation 24 hours ahead',24,90),
('hotel','Standard cancellation within 24 hours',0,50),('hotel','Standard cancellation 24 hours ahead',24,90);
