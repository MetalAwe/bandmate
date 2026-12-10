const express = require('express');
const { pool } = require('../db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Get notifications
router.get('/', authenticateToken, async (req, res) => {
  try {
    const notifications = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

// Mark every unread notification of one kind about one person as read,
// e.g. all "message" notifications from the chat that was just opened.
router.put('/read', authenticateToken, async (req, res) => {
  const { type, related_id } = req.body || {};
  if (!['match', 'message'].includes(type) || !Number.isInteger(Number(related_id))) {
    return res.status(400).json({ error: 'Say which notifications to mark as read.' });
  }
  try {
    await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND type = ? AND related_id = ? AND is_read = 0',
      [req.user.id, type, Number(related_id)]
    );
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

// Mark notification as read
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again in a moment.' });
  }
});

module.exports = router;
