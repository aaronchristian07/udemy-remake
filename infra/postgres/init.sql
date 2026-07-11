CREATE DATABASE esdemy_course_db;
CREATE DATABASE esdemy_payment_db;
CREATE DATABASE esdemy_chat_db;
CREATE DATABASE esdemy_livestream_db;

CREATE USER course_user WITH PASSWORD 'applejuice';
GRANT ALL PRIVILEGES ON DATABASE esdemy_course_db TO course_user;

CREATE USER payment_user WITH PASSWORD 'applejuice';
GRANT ALL PRIVILEGES ON DATABASE esdemy_payment_db TO payment_user;

CREATE USER chat_user WITH PASSWORD 'applejuice';
GRANT ALL PRIVILEGES ON DATABASE esdemy_chat_db TO chat_user;

CREATE USER livestream_user WITH PASSWORD 'applejuice';
GRANT ALL PRIVILEGES ON DATABASE esdemy_livestream_db TO livestream_user;