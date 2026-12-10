const express = require('express');
const { pool } = require('../db');
const authenticateToken = require('../middleware/auth');
const { withDistance, viewerLocation } = require('../lib/distance');
const bcrypt = require('bcrypt');

const router = express.Router();

// Get current user profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const rows = await pool.query('SELECT id, username, nickname, email, bio, location_lat, location_lon, instruments, genres, interests, age, social_links, profile_picture FROM users WHERE id = ?', [req.user.id]);
    const user = rows[0];
    
    if (!user) return res.status(404).json({ error: "That account doesn't exist." });
    
    // Helper to ensure parsed JSON
    const parseIfNeeded = (val) => {
        if (typeof val === 'string') {
            try { return JSON.parse(val); } catch(e) { return []; }
        }
        return val || [];
    };

    user.instruments = parseIfNeeded(user.instruments);
    user.genres = parseIfNeeded(user.genres);
    user.interests = parseIfNeeded(user.interests);
    user.social_links = parseIfNeeded(user.social_links);
    
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

// Configure Multer (Same as before)
const multer = require('multer');
const path = require('path');
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Update profile
// Bandmate is for adults only.
const AGE_MIN = 18;
const AGE_MAX = 99;

router.put('/me', authenticateToken, upload.single('profile_picture'), async (req, res) => {
  console.log('Received profile update request');
  
  const { username, nickname, bio, location_lat, location_lon, instruments, genres, interests, age, social_links } = req.body;
  const userId = req.user.id;
  const file = req.file;

  try {
    // Parse JSON fields if they are strings (Multipart form data sends everything as strings)
    const parsedInstruments = typeof instruments === 'string' ? JSON.parse(instruments) : instruments;
    const parsedGenres = typeof genres === 'string' ? JSON.parse(genres) : genres;
    const parsedInterests = typeof interests === 'string' ? JSON.parse(interests) : interests;
    const parsedSocialLinks = typeof social_links === 'string' ? JSON.parse(social_links) : social_links;

    // Validation (basic)
    if (parsedInstruments && parsedInstruments.length > 5) return res.status(400).json({ error: 'Pick up to 5 instruments.' });
    if (parsedGenres && parsedGenres.length > 5) return res.status(400).json({ error: 'Pick up to 5 genres.' });

    // Age is optional on an update (COALESCE keeps the stored value), but when
    // it is sent it must be a whole number in the allowed range. The client
    // applies the same limits (client/src/lib/taxonomy.js).
    if (age !== undefined && age !== null && age !== '') {
      const ageNumber = Number(age);
      if (!Number.isInteger(ageNumber) || ageNumber < AGE_MIN || ageNumber > AGE_MAX) {
        return res.status(400).json({ error: `Age must be a whole number from ${AGE_MIN} to ${AGE_MAX}.` });
      }
    }

    let profilePictureUrl = req.body.profile_picture; // If sending URL directly (legacy)
    if (file) {
      profilePictureUrl = `/uploads/${file.filename}`;
    }

    await pool.query(`
      UPDATE users
      SET username = COALESCE(?, username),
          nickname = COALESCE(?, nickname),
          bio = COALESCE(?, bio),
          location_lat = COALESCE(?, location_lat),
          location_lon = COALESCE(?, location_lon),
          instruments = COALESCE(?, instruments),
          genres = COALESCE(?, genres),
          interests = COALESCE(?, interests),
          age = COALESCE(?, age),
          social_links = COALESCE(?, social_links),
          profile_picture = COALESCE(?, profile_picture)
      WHERE id = ?
    `, [
      username,
      nickname,
      bio,
      location_lat,
      location_lon,
      JSON.stringify(parsedInstruments),
      JSON.stringify(parsedGenres),
      JSON.stringify(parsedInterests),
      age,
      JSON.stringify(parsedSocialLinks),
      profilePictureUrl,
      userId
    ]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating profile:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'That username is taken. Try another.', field: 'username' });
    }
    res.status(500).json({ error: "Your profile wasn't saved. Try again in a moment." });
  }
});

// Update account settings (email, password)
router.put('/account', authenticateToken, async (req, res) => {
  const { email, currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!email && !newPassword) {
    return res.status(400).json({ error: 'Change your email or password first.' });
  }

  // Allowed Domains Check for email update
  if (email) {
      const allowedDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'aol.com'];
      const domain = email.split('@')[1];
      if (!domain || !allowedDomains.includes(domain)) {
          return res.status(400).json({ error: 'Use a Gmail, Yahoo, Outlook, Hotmail, iCloud, Proton or AOL address.', field: 'email' });
      }
  }

  try {
    // Verify current password if changing sensitive info
    if (newPassword || email) {
       if (!currentPassword) {
         return res.status(400).json({ error: 'Enter your current password to save changes.', field: 'currentPassword' });
       }
       
       const userRows = await pool.query('SELECT password_hash FROM users WHERE id = ?', [userId]);
       const user = userRows[0];
       
       const match = await bcrypt.compare(currentPassword, user.password_hash);
       if (!match) {
         return res.status(400).json({ error: "That isn't your current password.", field: 'currentPassword' });
       }
    }

    let updateQuery = 'UPDATE users SET ';
    const params = [];

    if (email) {
      updateQuery += 'email = ?, ';
      params.push(email);
    }

    if (newPassword) {
        // Password Strength Validation
        if (newPassword.length < 7) {
            return res.status(400).json({ error: 'Your new password needs at least 7 characters.', field: 'newPassword' });
        }
        if (!/[0-9]/.test(newPassword)) {
            return res.status(400).json({ error: 'Your new password needs a number.', field: 'newPassword' });
        }
        if (!/[A-Z]/.test(newPassword)) {
            return res.status(400).json({ error: 'Your new password needs an uppercase letter.', field: 'newPassword' });
        }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      updateQuery += 'password_hash = ?, ';
      params.push(hashedPassword);
    }

    // Remove trailing comma and space
    updateQuery = updateQuery.slice(0, -2);
    updateQuery += ' WHERE id = ?';
    params.push(userId);

    await pool.query(updateQuery, params);
    res.json({ success: true });

  } catch (error) {
    console.error('Error updating account:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Another account already uses that email.', field: 'email' });
    }
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

// Discovery: Get potential matches
router.get('/discover', authenticateToken, async (req, res) => {
  try {
    // Users other than me, not swiped on yet, and with an age of at least
    // AGE_MIN on their profile: no age, or under the minimum, stays hidden.
    const users = await pool.query(`
      SELECT id, username, nickname, bio, location_lat, location_lon, instruments, genres, interests, age, social_links, profile_picture 
      FROM users 
      WHERE id != ? 
      AND id NOT IN (SELECT likee_id FROM swipes WHERE liker_id = ?)
      AND age IS NOT NULL AND age >= ?
      LIMIT 100
    `, [req.user.id, req.user.id, AGE_MIN]);
    
    // Helper to ensure parsed JSON
    const parseIfNeeded = (val) => {
        if (typeof val === 'string') {
            try { return JSON.parse(val); } catch(e) { return []; }
        }
        return val || [];
    };

    // Parse JSON fields
    users.forEach(user => {
      user.instruments = parseIfNeeded(user.instruments);
      user.genres = parseIfNeeded(user.genres);
      user.interests = parseIfNeeded(user.interests);
      user.social_links = parseIfNeeded(user.social_links);
    });
    
    // Exact coordinates stay on the server; send a rough distance instead.
    res.json(withDistance(await viewerLocation(pool, req.user.id), users));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

module.exports = router;
