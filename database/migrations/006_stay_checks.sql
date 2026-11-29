ALTER TABLE hotel_booking_details ADD CONSTRAINT chk_positive_stay CHECK(rooms>0 AND guests>0);
