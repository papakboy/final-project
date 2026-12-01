const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS = 'id, name, email, role, created_at'; // never return the password

router.use(authenticate);

// GET /api/users/profile  (must be declared BEFORE "/:id")
router.get('/profile', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.user.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: rows[0] });
}));

// GET /api/users  (admin only)
router.get('/', authorize('admin'), asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT ${FIELDS} FROM users ORDER BY id`);
  res.json({ success: true, count: rows.length, data: rows });
}));

// GET /api/users/:id  (admin or the user themself)
router.get('/:id', asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && String(req.user.id) !== req.params.id) {
    return res.status(403).json({ success: false, message: 'You can only view your own account' });
  }
  const [rows] = await pool.query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: rows[0] });
}));

// PUT /api/users/:id  (admin or the user themself; only admin can change role)
router.put('/:id', asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && String(req.user.id) !== req.params.id) {
    return res.status(403).json({ success: false, message: 'You can only update your own account' });
  }
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
  const current = rows[0];

  const name = req.body.name ?? current.name;
  const email = req.body.email ?? current.email;
  let role = current.role;
  if (req.body.role !== undefined) {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admin can change roles' });
    }
    if (!['admin', 'user'].includes(req.body.role)) {
      return res.status(400).json({ success: false, message: 'role must be "admin" or "user"' });
    }
    role = req.body.role;
  }
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !EMAIL_RE.test(email)) {
    return res.status(400).json({ success: false, message: 'Invalid name or email' });
  }
  let password = current.password;
  if (req.body.password !== undefined) {
    if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    password = await bcrypt.hash(req.body.password, 10);
  }

  await pool.query(
    'UPDATE users SET name = ?, email = ?, password = ?, role = ? WHERE id = ?',
    [name, email, password, role, req.params.id]
  );
  res.json({ success: true, message: 'User updated successfully', data: { id: current.id, name, email, role } });
}));

// DELETE /api/users/:id  (admin only)
router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const [result] = await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, message: 'User deleted successfully' });
}));

module.exports = router;
