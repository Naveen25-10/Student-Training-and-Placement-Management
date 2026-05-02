const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key';

exports.login = async (req, res) => {
    try {
        const { email, password, role } = req.body;
        
        if (!email || !password || !role) {
            return res.status(400).json({ error: 'Please provide email, password, and role' });
        }

        let user;
        if (role === 'admin') {
            const result = await db.query('SELECT * FROM admins WHERE email = $1', [email]);
            user = result.rows[0];
        } else if (role === 'student') {
            const result = await db.query('SELECT * FROM students WHERE email = $1', [email]);
            user = result.rows[0];
        } else {
            return res.status(400).json({ error: 'Invalid role' });
        }

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, role: role },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name || 'Admin',
                role: role
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};

exports.updatePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const { id, role } = req.user;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Please provide current and new password' });
        }

        let table = role === 'admin' ? 'admins' : 'students';
        const result = await db.query(`SELECT password_hash FROM ${table} WHERE id = $1`, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const validPassword = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Incorrect current password' });
        }

        const salt = await bcrypt.genSalt(10);
        const newHash = await bcrypt.hash(newPassword, salt);

        await db.query(`UPDATE ${table} SET password_hash = $1 WHERE id = $2`, [newHash, id]);
        
        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        const { email, role, newPassword } = req.body;

        if (!email || !role || !newPassword) {
            return res.status(400).json({ error: 'Please provide email, role, and new password' });
        }

        let table = role === 'admin' ? 'admins' : 'students';
        const result = await db.query(`SELECT id FROM ${table} WHERE email = $1`, [email]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Account not found with this email and role' });
        }

        const salt = await bcrypt.genSalt(10);
        const newHash = await bcrypt.hash(newPassword, salt);

        await db.query(`UPDATE ${table} SET password_hash = $1 WHERE email = $2`, [newHash, email]);

        res.json({ message: 'Password reset successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server Error' });
    }
};
