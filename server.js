const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');
const multer = require('multer');

const authController = require('./controllers/authController');
const studentController = require('./controllers/studentController');
const placementController = require('./controllers/placementController');
const { verifyToken, isAdmin, isStudent } = require('./middleware/authMiddleware');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Default Route Redirect
app.get('/', (req, res) => {
    res.redirect('/login.html');
});

// File Upload Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// --- API Routes ---

// Authentication
app.post('/api/auth/login', authController.login);
app.put('/api/auth/update-password', verifyToken, authController.updatePassword);
app.post('/api/auth/forgot-password', authController.forgotPassword);

// Admin Analytics
app.get('/api/analytics', verifyToken, isAdmin, placementController.getAnalytics);

// Students
app.get('/api/students', verifyToken, isAdmin, studentController.getAllStudents);
app.post('/api/students', verifyToken, isAdmin, studentController.createStudent);
app.get('/api/students/:id', verifyToken, studentController.getStudentById);
app.put('/api/students/:id', verifyToken, isAdmin, studentController.updateStudent);
app.delete('/api/students/:id', verifyToken, isAdmin, studentController.deleteStudent);

// Student Profile & Resumes (Student Role)
app.get('/api/my-profile', verifyToken, isStudent, studentController.getMyProfile);
app.put('/api/my-profile', verifyToken, isStudent, upload.single('resume'), studentController.updateMyProfile);

// Companies
app.get('/api/companies', verifyToken, placementController.getAllCompanies);
app.post('/api/companies', verifyToken, isAdmin, placementController.createCompany);
app.put('/api/companies/:id', verifyToken, isAdmin, placementController.updateCompany);
app.delete('/api/companies/:id', verifyToken, isAdmin, placementController.deleteCompany);

// Jobs / Drives
app.get('/api/jobs', verifyToken, placementController.getAllJobs);
app.post('/api/jobs', verifyToken, isAdmin, placementController.createJob);
app.put('/api/jobs/:id', verifyToken, isAdmin, placementController.updateJob);
app.delete('/api/jobs/:id', verifyToken, isAdmin, placementController.deleteJob);

// Applications
app.get('/api/applications', verifyToken, placementController.getAllApplications);
app.post('/api/applications', verifyToken, isStudent, placementController.applyForJob);
app.put('/api/applications/:id', verifyToken, isAdmin, placementController.updateApplication);
app.delete('/api/applications/:id', verifyToken, isAdmin, placementController.deleteApplication);

// Trainings
app.get('/api/trainings', verifyToken, placementController.getAllTrainings);
app.post('/api/trainings', verifyToken, isAdmin, placementController.createTraining);
app.put('/api/trainings/:id', verifyToken, isAdmin, placementController.updateTraining);
app.delete('/api/trainings/:id', verifyToken, isAdmin, placementController.deleteTraining);

// Start Server (Ignored by Vercel, used for local development)
if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
}

// Export for Vercel serverless function
module.exports = app;
