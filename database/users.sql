-- Run with an administrator account once; substitute database, user, and secret values securely.
-- Create a dedicated runtime identity with no global privileges.
CREATE USER 'koolkarni_app'@'localhost' IDENTIFIED BY 'REPLACE_WITH_RANDOM_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON koolkarni_trips.* TO 'koolkarni_app'@'localhost';
-- Runtime schema DDL belongs to the separate migration administrator.
-- REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'koolkarni_app'@'localhost';
-- GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON koolkarni_trips.* TO 'koolkarni_app'@'localhost';
SHOW GRANTS FOR 'koolkarni_app'@'localhost';


