-- ============================================================
-- INSERT 66 students into SOD L3 A (class_id = 1)
-- Run this entire script in phpMyAdmin SQL tab
-- ============================================================

SET @class_id = 1;
SET @admin_id = (SELECT id FROM mtc_db.user WHERE is_superuser = 1 LIMIT 1);

-- ── Step 1: Insert students ───────────────────────────────────
INSERT IGNORE INTO mtc_db.student (student_number, full_name, gender, status, created_at) VALUES
('26MTC101', 'ABAYO Hope',                        '', 'active', NOW()),
('26MTC102', 'BAYISENGE HIRWA HANSEIN',            '', 'active', NOW()),
('26MTC103', 'BYIRINGIRO MUGISHA Elie',            '', 'active', NOW()),
('26MTC104', 'CHANCE Ramadhane',                   '', 'active', NOW()),
('26MTC105', 'CYUBAHIRO Fabregas',                 '', 'active', NOW()),
('26MTC106', 'CYUSA Arsene',                       '', 'active', NOW()),
('26MTC107', 'DUSHIMIMANA Elissa',                 '', 'active', NOW()),
('26MTC108', 'Eddy BARAKA',                        '', 'active', NOW()),
('26MTC109', 'HAKIZIMFURA OMAR',                   '', 'active', NOW()),
('26MTC110', 'IMANIRANZI JEAN D''AMOUR',           '', 'active', NOW()),
('26MTC111', 'IMENA LEON VALENTIN',                '', 'active', NOW()),
('26MTC112', 'INGABIRE Kenia',                     '', 'active', NOW()),
('26MTC113', 'IRADUKUNDA AGASARO CYNTHIA',         '', 'active', NOW()),
('26MTC114', 'IRAKOZE Carine',                     '', 'active', NOW()),
('26MTC115', 'IRAKOZE Louis',                      '', 'active', NOW()),
('26MTC116', 'IRAKOZE OBED',                       '', 'active', NOW()),
('26MTC117', 'IRAKOZE TETA Sandrine',              '', 'active', NOW()),
('26MTC118', 'IRANZI ADOLPHE',                     '', 'active', NOW()),
('26MTC119', 'IRATUZI JEHOVANIS',                  '', 'active', NOW()),
('26MTC120', 'ISABWE BENJAMIN',                    '', 'active', NOW()),
('26MTC121', 'ISHIMWE Claude',                     '', 'active', NOW()),
('26MTC122', 'ISHIMWE Jean Remy',                  '', 'active', NOW()),
('26MTC123', 'ISHIMWE OLIVIER',                    '', 'active', NOW()),
('26MTC124', 'ISHIMWE TETA PASCALINE',             '', 'active', NOW()),
('26MTC125', 'KABATESI DENYSE',                    '', 'active', NOW()),
('26MTC126', 'KAMAGAJU Kenie',                     '', 'active', NOW()),
('26MTC127', 'KASINE ELISABETH',                   '', 'active', NOW()),
('26MTC128', 'KEZA Laura',                         '', 'active', NOW()),
('26MTC129', 'KWIZERA Josue Chance',               '', 'active', NOW()),
('26MTC130', 'MANZI FABRICE',                      '', 'active', NOW()),
('26MTC131', 'MUCYO FRANK',                        '', 'active', NOW()),
('26MTC132', 'MUGISHA DENI',                       '', 'active', NOW()),
('26MTC133', 'MUGISHA Djuma',                      '', 'active', NOW()),
('26MTC134', 'MUGISHA SERGE',                      '', 'active', NOW()),
('26MTC135', 'MUSABYIMANA ESCA GALLED',            '', 'active', NOW()),
('26MTC136', 'MUSHIMIYIMANA Divine',               '', 'active', NOW()),
('26MTC137', 'MUSHIMIYIMANA GELARDINE',            '', 'active', NOW()),
('26MTC138', 'MUTONI FLORENCE',                    '', 'active', NOW()),
('26MTC139', 'MWUMVANEZA SADY',                    '', 'active', NOW()),
('26MTC140', 'NDIZEYE John Kelly',                 '', 'active', NOW()),
('26MTC141', 'NGARIGARI RAMADHAN',                 '', 'active', NOW()),
('26MTC142', 'NISINGIZWE OBED',                    '', 'active', NOW()),
('26MTC143', 'NIYIZIBYOSE SEDRICK',                '', 'active', NOW()),
('26MTC144', 'NIYOGISUBIZO BELLA',                 '', 'active', NOW()),
('26MTC145', 'NIYOMUKIZA Patrick',                 '', 'active', NOW()),
('26MTC146', 'NIYONKURU GUSTAVE',                  '', 'active', NOW()),
('26MTC147', 'NIYONKURU Janvier',                  '', 'active', NOW()),
('26MTC148', 'NSANZABAGANWA BOLIS',                '', 'active', NOW()),
('26MTC149', 'NSENGIYAREMYE Thiery',               '', 'active', NOW()),
('26MTC150', 'NSHIMIYIMANA Tresor',                '', 'active', NOW()),
('26MTC151', 'NTWARI Joshua',                      '', 'active', NOW()),
('26MTC152', 'NTWARI KEVIN',                       '', 'active', NOW()),
('26MTC153', 'NYIRANSHIMYUMUKIZA ODETTE',          '', 'active', NOW()),
('26MTC154', 'RUSARO LIZA',                        '', 'active', NOW()),
('26MTC155', 'SEZERANO Jean Damour',               '', 'active', NOW()),
('26MTC156', 'TUMUSIFU Nelly',                     '', 'active', NOW()),
('26MTC157', 'TUYISHIME INEZA QUEEN',              '', 'active', NOW()),
('26MTC158', 'TUYUMVIRE DIDIER',                   '', 'active', NOW()),
('26MTC159', 'TWIZEYIMANA Omega',                  '', 'active', NOW()),
('26MTC160', 'UMUTONIWASE MARIE IMMACULEE',        '', 'active', NOW()),
('26MTC161', 'UMWAMIKAZI SAMUELLA',                '', 'active', NOW()),
('26MTC162', 'UWIDUHAYE JEANNE D''ARC',            '', 'active', NOW()),
('26MTC163', 'UWIHIRWE SALOMON',                   '', 'active', NOW()),
('26MTC164', 'UWIRINGIYIMANA CONSOLEE',            '', 'active', NOW()),
('26MTC165', 'UWITUMA Emmanuel',                   '', 'active', NOW()),
('26MTC166', 'UZABAKIRIHO Desire',                 '', 'active', NOW());

