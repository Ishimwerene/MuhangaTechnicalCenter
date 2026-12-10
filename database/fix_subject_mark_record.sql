-- ============================================================
-- Create subject_mark_record table if it doesn't exist
-- Also add attendance columns if missing
-- ============================================================

CREATE TABLE IF NOT EXISTS mtc_db.subject_mark_record (
    id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subject_assignment_id BIGINT UNSIGNED NOT NULL,
    student_id        BIGINT UNSIGNED NOT NULL,
    cat_mark          DECIMAL(5,2)     NULL,
    cat_max           SMALLINT UNSIGNED NOT NULL DEFAULT 100,
    cat_attendance    VARCHAR(15)      NOT NULL DEFAULT 'not_entered',
    cat_submitted_at  DATETIME         NULL,
    exam_mark         DECIMAL(5,2)     NULL,
    exam_max          SMALLINT UNSIGNED NOT NULL DEFAULT 100,
    exam_attendance   VARCHAR(15)      NOT NULL DEFAULT 'not_entered',
    exam_submitted_at DATETIME         NULL,
    total_mark        DECIMAL(6,2)     NULL,
    position          SMALLINT UNSIGNED NULL,
    status            VARCHAR(20)      NOT NULL DEFAULT 'cat_draft',
    rejection_reason  TEXT             NOT NULL DEFAULT '',
    entered_by_id     BIGINT UNSIGNED  NOT NULL,
    approved_by_id    BIGINT UNSIGNED  NULL,
    rejected_by_id    BIGINT UNSIGNED  NULL,
    approved_at       DATETIME         NULL,
    created_at        DATETIME         NOT NULL DEFAULT NOW(),
    updated_at        DATETIME         NOT NULL DEFAULT NOW() ON UPDATE NOW(),
    UNIQUE KEY unique_subject_student (subject_assignment_id, student_id),
    FOREIGN KEY (subject_assignment_id) REFERENCES mtc_db.subject_assignment(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id)   REFERENCES mtc_db.student(id),
    FOREIGN KEY (entered_by_id)  REFERENCES mtc_db.user(id),
    FOREIGN KEY (approved_by_id) REFERENCES mtc_db.user(id),
    FOREIGN KEY (rejected_by_id) REFERENCES mtc_db.user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add attendance columns if the table already existed without them
ALTER TABLE mtc_db.subject_mark_record
  ADD COLUMN IF NOT EXISTS cat_attendance  VARCHAR(15) NOT NULL DEFAULT 'not_entered',
  ADD COLUMN IF NOT EXISTS exam_attendance VARCHAR(15) NOT NULL DEFAULT 'not_entered';

-- Mark migrations as done
INSERT IGNORE INTO mtc_db.django_migrations (app, name, applied) VALUES
  ('academic', '0008_subject_mark_record',            NOW()),
  ('academic', '0009_subjectassignment_cat_exam_max',  NOW());

-- Verify
SELECT 'subject_mark_record table:' as info;
SHOW COLUMNS FROM mtc_db.subject_mark_record;
