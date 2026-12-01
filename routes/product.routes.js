const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
router.use(authenticate);

const SELECT_WITH_CATEGORY = `
  SELECT p.id, p.name, p.description, p.price, p.stock, p.image, p.category_id, p.created_at,
         c.name AS category_name, c.description AS category_description
  FROM products p
  JOIN categories c ON c.id = p.category_id`;

// Returns an error message string, or null when valid
function validate({ name, price, stock, category_id, image }) {
  if (typeof name !== 'string' || !name.trim() || name.length > 150) return 'name is required (max 150 characters)';
  if (
    price === undefined ||
    price === null ||
    (typeof price === 'string' && !price.trim()) ||
    isNaN(price) ||
    Number(price) < 0
  ) return 'price must be a number >= 0';
  if (
    (typeof stock === 'string' && !stock.trim()) ||
    !Number.isInteger(Number(stock)) ||
    Number(stock) < 0
  ) return 'stock must be an integer >= 0';
  if (
    category_id === undefined ||
    category_id === null ||
    (typeof category_id === 'string' && !category_id.trim()) ||
    !Number.isInteger(Number(category_id)) ||
    Number(category_id) < 1
  ) return 'category_id is required and must be a positive integer';
  if (image != null && typeof image !== 'string') return 'image must be a string';
  if (typeof image === 'string' && image.length > 255) return 'image must be at most 255 characters';
  return null;
}

// GET /api/products?search=laptop&category_id=1
router.get('/', asyncHandler(async (req, res) => {
  const { search, category_id } = req.query;
  const where = [];
  const params = [];
  if (search) { where.push('p.name LIKE ?'); params.push(`%${search}%`); }
  if (category_id) { where.push('p.category_id = ?'); params.push(category_id); }
  const sql = `${SELECT_WITH_CATEGORY} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.id`;
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, count: rows.length, data: rows });
}));

// GET /api/products/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${SELECT_WITH_CATEGORY} WHERE p.id = ?`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: rows[0] });
}));

// POST /api/products  (admin only)
router.post('/', authorize('admin'), asyncHandler(async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error });

  const { name, description = null, price, stock, image = null, category_id } = req.body;
  const [cat] = await pool.query('SELECT id FROM categories WHERE id = ?', [category_id]);
  if (cat.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });

  const [result] = await pool.query(
    'INSERT INTO products (name, description, price, stock, image, category_id) VALUES (?, ?, ?, ?, ?, ?)',
    [name, description, price, stock, image, category_id]
  );
  const [rows] = await pool.query(`${SELECT_WITH_CATEGORY} WHERE p.id = ?`, [result.insertId]);
  res.status(201).json({ success: true, message: 'Product created', data: rows[0] });
}));

// PUT /api/products/:id  (admin only)
router.put('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const [existing] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (existing.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });

  const merged = { ...existing[0], ...req.body };
  const error = validate(merged);
  if (error) return res.status(400).json({ success: false, message: error });

  const [cat] = await pool.query('SELECT id FROM categories WHERE id = ?', [merged.category_id]);
  if (cat.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });

  await pool.query(
    'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, image = ?, category_id = ? WHERE id = ?',
    [merged.name, merged.description, merged.price, merged.stock, merged.image, merged.category_id, req.params.id]
  );
  const [rows] = await pool.query(`${SELECT_WITH_CATEGORY} WHERE p.id = ?`, [req.params.id]);
  res.json({ success: true, message: 'Product updated', data: rows[0] });
}));

// DELETE /api/products/:id  (admin only)
router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const [result] = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, message: 'Product deleted' });
}));

module.exports = router;
