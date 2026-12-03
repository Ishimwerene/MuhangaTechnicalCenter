-- ============================================================
--  MTC Academic Management System — MySQL Schema
--  Version 1.2
--  Run once to initialise the database.
--  Django migrations will manage future changes.
-- ============================================================

CREATE DATABASE IF NOT EXISTS mtc_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mtc_db;

-- (Django manages table creation via migrations.
--  This file is provided as documentation and for
--  manual inspection or cold-start reference.)

-- See backend/apps/*/models.py for the authoritative schema.
-- To create all tables: python manage.py migrate
