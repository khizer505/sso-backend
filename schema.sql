-- ============================================================
-- DAY 2: Core Tables
-- ============================================================

-- 1. PROGRAMS (BSSE, BSCS, BBA...)
CREATE TABLE programs (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(20)  NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 2. SUBJECTS (the courses)
CREATE TABLE subjects (
    id           SERIAL PRIMARY KEY,
    code         VARCHAR(20)  NOT NULL UNIQUE,
    name         VARCHAR(120) NOT NULL,
    credit_hours NUMERIC(3,1) NOT NULL CHECK (credit_hours > 0),
    is_lab       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 3. PROGRAM_SUBJECTS (the "slots" to be filled)
CREATE TABLE program_subjects (
    id           SERIAL PRIMARY KEY,
    program_id   INT  NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    subject_id   INT  NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    semester     INT  NOT NULL CHECK (semester BETWEEN 1 AND 8),
    sections     INT  NOT NULL DEFAULT 1 CHECK (sections >= 1),
    UNIQUE (program_id, subject_id, semester)
);

-- 4. TEACHERS
CREATE TABLE teachers (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    department    VARCHAR(120),
    qualification VARCHAR(200),
    max_workload  NUMERIC(5,1) NOT NULL DEFAULT 12 CHECK (max_workload >= 0),
    is_available  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 5. TEACHER_SUBJECTS (qualified subjects)
CREATE TABLE teacher_subjects (
    teacher_id INT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    PRIMARY KEY (teacher_id, subject_id)
);

-- 6. TEACHER_EXPERIENCE (teaching history)
CREATE TABLE teacher_experience (
    id          SERIAL PRIMARY KEY,
    teacher_id  INT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    subject_id  INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    program_id  INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    semester    INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    times_taught INT NOT NULL DEFAULT 1 CHECK (times_taught >= 1)
);

-- 7. ALLOCATIONS (the output — filled by the engine later)
CREATE TABLE allocations (
    id                 SERIAL PRIMARY KEY,
    program_subject_id INT NOT NULL REFERENCES program_subjects(id) ON DELETE CASCADE,
    teacher_id         INT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    score              NUMERIC(6,3),
    status             VARCHAR(20) NOT NULL DEFAULT 'proposed'
                       CHECK (status IN ('proposed','approved','rejected','manual')),
    reason             TEXT,
    created_at         TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (program_subject_id)
);