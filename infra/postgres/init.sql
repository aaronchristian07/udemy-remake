CREATE USER course_user WITH PASSWORD 'applejuice';
CREATE USER payment_user WITH PASSWORD 'applejuice';
CREATE USER chat_user WITH PASSWORD 'applejuice';
CREATE USER livestream_user WITH PASSWORD 'applejuice';
CREATE USER video_worker_user WITH PASSWORD 'applejuice';
CREATE USER ai_user WITH PASSWORD 'applejuice';

CREATE DATABASE esdemy_course_db OWNER course_user;
CREATE DATABASE esdemy_payment_db OWNER payment_user;
CREATE DATABASE esdemy_chat_db OWNER chat_user;
CREATE DATABASE esdemy_livestream_db OWNER livestream_user;
CREATE DATABASE esdemy_video_worker_db OWNER video_worker_user;
CREATE DATABASE esdemy_ai_db OWNER ai_user;

\connect esdemy_livestream_db
CREATE EXTENSION IF NOT EXISTS pg_textsearch;

\connect esdemy_course_db
CREATE EXTENSION IF NOT EXISTS pg_textsearch;