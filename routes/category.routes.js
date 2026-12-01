const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
router.use(authenticate);

// GET /api/categories  (any logged-in user)
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories ORDER BY id');
  res.json({ success: true, count: rows.length, data: rows });
}));

// GET /api/categories/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });
  res.json({ success: true, data: rows[0] });
}));

// POST /api/categories  (admin only)
router.post('/', authorize('admin'), asyncHandler(async (req, res) => {
  const { name, description = null } = req.body;
  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }
  if (name.length > 100) {
    return res.status(400).json({ success: false, message: 'Category name must be at most 100 characters' });
  }
  const [result] = await pool.query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description]);
  res.status(201).json({ success: true, message: 'Category created', data: { id: result.insertId, name, description } });
}));

// PUT /api/categories/:id  (admin only)
router.put('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });

  const name = req.body.name ?? rows[0].name;
  const description = req.body.description ?? rows[0].description;
  if (typeof name !== 'string' || !name.trim() || name.length > 100) {
    return res.status(400).json({ success: false, message: 'Invalid category name' });
  }
  await pool.query('UPDATE categories SET name = ?, description = ? WHERE id = ?', [name, description, req.params.id]);
  res.json({ success: true, message: 'Category updated', data: { id: rows[0].id, name, description } });
}));

// DELETE /api/categories/:id  (admin only; blocked if products exist)
router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id FROM categories WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });

  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM products WHERE category_id = ?', [req.params.id]);
  if (total > 0) {
    return res.status(409).json({ success: false, message: `Cannot delete: category still has ${total} product(s)` });
  }
  await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Category deleted' });
}));

module.exports = router;
