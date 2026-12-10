-- ============================================================
-- STEP 1: Add missing columns to subject_assignment table
-- ============================================================
ALTER TABLE mtc_db.subject_assignment
  ADD COLUMN IF NOT EXISTS cat_max  SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS exam_max SMALLINT UNSIGNED NOT NULL DEFAULT 100;

-- ============================================================
-- STEP 2: Add missing columns to subject_mark_record table
--         (from migration 0008 - may also not have run)
-- ============================================================
CREATE TABLE IF NOT EXISTS mtc_db.subject_mark_record (
    id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subject_assignment_id BIGINT UNSIGNED NOT NULL,
    student_id       BIGINT UNSIGNED NOT NULL,
    cat_mark         DECIMAL(5,2)    NULL,
    cat_max          SMALLINT UNSIGNED NOT NULL DEFAULT 100,
    cat_submitted_at DATETIME        NULL,
    exam_mark        DECIMAL(5,2)    NULL,
    exam_max         SMALLINT UNSIGNED NOT NULL DEFAULT 100,
    exam_submitted_at DATETIME       NULL,
    total_mark       DECIMAL(6,2)    NULL,
    position         SMALLINT UNSIGNED NULL,
    status           VARCHAR(20)     NOT NULL DEFAULT 'cat_draft',
    rejection_reason TEXT            NOT NULL DEFAULT '',
    entered_by_id    BIGINT UNSIGNED NOT NULL,
    approved_by_id   BIGINT UNSIGNED NULL,
    rejected_by_id   BIGINT UNSIGNED NULL,
    approved_at      DATETIME        NULL,
    created_at       DATETIME        NOT NULL DEFAULT NOW(),
    updated_at       DATETIME        NOT NULL DEFAULT NOW() ON UPDATE NOW(),
    UNIQUE KEY unique_subject_assignment_student (subject_assignment_id, student_id),
    FOREIGN KEY (subject_assignment_id) REFERENCES mtc_db.subject_assignment(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES mtc_db.student(id),
    FOREIGN KEY (entered_by_id) REFERENCES mtc_db.user(id),
    FOREIGN KEY (approved_by_id) REFERENCES mtc_db.user(id),
    FOREIGN KEY (rejected_by_id) REFERENCES mtc_db.user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- STEP 3: Mark all pending migrations as applied in Django
-- ============================================================
INSERT IGNORE INTO mtc_db.django_migrations (app, name, applied)
VALUES
  ('academic', '0008_subject_mark_record',           NOW()),
  ('academic', '0009_subjectassignment_cat_exam_max', NOW());

-- ============================================================
-- STEP 4: Assign Python Programming to teacher Ishimwe
--         for class SOD L3 A (class_id = 1)
-- ============================================================

-- Get IDs we need
SET @subject_id = (SELECT id FROM mtc_db.subject WHERE code = 'PY101' LIMIT 1);
SET @class_id   = 1;
SET @teacher_id = (
    SELECT tp.id FROM mtc_db.teacher_profile tp
    JOIN mtc_db.user u ON u.id = tp.user_id
    WHERE u.full_name LIKE '%Ishimwe%'
    ORDER BY tp.id LIMIT 1
);
SET @admin_id = (SELECT id FROM mtc_db.user WHERE is_superuser = 1 LIMIT 1);

-- Insert if subject and teacher found
INSERT IGNORE INTO mtc_db.subject_assignment
    (subject_id, class_def_id, teacher_id, cat_max, exam_max, assigned_by_id, assigned_at)
SELECT @subject_id, @class_id, @teacher_id, 100, 100, @admin_id, NOW()
WHERE @subject_id IS NOT NULL AND @teacher_id IS NOT NULL;

-- ============================================================
-- STEP 5: Verify everything
-- ============================================================
SELECT 'subject_assignment columns:' as check_step;
SHOW COLUMNS FROM mtc_db.subject_assignment;

SELECT 'assignments in database:' as check_step;
SELECT sa.id,
       s.name    AS subject,
       s.code    AS code,
       CONCAT(p.code,' ',l.code,' ',cd.stream) AS class_label,
       u.full_name AS teacher,
       sa.cat_max,
       sa.exam_max
FROM mtc_db.subject_assignment sa
JOIN mtc_db.subject           s  ON s.id  = sa.subject_id
JOIN mtc_db.class_definition  cd ON cd.id = sa.class_def_id
JOIN mtc_db.programme         p  ON p.id  = cd.programme_id
JOIN mtc_db.level             l  ON l.id  = cd.level_id
JOIN mtc_db.teacher_profile   tp ON tp.id = sa.teacher_id
JOIN mtc_db.user              u  ON u.id  = tp.user_id;
