import api from './client'

// ── Academic Years ──────────────────────────────────────────────
export const getYears            = ()             => api.get('/academic/years/')
export const createYear          = (data)         => api.post('/academic/years/', data)
export const closeYear           = (id, data)     => api.post(`/academic/years/${id}/close/`, data)
export const copyClasses         = (id, data)     => api.post(`/academic/years/${id}/copy-classes/`, data)
export const getEligibleStudents = (yearId, programmeId, levelId) =>
  api.get(`/academic/years/${yearId}/eligible-students/`, {
    params: { programme_id: programmeId, level_id: levelId },
  })

// ── Programmes & Levels ─────────────────────────────────────────
export const getProgrammes       = ()        => api.get('/academic/programmes/')
export const createProgramme     = (data)    => api.post('/academic/programmes/', data)
export const updateProgramme     = (id, d)   => api.patch(`/academic/programmes/${id}/`, d)
export const deleteProgramme     = (id)      => api.delete(`/academic/programmes/${id}/`)
export const getLevels           = ()        => api.get('/academic/levels/')
export const getProgrammeLevels  = (progId)  => api.get('/academic/programme-levels/', { params: { programme: progId } })
export const addProgrammeLevel   = (data)    => api.post('/academic/programme-levels/', data)
export const removeProgrammeLevel= (id)      => api.delete(`/academic/programme-levels/${id}/`)

// ── Classes ─────────────────────────────────────────────────────
export const getClasses  = (yearId) => api.get('/academic/classes/', { params: yearId ? { year_id: yearId } : {} })
export const createClass = (data)   => api.post('/academic/classes/', data)
export const updateClass = (id, d)  => api.patch(`/academic/classes/${id}/`, d)
export const deleteClass = (id)     => api.delete(`/academic/classes/${id}/`)

// ── Teachers ────────────────────────────────────────────────────
export const getTeachers           = ()      => api.get('/academic/teachers/')
export const getNextEmployeeNumber = ()      => api.get('/academic/teachers/next-employee-number/')
export const createTeacher         = (data)  => api.post('/academic/teachers/', data)
export const updateTeacher         = (id, d) => api.patch(`/academic/teachers/${id}/`, d)
export const assignTeacher         = (data)  => api.post('/academic/teacher-classes/', data)
export const removeAssignment      = (id)    => api.delete(`/academic/teacher-classes/${id}/`)
export const getTeacherClasses     = (params)=> api.get('/academic/teacher-classes/', { params })

// ── Students ────────────────────────────────────────────────────
export const getStudents          = (params) => api.get('/academic/students/', { params })
export const getStudent           = (id)     => api.get(`/academic/students/${id}/`)
export const getNextStudentNumber = ()       => api.get('/academic/students/next-number/')
export const registerStudent      = (data)   => api.post('/academic/students/register/', data)
export const createStudent        = (data)   => api.post('/academic/students/', data)
export const updateStudent        = (id, d)  => api.patch(`/academic/students/${id}/`, d)

// ── Guardians ───────────────────────────────────────────────────
export const getGuardians   = ()     => api.get('/academic/guardians/')
export const createGuardian = (data) => api.post('/academic/guardians/', data)

// ── Enrolments ──────────────────────────────────────────────────
export const getEnrolments  = (params) => api.get('/academic/enrolments/', { params })
export const enrolStudent   = (data)   => api.post('/academic/enrolments/', data)

// ── Promotions ──────────────────────────────────────────────────
export const getPromotions = ()     => api.get('/academic/promotions/')
export const runPromotion  = (data) => api.post('/academic/promotions/run/', data)

// ── Assessments & Marks ─────────────────────────────────────────
export const getAssessments       = (classId)      => api.get('/academic/assessments/', { params: classId ? { class_id: classId } : {} })
export const createAssessment     = (data)          => api.post('/academic/assessments/', data)
export const getMarks             = (assessmentId)  => api.get('/academic/marks/', { params: { assessment_id: assessmentId } })
export const saveMark             = (data)          => api.post('/academic/marks/', data)
export const updateMark           = (id, data)      => api.patch(`/academic/marks/${id}/`, data)
export const recalculatePositions = (assessmentId)  => api.post('/academic/marks/recalculate-positions/', { assessment_id: assessmentId })
