ALTER TABLE user_profiles
  ADD COLUMN date_of_birth DATE NULL,
  ADD COLUMN gender VARCHAR(40) NULL,
  ADD COLUMN nationality VARCHAR(80) NULL,
  ADD COLUMN address VARCHAR(500) NULL,
  ADD COLUMN emergency_contact_name VARCHAR(120) NULL,
  ADD COLUMN emergency_contact_phone VARCHAR(30) NULL;
