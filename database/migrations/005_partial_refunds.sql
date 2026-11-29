ALTER TABLE bookings MODIFY payment_status ENUM('unpaid','paid','partially_refunded','refunded') NOT NULL DEFAULT 'unpaid';
ALTER TABLE payments MODIFY status ENUM('succeeded','failed','partially_refunded','refunded') NOT NULL;
CREATE OR REPLACE VIEW revenue_summary AS
SELECT DATE(b.created_at) report_date,b.type,COUNT(*) booking_count,
SUM(CASE WHEN b.payment_status='paid' THEN b.total WHEN b.payment_status='partially_refunded' THEN b.total-COALESCE((SELECT SUM(r.amount) FROM refunds r WHERE r.booking_id=b.id),0) ELSE 0 END) revenue
FROM bookings b GROUP BY DATE(b.created_at),b.type;
