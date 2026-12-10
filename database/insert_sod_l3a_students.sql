-- ============================================================
-- INSERT 66 students into SOD L3 A
-- Step 1: Run the query below to get your class_id:
--   SELECT cd.id FROM mtc_db.class_definition cd
--   JOIN mtc_db.programme p ON p.id = cd.programme_id
--   JOIN mtc_db.level l ON l.id = cd.level_id
--   WHERE p.code = 'SOD' AND l.code = 'L3' AND cd.stream = 'A';
--
-- Step 2: Replace @class_id value below with the result, then run.
-- ============================================================

SET @class_id = (
    SELECT cd.id FROM mtc_db.class_definition cd
    JOIN mtc_db.programme p ON p.id = cd.programme_id
    JOIN mtc_db.level l ON l.id = cd.level_id
    WHERE p.code = 'SOD' AND l.code = 'L3' AND cd.stream = 'A'
    LIMIT 1
);

SET @year = YEAR(CURDATE()) MOD 100; -- last 2 digits e.g. 26

-- ── Insert students ──────────────────────────────────────────
INSERT IGNORE INTO mtc_db.student (student_number, full_name, gender, status, created_at) VALUES
(CONCAT(@year,'MTC101'), 'ABAYO Hope',                        '',  'active', NOW()),
(CONCAT(@year,'MTC102'), 'BAYISENGE HIRWA HANSEIN',           '',  'active', NOW()),
(CONCAT(@year,'MTC103'), 'BYIRINGIRO MUGISHA Elie',           '',  'active', NOW()),
(CONCAT(@year,'MTC104'), 'CHANCE Ramadhane',                  '',  'active', NOW()),
(CONCAT(@year,'MTC105'), 'CYUBAHIRO Fabregas',                '',  'active', NOW()),
(CONCAT(@year,'MTC106'), 'CYUSA Arsene',                      '',  'active', NOW()),
(CONCAT(@year,'MTC107'), 'DUSHIMIMANA Elissa',                '',  'active', NOW()),
(CONCAT(@year,'MTC108'), 'Eddy BARAKA',                       '',  'active', NOW()),
(CONCAT(@year,'MTC109'), 'HAKIZIMFURA OMAR',                  '',  'active', NOW()),
(CONCAT(@year,'MTC110'), 'IMANIRANZI JEAN D''AMOUR',          '',  'active', NOW()),
(CONCAT(@year,'MTC111'), 'IMENA LEON VALENTIN',               '',  'active', NOW()),
(CONCAT(@year,'MTC112'), 'INGABIRE Kenia',                    '',  'active', NOW()),
(CONCAT(@year,'MTC113'), 'IRADUKUNDA AGASARO CYNTHIA',        '',  'active', NOW()),
(CONCAT(@year,'MTC114'), 'IRAKOZE Carine',                    '',  'active', NOW()),
(CONCAT(@year,'MTC115'), 'IRAKOZE Louis',                     '',  'active', NOW()),
(CONCAT(@year,'MTC116'), 'IRAKOZE OBED',                      '',  'active', NOW()),
(CONCAT(@year,'MTC117'), 'IRAKOZE TETA Sandrine',             '',  'active', NOW()),
(CONCAT(@year,'MTC118'), 'IRANZI ADOLPHE',                    '',  'active', NOW()),
(CONCAT(@year,'MTC119'), 'IRATUZI JEHOVANIS',                 '',  'active', NOW()),
(CONCAT(@year,'MTC120'), 'ISABWE BENJAMIN',                   '',  'active', NOW()),
(CONCAT(@year,'MTC121'), 'ISHIMWE Claude',                    '',  'active', NOW()),
(CONCAT(@year,'MTC122'), 'ISHIMWE Jean Remy',                 '',  'active', NOW()),
(CONCAT(@year,'MTC123'), 'ISHIMWE OLIVIER',                   '',  'active', NOW()),
(CONCAT(@year,'MTC124'), 'ISHIMWE TETA PASCALINE',            '',  'active', NOW()),
(CONCAT(@year,'MTC125'), 'KABATESI DENYSE',                   '',  'active', NOW()),
(CONCAT(@year,'MTC126'), 'KAMAGAJU Kenie',                    '',  'active', NOW()),
(CONCAT(@year,'MTC127'), 'KASINE ELISABETH',                  '',  'active', NOW()),
(CONCAT(@year,'MTC128'), 'KEZA Laura',                        '',  'active', NOW()),
(CONCAT(@year,'MTC129'), 'KWIZERA Josue Chance',              '',  'active', NOW()),
(CONCAT(@year,'MTC130'), 'MANZI FABRICE',                     '',  'active', NOW()),
(CONCAT(@year,'MTC131'), 'MUCYO FRANK',                       '',  'active', NOW()),
(CONCAT(@year,'MTC132'), 'MUGISHA DENI',                      '',  'active', NOW()),
(CONCAT(@year,'MTC133'), 'MUGISHA Djuma',                     '',  'active', NOW()),
(CONCAT(@year,'MTC134'), 'MUGISHA SERGE',                     '',  'active', NOW()),
(CONCAT(@year,'MTC135'), 'MUSABYIMANA ESCA GALLED',           '',  'active', NOW()),
(CONCAT(@year,'MTC136'), 'MUSHIMIYIMANA Divine',              '',  'active', NOW()),
(CONCAT(@year,'MTC137'), 'MUSHIMIYIMANA GELARDINE',           '',  'active', NOW()),
(CONCAT(@year,'MTC138'), 'MUTONI FLORENCE',                   '',  'active', NOW()),
(CONCAT(@year,'MTC139'), 'MWUMVANEZA SADY',                   '',  'active', NOW()),
(CONCAT(@year,'MTC140'), 'NDIZEYE John Kelly',                '',  'active', NOW()),
(CONCAT(@year,'MTC141'), 'NGARIGARI RAMADHAN',                '',  'active', NOW()),
(CONCAT(@year,'MTC142'), 'NISINGIZWE OBED',                   '',  'active', NOW()),
(CONCAT(@year,'MTC143'), 'NIYIZIBYOSE SEDRICK',               '',  'active', NOW()),
(CONCAT(@year,'MTC144'), 'NIYOGISUBIZO BELLA',                '',  'active', NOW()),
(CONCAT(@year,'MTC145'), 'NIYOMUKIZA Patrick',                '',  'active', NOW()),
(CONCAT(@year,'MTC146'), 'NIYONKURU GUSTAVE',                 '',  'active', NOW()),
(CONCAT(@year,'MTC147'), 'NIYONKURU Janvier',                 '',  'active', NOW()),
(CONCAT(@year,'MTC148'), 'NSANZABAGANWA BOLIS',               '',  'active', NOW()),
(CONCAT(@year,'MTC149'), 'NSENGIYAREMYE Thiery',              '',  'active', NOW()),
(CONCAT(@year,'MTC150'), 'NSHIMIYIMANA Tresor',               '',  'active', NOW()),
(CONCAT(@year,'MTC151'), 'NTWARI Joshua',                     '',  'active', NOW()),
(CONCAT(@year,'MTC152'), 'NTWARI KEVIN',                      '',  'active', NOW()),
(CONCAT(@year,'MTC153'), 'NYIRANSHIMYUMUKIZA ODETTE',         '',  'active', NOW()),
(CONCAT(@year,'MTC154'), 'RUSARO LIZA',                       '',  'active', NOW()),
(CONCAT(@year,'MTC155'), 'SEZERANO Jean Damour',              '',  'active', NOW()),
(CONCAT(@year,'MTC156'), 'TUMUSIFU Nelly',                    '',  'active', NOW()),
(CONCAT(@year,'MTC157'), 'TUYISHIME INEZA QUEEN',             '',  'active', NOW()),
(CONCAT(@year,'MTC158'), 'TUYUMVIRE DIDIER',                  '',  'active', NOW()),
(CONCAT(@year,'MTC159'), 'TWIZEYIMANA Omega',                 '',  'active', NOW()),
(CONCAT(@year,'MTC160'), 'UMUTONIWASE MARIE IMMACULEE',       '',  'active', NOW()),
(CONCAT(@year,'MTC161'), 'UMWAMIKAZI SAMUELLA',               '',  'active', NOW()),
(CONCAT(@year,'MTC162'), 'UWIDUHAYE JEANNE D''ARC',           '',  'active', NOW()),
(CONCAT(@year,'MTC163'), 'UWIHIRWE SALOMON',                  '',  'active', NOW()),
(CONCAT(@year,'MTC164'), 'UWIRINGIYIMANA CONSOLEE',           '',  'active', NOW()),
(CONCAT(@year,'MTC165'), 'UWITUMA Emmanuel',                  '',  'active', NOW()),
(CONCAT(@year,'MTC166'), 'UZABAKIRIHO Desire',                '',  'active', NOW());

-- ── Enrol all inserted students into SOD L3 A ────────────────
-- Get the admin user id (enrolled_by)
SET @admin_id = (SELECT id FROM mtc_db.user WHERE is_superuser = 1 LIMIT 1);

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
WHERE s.student_number LIKE CONCAT(@year, 'MTC1%')
  AND s.student_number REGEXP CONCAT('^', @year, 'MTC1[0-9]{2}$')
  AND NOT EXISTS (
      SELECT 1 FROM mtc_db.enrolment e
      WHERE e.student_id = s.id AND e.class_def_id = @class_id
  );

-- ── Verify ───────────────────────────────────────────────────
SELECT COUNT(*) as students_inserted
FROM mtc_db.student
WHERE student_number LIKE CONCAT(@year, 'MTC1%')
  AND student_number REGEXP CONCAT('^', @year, 'MTC1[0-9]{2}$');

SELECT COUNT(*) as students_enrolled
FROM mtc_db.enrolment
WHERE class_def_id = @class_id AND status = 'active';
