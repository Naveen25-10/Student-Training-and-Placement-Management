const db = require('../config/db');

exports.getAllCompanies = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM companies ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server Error' });
  }
};

exports.getAllJobs = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT jobs.id, jobs.job_role, jobs.package_lpa, jobs.eligibility_cgpa, jobs.drive_date, companies.name AS company_name
      FROM jobs
      JOIN companies ON jobs.company_id = companies.id
      ORDER BY jobs.drive_date ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server Error' });
  }
};

exports.createCompany = async (req, res) => {
    try {
        const { name, industry, location, contact_email } = req.body;
        const result = await db.query(
            'INSERT INTO companies (name, industry, location, contact_email) VALUES ($1, $2, $3, $4) RETURNING *',
            [name, industry, location, contact_email]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};

exports.createJob = async (req, res) => {
    try {
        const { company_id, job_role, package_lpa, eligibility_cgpa, drive_date } = req.body;
        const result = await db.query(
            'INSERT INTO jobs (company_id, job_role, package_lpa, eligibility_cgpa, drive_date) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [company_id, job_role, package_lpa, eligibility_cgpa, drive_date]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};

exports.getAllApplications = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT a.id, s.name AS student_name, s.roll_number, s.branch, j.job_role, c.name AS company_name, a.status, a.application_date
            FROM applications a
            JOIN students s ON a.student_id = s.id
            JOIN jobs j ON a.job_id = j.id
            JOIN companies c ON j.company_id = c.id
            ORDER BY a.application_date DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};

exports.applyForJob = async (req, res) => {
  try {
    const { job_id } = req.body;
    const student_id = req.user ? req.user.id : req.body.student_id;
    
    // Check if student exists
    const student = await db.query('SELECT * FROM students WHERE id = $1', [student_id]);
    if (student.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Check if job exists
    const job = await db.query('SELECT * FROM jobs WHERE id = $1', [job_id]);
    if (job.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Check eligibility
    if (student.rows[0].cgpa < job.rows[0].eligibility_cgpa) {
         return res.status(400).json({ error: 'Student does not meet the eligibility criteria for this job.' });
    }

    const result = await db.query(
      'INSERT INTO applications (student_id, job_id, status) VALUES ($1, $2, $3) RETURNING *',
      [student_id, job_id, 'Applied']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') { // unique violation
      return res.status(400).json({ error: 'Student has already applied for this job' });
    }
    res.status(500).json({ error: 'Server Error' });
  }
};

exports.getAllTrainings = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM trainings ORDER BY training_date ASC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};

// --- Updates and Deletes ---

exports.updateCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, industry, location, contact_email } = req.body;
        const result = await db.query(
            'UPDATE companies SET name=$1, industry=$2, location=$3, contact_email=$4 WHERE id=$5 RETURNING *',
            [name, industry, location, contact_email, id]
        );
        if(result.rows.length === 0) return res.status(404).json({ error: 'Company not found' });
        res.json(result.rows[0]);
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.deleteCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM companies WHERE id=$1 RETURNING *', [id]);
        if(result.rows.length === 0) return res.status(404).json({ error: 'Company not found' });
        res.json({ message: 'Deleted successfully' });
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.updateJob = async (req, res) => {
    try {
        const { id } = req.params;
        const { company_id, job_role, package_lpa, eligibility_cgpa, drive_date } = req.body;
        const result = await db.query(
            'UPDATE jobs SET company_id=$1, job_role=$2, package_lpa=$3, eligibility_cgpa=$4, drive_date=$5 WHERE id=$6 RETURNING *',
            [company_id, job_role, package_lpa, eligibility_cgpa, drive_date, id]
        );
        if(result.rows.length === 0) return res.status(404).json({ error: 'Job not found' });
        res.json(result.rows[0]);
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.deleteJob = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM jobs WHERE id=$1 RETURNING *', [id]);
        if(result.rows.length === 0) return res.status(404).json({ error: 'Job not found' });
        res.json({ message: 'Deleted successfully' });
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.updateApplication = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const result = await db.query('UPDATE applications SET status=$1 WHERE id=$2 RETURNING *', [status, id]);
        if(result.rows.length === 0) return res.status(404).json({ error: 'Application not found' });
        res.json(result.rows[0]);
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.deleteApplication = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM applications WHERE id=$1 RETURNING *', [id]);
        if(result.rows.length === 0) return res.status(404).json({ error: 'Application not found' });
        res.json({ message: 'Deleted successfully' });
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.createTraining = async (req, res) => {
    try {
        const { topic, trainer_name, training_date, duration_hours } = req.body;
        const result = await db.query(
            'INSERT INTO trainings (topic, trainer_name, training_date, duration_hours) VALUES ($1, $2, $3, $4) RETURNING *',
            [topic, trainer_name, training_date, duration_hours]
        );
        res.status(201).json(result.rows[0]);
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.updateTraining = async (req, res) => {
    try {
        const { id } = req.params;
        const { topic, trainer_name, training_date, duration_hours } = req.body;
        const result = await db.query(
            'UPDATE trainings SET topic=$1, trainer_name=$2, training_date=$3, duration_hours=$4 WHERE id=$5 RETURNING *',
            [topic, trainer_name, training_date, duration_hours, id]
        );
        if(result.rows.length === 0) return res.status(404).json({ error: 'Training not found' });
        res.json(result.rows[0]);
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.deleteTraining = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM trainings WHERE id=$1 RETURNING *', [id]);
        if(result.rows.length === 0) return res.status(404).json({ error: 'Training not found' });
        res.json({ message: 'Deleted successfully' });
    } catch(err) { console.error(err); res.status(500).json({error: 'Server Error'}); }
};

exports.getAnalytics = async (req, res) => {
    try {
        const totalStudentsResult = await db.query('SELECT COUNT(*) FROM students');
        const totalCompaniesResult = await db.query('SELECT COUNT(*) FROM companies');
        const totalDrivesResult = await db.query('SELECT COUNT(*) FROM jobs');
        const placedStudentsResult = await db.query("SELECT COUNT(DISTINCT student_id) FROM applications WHERE status = 'Offered'");
        
        // Placements over months for chart
        const placementsByMonth = await db.query(`
            SELECT TO_CHAR(application_date, 'Mon') as month, COUNT(*) as count 
            FROM applications 
            WHERE status = 'Offered' 
            GROUP BY month
        `);
        
        // Department wise distribution
        const deptDistribution = await db.query(`
            SELECT branch, COUNT(*) as count FROM students GROUP BY branch
        `);

        res.json({
            totalStudents: parseInt(totalStudentsResult.rows[0].count),
            totalCompanies: parseInt(totalCompaniesResult.rows[0].count),
            totalDrives: parseInt(totalDrivesResult.rows[0].count),
            placedStudents: parseInt(placedStudentsResult.rows[0].count),
            placementsByMonth: placementsByMonth.rows,
            deptDistribution: deptDistribution.rows
        });
    } catch(err) {
        console.error(err);
        res.status(500).json({error: 'Server Error'});
    }
};
