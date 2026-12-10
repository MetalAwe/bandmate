const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { pool } = require('../db');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Fill in your username, email and password.' });
  }

  // Allowed Domains Check
  const allowedDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'aol.com'];
  const domain = email.split('@')[1];
  if (!domain || !allowedDomains.includes(domain)) {
      return res.status(400).json({ error: 'Use a Gmail, Yahoo, Outlook, Hotmail, iCloud, Proton or AOL address.', field: 'email' });
  }

  // Password Strength Validation
  if (password.length < 7) {
    return res.status(400).json({ error: 'Your password needs at least 7 characters.', field: 'password' });
  }
  if (!/[0-9]/.test(password)) {
    return res.status(400).json({ error: 'Your password needs a number.', field: 'password' });
  }
  if (!/[A-Z]/.test(password)) {
    return res.status(400).json({ error: 'Your password needs an uppercase letter.', field: 'password' });
  }

  try {
    // Say which one is taken, so the form can point at the right field.
    const taken = await pool.query('SELECT username, email FROM users WHERE username = ? OR email = ?', [username, email]);
    if (taken.some((row) => row.email === email)) {
      return res.status(409).json({ error: 'An account already uses that email. Log in instead?', field: 'email' });
    }
    if (taken.length) {
      return res.status(409).json({ error: 'That username is taken. Try another.', field: 'username' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, hashedPassword]
    );

    // MariaDB returns insertId as BigInt, convert to string or number
    const userId = Number(result.insertId);

    const token = jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '24h' });
    

    // Log Analytics: Registration
    try {
      await pool.query(
        "INSERT INTO analytics_events (user_id, event_type, event_data) VALUES (?, ?, ?)",
        [userId, 'user_register', JSON.stringify({ email_domain: domain })]
      );
    } catch (err) {
      console.error('Analytics Log Error (Register):', err);
    }

    res.status(201).json({ token, user: { id: userId, username, email } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'That username or email is already in use.' });
    }
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  console.log(`[LOGIN_DEBUG] Attempt for email: ${email}`);

  try {
    const rows = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];

    if (!user) {
      console.log(`[LOGIN_DEBUG] User not found for email: ${email}`);
      return res.status(400).json({ error: "That email and password don't match an account." });
    }
    console.log(`[LOGIN_DEBUG] User found: ${user.username} (ID: ${user.id})`);

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      console.log(`[LOGIN_DEBUG] Password mismatch for user: ${user.username}`);
      return res.status(400).json({ error: "That email and password don't match an account." });
    }
    console.log(`[LOGIN_DEBUG] Password verified for user: ${user.username}`);

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    
    // Log Analytics: Login
    try {
      await pool.query(
        "INSERT INTO analytics_events (user_id, event_type, event_data) VALUES (?, ?, ?)",
        [user.id, 'user_login', JSON.stringify({
          client_ip: req.ip || req.connection.remoteAddress,
          user_agent: req.headers['user-agent'] || 'unknown',
          method: 'email'
        })]
      );
    } catch (err) {
      console.error('Analytics Log Error (Login):', err);
    }

    // Don't send password hash back
    const { password_hash, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  } catch (error) {
    console.error('[LOGIN_DEBUG] Server error during login:', error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

module.exports = router;
