-- ============================================================
-- Create subject_mark_record WITHOUT foreign keys (avoids type mismatch)
-- ============================================================

CREATE TABLE IF NOT EXISTS mtc_db.subject_mark_record (
    id                    BIGINT         AUTO_INCREMENT PRIMARY KEY,
    subject_assignment_id BIGINT         NOT NULL,
    student_id            BIGINT         NOT NULL,
    cat_mark              DECIMAL(5,2)   NULL,
    cat_max               SMALLINT       NOT NULL DEFAULT 100,
    cat_attendance        VARCHAR(15)    NOT NULL DEFAULT 'not_entered',
    cat_submitted_at      DATETIME       NULL,
    exam_mark             DECIMAL(5,2)   NULL,
    exam_max              SMALLINT       NOT NULL DEFAULT 100,
    exam_attendance       VARCHAR(15)    NOT NULL DEFAULT 'not_entered',
    exam_submitted_at     DATETIME       NULL,
    total_mark            DECIMAL(6,2)   NULL,
    position              SMALLINT       NULL,
    status                VARCHAR(20)    NOT NULL DEFAULT 'cat_draft',
    rejection_reason      TEXT           NOT NULL DEFAULT '',
    entered_by_id         BIGINT         NOT NULL,
    approved_by_id        BIGINT         NULL,
    rejected_by_id        BIGINT         NULL,
    approved_at           DATETIME       NULL,
    created_at            DATETIME       NOT NULL DEFAULT NOW(),
    updated_at            DATETIME       NOT NULL DEFAULT NOW() ON UPDATE NOW(),
    UNIQUE KEY uq_subj_student (subject_assignment_id, student_id),
    INDEX idx_assignment   (subject_assignment_id),
    INDEX idx_student      (student_id),
    INDEX idx_entered_by   (entered_by_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add attendance columns if table already existed without them
ALTER TABLE mtc_db.subject_mark_record
  ADD COLUMN IF NOT EXISTS cat_attendance  VARCHAR(15) NOT NULL DEFAULT 'not_entered',
  ADD COLUMN IF NOT EXISTS exam_attendance VARCHAR(15) NOT NULL DEFAULT 'not_entered';

-- Mark pending migrations as applied so Django won't try to run them
INSERT IGNORE INTO mtc_db.django_migrations (app, name, applied) VALUES
  ('academic', '0008_subject_mark_record',            NOW()),
  ('academic', '0009_subjectassignment_cat_exam_max',  NOW());

-- Verify result
SELECT COUNT(*) as record_count FROM mtc_db.subject_mark_record;
SHOW COLUMNS FROM mtc_db.subject_mark_record;