-- ── Step 2: Enrol all into SOD L3 A (class_id = 1) ───────────
INSERT IGNORE INTO mtc_db.enrolment
    (student_id, class_def_id, enrolment_date, status, enrolled_by_id, created_at)
SELECT
    s.id,
    @class_id,
    CURDATE(),
    'active',
    @admin_id,
    NOW()
FROM mtc_db.student s
WHERE s.student_number IN (
    '26MTC101','26MTC102','26MTC103','26MTC104','26MTC105',
    '26MTC106','26MTC107','26MTC108','26MTC109','26MTC110',
    '26MTC111','26MTC112','26MTC113','26MTC114','26MTC115',
    '26MTC116','26MTC117','26MTC118','26MTC119','26MTC120',
    '26MTC121','26MTC122','26MTC123','26MTC124','26MTC125',
    '26MTC126','26MTC127','26MTC128','26MTC129','26MTC130',
    '26MTC131','26MTC132','26MTC133','26MTC134','26MTC135',
    '26MTC136','26MTC137','26MTC138','26MTC139','26MTC140',
    '26MTC141','26MTC142','26MTC143','26MTC144','26MTC145',
    '26MTC146','26MTC147','26MTC148','26MTC149','26MTC150',
    '26MTC151','26MTC152','26MTC153','26MTC154','26MTC155',
    '26MTC156','26MTC157','26MTC158','26MTC159','26MTC160',
    '26MTC161','26MTC162','26MTC163','26MTC164','26MTC165',
    '26MTC166'
);

-- ── Step 3: Verify ────────────────────────────────────────────
SELECT
    (SELECT COUNT(*) FROM mtc_db.student WHERE student_number LIKE '26MTC1%') AS students_created,
    (SELECT COUNT(*) FROM mtc_db.enrolment WHERE class_def_id = 1 AND status = 'active') AS students_enrolled;
