# Muhanga Technical Center — School Website & Academic Management System

## Stack
| Layer    | Technology |
|----------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend  | Python / Django REST Framework |
| Database | MySQL |
| Auth     | JWT (SimpleJWT) |
| SMS      | Configurable Rwanda SMS provider |
| Queue    | Celery + Redis |

---

## Project Structure
```
MuhangaTechnicalCenter/
├── backend/
│   ├── mtc/              # Django project (settings, urls, wsgi, celery)
│   ├── apps/
│   │   ├── users/        # Custom user model, roles, permissions
│   │   ├── academic/     # Academic years, classes, students, enrolments, marks, promotion
│   │   ├── content/      # Public website content (news, announcements)
│   │   └── sms/          # SMS templates, sending, logs
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/          # Axios client + per-module API functions
│   │   ├── store/        # Zustand auth store
│   │   ├── components/   # Layout (StaffLayout) + UI components
│   │   └── pages/
│   │       ├── public/   # Home, About, Programmes, News, Contact
│   │       ├── staff/
│   │       │   ├── academic/  # AcademicYears, Classes, Assessments, MarksEntry
│   │       │   └── students/  # Students, StudentDetail, PromoteStudents
│   │       └── StaffLogin.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
└── database/
    └── schema.sql        # Reference SQL (Django migrations are authoritative)
```

---

## Setup — Backend

```bash
# 1. Create a MySQL database
mysql -u root -p
CREATE DATABASE mtc_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'mtc_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON mtc_db.* TO 'mtc_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 2. Create a Python virtual environment
cd backend
python -m venv venv
venv\Scripts\activate      # Windows
# source venv/bin/activate # macOS/Linux

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment
copy .env.example .env
# Edit .env with your DB credentials and settings

# 5. Run migrations
python manage.py migrate

# 6. Create a superuser
python manage.py createsuperuser

# 7. Start the dev server
python manage.py runserver
# API available at http://localhost:8000/api/
# Swagger docs at  http://localhost:8000/api/docs/
```

---

## Setup — Frontend

```bash
cd frontend
npm install
npm run dev
# App available at http://localhost:3000
```

---

## Key URLs

| URL | Purpose |
|-----|---------|
| `/` | Public homepage |
| `/about` | School information |
| `/programmes` | TVET programmes list |
| `/news` | School news |
| `/contact` | Contact page |
| `/MTCstaff-login` | Staff login |
| `/staff` | Staff dashboard (authenticated) |
| `/staff/academic-years` | Academic year management |
| `/staff/classes` | Class management |
| `/staff/students` | Student records |
| `/staff/students/promote` | Student promotion workflow |
| `/staff/assessments` | Assessments list |
| `/api/docs/` | Swagger API documentation |

---

## Academic Year Workflow

1. Admin creates a new Academic Year and chooses to **copy classes from previous year** or start from scratch.
2. All programmes, levels and streams are copied automatically (teacher assignments and students are NOT copied).
3. Admin assigns teachers to classes for the new year.
4. Admin enrols or **promotes students** using the Promote Students screen.
5. At year end, admin **closes the academic year** (requires typing the year label to confirm).
6. Closed years are permanently read-only and accessible as an archive.

## Student Promotion Workflow

1. Go to **Students → Promote Students**.
2. Select source year, destination year, programme, source level and destination level.
3. System lists all eligible students with their last result.
4. Check/uncheck students. Assign each to a destination stream (e.g. SOD L5 A or B).
5. Add optional notes. Click **Confirm Promotion**.
6. System creates new enrolment records and logs the full batch in the audit trail.
