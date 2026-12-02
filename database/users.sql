
CREATE USER 'koolkarni_app'@'localhost' IDENTIFIED BY 'REPLACE_WITH_RANDOM_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON koolkarni_trips.* TO 'koolkarni_app'@'localhost';

SHOW GRANTS FOR 'koolkarni_app'@'localhost';


