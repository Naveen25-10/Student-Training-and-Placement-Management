-- Create tables for the Student Training and Placement Management System

-- Drop existing tables if they exist to avoid errors on rerun
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS trainings_students;
DROP TABLE IF EXISTS trainings;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS students;

-- 1. Admins Table
CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Students Table
CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    branch VARCHAR(50) NOT NULL,
    cgpa DECIMAL(4,2) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    skills TEXT,
    resume_path VARCHAR(255)
);

-- 3. Companies Table
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    industry VARCHAR(100),
    location VARCHAR(100),
    contact_email VARCHAR(100)
);

-- 4. Jobs (Placement Drives) Table
CREATE TABLE jobs (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    job_role VARCHAR(100) NOT NULL,
    package_lpa DECIMAL(5,2),
    eligibility_cgpa DECIMAL(4,2),
    drive_date DATE
);

-- 5. Applications Table
CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    job_id INT REFERENCES jobs(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'Applied', -- Applied, Shortlisted, Offered, Rejected
    application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, job_id) -- A student can only apply once for a job
);

-- 6. Trainings Table
CREATE TABLE trainings (
    id SERIAL PRIMARY KEY,
    topic VARCHAR(200) NOT NULL,
    trainer_name VARCHAR(100),
    training_date DATE,
    duration_hours INT
);

-- Insert Dummy Data

-- Admins (password: password123)
INSERT INTO admins (email, password_hash) VALUES
('admin@example.com', '$2b$10$R5PIalYGuauenQecTBQrkOrOT2Gd1gqsgS6kbwFBDHsRp3JzF2Xde');

-- Students (password: password123)
INSERT INTO students (name, roll_number, branch, cgpa, email, password_hash, phone, skills) VALUES
('John Doe', 'CS001', 'Computer Science', 8.5, 'john@example.com', '$2b$10$R5PIalYGuauenQecTBQrkOrOT2Gd1gqsgS6kbwFBDHsRp3JzF2Xde', '1234567890', 'Java, React, SQL'),
('Jane Smith', 'IT002', 'Information Technology', 9.0, 'jane@example.com', '$2b$10$R5PIalYGuauenQecTBQrkOrOT2Gd1gqsgS6kbwFBDHsRp3JzF2Xde', '0987654321', 'Python, Machine Learning'),
('Bob Johnson', 'ME003', 'Mechanical', 7.8, 'bob@example.com', '$2b$10$R5PIalYGuauenQecTBQrkOrOT2Gd1gqsgS6kbwFBDHsRp3JzF2Xde', '1112223333', 'AutoCAD, SolidWorks');

-- Companies
INSERT INTO companies (name, industry, location, contact_email) VALUES
('TechNova', 'IT/Software', 'Bangalore', 'hr@technova.com'),
('MechAuto', 'Automobile', 'Chennai', 'careers@mechauto.com'),
('DataCore', 'Data Analytics', 'Hyderabad', 'jobs@datacore.com');

-- Jobs
INSERT INTO jobs (company_id, job_role, package_lpa, eligibility_cgpa, drive_date) VALUES
(1, 'Software Engineer', 10.5, 8.0, '2024-06-15'),
(2, 'Design Engineer', 6.0, 7.0, '2024-07-20'),
(3, 'Data Analyst', 8.5, 7.5, '2024-06-25');

-- Applications
INSERT INTO applications (student_id, job_id, status) VALUES
(1, 1, 'Applied'),
(2, 3, 'Shortlisted'),
(3, 2, 'Offered');

-- Trainings
INSERT INTO trainings (topic, trainer_name, training_date, duration_hours) VALUES
('Aptitude & Logical Reasoning', 'Mr. Alex', '2024-05-10', 20),
('Interview Prep & Soft Skills', 'Ms. Sarah', '2024-05-15', 15);
