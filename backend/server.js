const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('./db');

// SHA-256 hash helper (matches existing DB passwords)
const sha256 = (str) => crypto.createHash('sha256').update(str).digest('hex');

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// ─── STATIC FILE SERVING FOR UPLOADS ─────────────────────────────────────────
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
app.use('/uploads', express.static(uploadsDir));

// ─── MULTER CONFIG ────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `property-${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const ok = allowed.test(path.extname(file.originalname).toLowerCase()) &&
                allowed.test(file.mimetype);
    ok ? cb(null, true) : cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
  },
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  // hardcoded admin — never hits the DB
  if (email === 'admin@realestate.com' && password === 'admin') {
    return res.json({ success: true, user: { id: '1', name: 'Admin User', email, role: 'admin' } });
  }

  try {
    // fetch user_details + users (for role) in one join
    const [rows] = await pool.query(
      `SELECT ud.email, ud.user_name, ud.password, ud.contact_no, u.user_id, u.role_id
       FROM user_details ud
       JOIN users u ON ud.email = u.email
       WHERE ud.email = ?`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const row = rows[0];

    // support both SHA-256 hashed passwords (existing users) and bcrypt (new registrations)
    const isBcrypt = row.password.startsWith('$2');
    const match = isBcrypt
      ? await bcrypt.compare(password, row.password)
      : sha256(password) === row.password;

    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    return res.json({
      success: true,
      user: {
        id: row.user_id,
        name: row.user_name,
        email: row.email,
        role: row.role_id === '1' ? 'admin' : 'user',
        contact: row.contact_no || '',
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── REGISTER ─────────────────────────────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  const { name, email, password, contact } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  try {
    // check if email already exists
    const [existing] = await pool.query('SELECT email FROM user_details WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // generate next user_id (simple auto-increment logic)
    const [maxRow] = await pool.query('SELECT MAX(CAST(user_id AS UNSIGNED)) AS maxId FROM users');
    const nextId = String((maxRow[0].maxId || 3000) + 1);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // insert into user_details
      await conn.query(
        'INSERT INTO user_details (email, user_name, password, contact_no) VALUES (?, ?, ?, ?)',
        [email, name, hashedPassword, contact || null]
      );

      // insert into users with role_id = 2 (regular user)
      await conn.query(
        'INSERT INTO users (user_id, email, role_id) VALUES (?, ?, ?)',
        [nextId, email, '2']
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return res.json({
      success: true,
      user: { id: nextId, name, email, role: 'user', contact: contact || '' },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── VALIDATE ZIPCODE ────────────────────────────────────────────────────────
app.get('/api/validate-zipcode/:zipcode', async (req, res) => {
  const { zipcode } = req.params;
  try {
    const [rows] = await pool.query('SELECT city FROM city WHERE zipcode = ? LIMIT 1', [zipcode]);
    if (rows.length > 0) {
      return res.json({ exists: true, city: rows[0].city });
    }
    return res.json({ exists: false, city: null });
  } catch (err) {
    console.error('Validate zipcode error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── GET ALL CITIES ───────────────────────────────────────────────────────────
app.get('/api/cities', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT DISTINCT c.city FROM city c
       JOIN location l ON c.zipcode = l.zipcode
       JOIN property p ON l.location_id = p.location_id
       JOIN listing lst ON p.property_id = lst.property_id
       WHERE lst.listing_status = 'Approved' AND p.status = 'Available'
       ORDER BY c.city ASC`
    );
    return res.json({ success: true, cities: rows.map((r) => r.city) });
  } catch (err) {
    console.error('Get cities error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── USER DASHBOARD STATS ────────────────────────────────────────────────────
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    // Available + approved properties count
    const [availableRows] = await pool.query(
      `SELECT COUNT(*) as count FROM property p
       JOIN listing lst ON p.property_id = lst.property_id
       WHERE p.status = 'Available' AND lst.listing_status = 'Approved'`
    );

    // Cities that have at least one available + approved property
    const [citiesRows] = await pool.query(
      `SELECT COUNT(DISTINCT c.city) as count FROM property p
       JOIN listing lst ON p.property_id = lst.property_id
       JOIN location l ON p.location_id = l.location_id
       JOIN city c ON l.zipcode = c.zipcode
       WHERE p.status = 'Available' AND lst.listing_status = 'Approved'`
    );

    // Average price of available + approved properties
    const [avgRows] = await pool.query(
      `SELECT COALESCE(AVG(p.price), 0) as avgPrice FROM property p
       JOIN listing lst ON p.property_id = lst.property_id
       WHERE p.status = 'Available' AND lst.listing_status = 'Approved'`
    );

    return res.json({
      success: true,
      stats: {
        availableCount: availableRows[0].count,
        citiesCount: citiesRows[0].count,
        avgPrice: Math.round(avgRows[0].avgPrice),
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: GET ALL USERS ────────────────────────────────────────────────────
app.get('/api/users', async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT u.user_id as id, ud.user_name as name, ud.email, ud.contact_no as contact,
              r.role_name as role
       FROM users u
       JOIN user_details ud ON u.email = ud.email
       JOIN role r ON u.role_id = r.role_id
       ORDER BY u.user_id DESC`
    );

    return res.json({ success: true, users });
  } catch (err) {
    console.error('Get users error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: DELETE USER ──────────────────────────────────────────────────────
app.delete('/api/users/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [userRows] = await pool.query('SELECT email FROM users WHERE user_id = ?', [id]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const email = userRows[0].email;

    // Block deletion if user has properties
    const [propRows] = await pool.query('SELECT COUNT(*) as count FROM property WHERE user_id = ?', [id]);
    if (propRows[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete user. They have existing properties.',
      });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM users WHERE user_id = ?', [id]);
      await conn.query('DELETE FROM user_details WHERE email = ?', [email]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: GET ALL PROPERTIES ───────────────────────────────────────────────
app.get('/api/properties', async (req, res) => {
  try {
    const [properties] = await pool.query(
      `SELECT p.property_id as id, p.title, p.property_type as type, p.area_size as size,
              p.price, l.area as location, c.city, p.status,
              ud.user_name as ownerName, ud.email as ownerEmail, ud.contact_no as ownerContact,
              p.property_description, p.image_url, lst.listing_date as dateAdded, lst.listing_status,
              CASE WHEN lst.listing_status = 'Approved' THEN true ELSE false END as approved
       FROM property p
       JOIN location l ON p.location_id = l.location_id
       JOIN city c ON l.zipcode = c.zipcode
       JOIN users u ON p.user_id = u.user_id
       JOIN user_details ud ON u.email = ud.email
       LEFT JOIN listing lst ON p.property_id = lst.property_id
       ORDER BY p.property_id DESC`
    );

    return res.json({ success: true, properties });
  } catch (err) {
    console.error('Get properties error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: GET SPECIFIC PROPERTY ────────────────────────────────────────────
app.get('/api/properties/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [properties] = await pool.query(
      `SELECT p.property_id as id, p.title, p.property_type as type, p.area_size as size,
              p.price, l.area as location, l.address, l.zipcode, c.city, p.status,
              ud.user_name as ownerName, ud.email as ownerEmail, ud.contact_no as ownerContact,
              p.property_description, p.image_url, lst.listing_date as dateAdded, lst.listing_status,
              CASE WHEN lst.listing_status = 'Approved' THEN true ELSE false END as approved
       FROM property p
       JOIN location l ON p.location_id = l.location_id
       JOIN city c ON l.zipcode = c.zipcode
       JOIN users u ON p.user_id = u.user_id
       JOIN user_details ud ON u.email = ud.email
       LEFT JOIN listing lst ON p.property_id = lst.property_id
       WHERE p.property_id = ?`,
      [id]
    );

    if (properties.length === 0) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    return res.json({ success: true, property: properties[0] });
  } catch (err) {
    console.error('Get property error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: APPROVE PROPERTY ─────────────────────────────────────────────────
app.put('/api/properties/:id/approve', async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query(
      'UPDATE listing SET listing_status = ? WHERE property_id = ?',
      ['Approved', id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    return res.json({ success: true, message: 'Property approved successfully' });
  } catch (err) {
    console.error('Approve property error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: REJECT PROPERTY ──────────────────────────────────────────────────
app.put('/api/properties/:id/reject', async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query(
      'UPDATE listing SET listing_status = ? WHERE property_id = ?',
      ['Rejected', id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    return res.json({ success: true, message: 'Property rejected successfully' });
  } catch (err) {
    console.error('Reject property error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: DELETE PROPERTY ──────────────────────────────────────────────────
app.delete('/api/properties/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Delete from transactions
      await conn.query('DELETE FROM transactions WHERE property_id = ?', [id]);

      // Delete from listing
      await conn.query('DELETE FROM listing WHERE property_id = ?', [id]);

      // Delete from property
      await conn.query('DELETE FROM property WHERE property_id = ?', [id]);

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return res.json({ success: true, message: 'Property deleted successfully' });
  } catch (err) {
    console.error('Delete property error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: GET ALL TRANSACTIONS ─────────────────────────────────────────────
app.get('/api/transactions', async (req, res) => {
  try {
    const [transactions] = await pool.query(
      `SELECT t.transaction_id as id, t.property_id as propertyId, p.title as propertyTitle,
              ud2.user_name as sellerName, t.amount,
              t.transaction_date as date, l.area
       FROM transactions t
       JOIN property p ON t.property_id = p.property_id
       JOIN users u2 ON p.user_id = u2.user_id
       JOIN user_details ud2 ON u2.email = ud2.email
       JOIN location l ON p.location_id = l.location_id
       ORDER BY t.transaction_date DESC`
    );

    return res.json({ success: true, transactions });
  } catch (err) {
    console.error('Get transactions error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── USER: SEARCH PROPERTIES ────────────────────────────────────────────────
app.get('/api/search', async (req, res) => {
  try {
    const { search, city, type, priceMin, priceMax } = req.query;

    let query = `
      SELECT p.property_id as id, p.title, p.property_type as type, p.area_size as size,
             p.price, l.area as location, c.city, p.status,
             ud.user_name as ownerName, ud.email as ownerEmail, ud.contact_no as ownerContact,
             p.property_description, p.image_url, lst.listing_date as dateAdded, lst.listing_status,
             CASE WHEN lst.listing_status = 'Approved' THEN true ELSE false END as approved
      FROM property p
      JOIN location l ON p.location_id = l.location_id
      JOIN city c ON l.zipcode = c.zipcode
      JOIN users u ON p.user_id = u.user_id
      JOIN user_details ud ON u.email = ud.email
      LEFT JOIN listing lst ON p.property_id = lst.property_id
      WHERE lst.listing_status = 'Approved' AND p.status = 'Available'
    `;

    const params = [];

    if (search && search.toString().trim()) {
      query += ` AND (p.title LIKE ? OR l.area LIKE ? OR p.property_description LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (city && city !== 'all') {
      query += ` AND c.city = ?`;
      params.push(city);
    }

    if (type && type !== 'all') {
      query += ` AND p.property_type = ?`;
      params.push(type);
    }

    if (priceMin && priceMin !== '') {
      query += ` AND p.price >= ?`;
      params.push(parseFloat(priceMin));
    }

    if (priceMax && priceMax !== '') {
      query += ` AND p.price <= ?`;
      params.push(parseFloat(priceMax));
    }

    query += ` ORDER BY p.property_id DESC`;

    const [properties] = await pool.query(query, params);

    return res.json({
      success: true,
      properties,
    });
  } catch (err) {
    console.error('Search properties error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: DASHBOARD STATS ──────────────────────────────────────────────────
app.get('/api/dashboard', async (req, res) => {
  try {
    const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
    const [propertyCount] = await pool.query('SELECT COUNT(*) as count FROM property');
    const [transactionCount] = await pool.query('SELECT COUNT(*) as count FROM transactions');
    const [revenue] = await pool.query('SELECT COALESCE(SUM(amount), 0) as total FROM transactions');

    return res.json({
      success: true,
      stats: {
        totalUsers: userCount[0].count,
        totalProperties: propertyCount[0].count,
        totalTransactions: transactionCount[0].count,
        totalRevenue: revenue[0].total,
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── ADMIN: REPORTS & ANALYTICS ──────────────────────────────────────────────
app.get('/api/reports', async (req, res) => {
  try {
    // Area-wise property statistics (approved only)
    const [areaStats] = await pool.query(
      `SELECT l.area, COUNT(p.property_id) as count, 
              AVG(p.price) as avgPrice, MIN(p.price) as minPrice, MAX(p.price) as maxPrice
       FROM property p
       JOIN location l ON p.location_id = l.location_id
       JOIN listing lst ON p.property_id = lst.property_id
       WHERE lst.listing_status = 'Approved'
       GROUP BY l.area
       ORDER BY avgPrice DESC`
    );

    // Recent transactions
    const [recentTransactions] = await pool.query(
      `SELECT t.transaction_id as id, p.title as propertyTitle, ud2.user_name as sellerName,
              t.amount, t.transaction_date as date, l.area
       FROM transactions t
       JOIN property p ON t.property_id = p.property_id
       JOIN users u2 ON p.user_id = u2.user_id
       JOIN user_details ud2 ON u2.email = ud2.email
       JOIN location l ON p.location_id = l.location_id
       ORDER BY t.transaction_date DESC
       LIMIT 10`
    );

    return res.json({
      success: true,
      areaStats,
      recentTransactions,
    });
  } catch (err) {
    console.error('Reports error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── USER: GET USER'S PROPERTIES ─────────────────────────────────────────────
app.get('/api/properties/user/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const [properties] = await pool.query(
      `SELECT p.property_id as id, p.title, p.property_type as type, p.area_size as size,
              p.price, l.area as location, c.city, p.status,
              ud.user_name as ownerName, ud.email as ownerEmail, ud.contact_no as ownerContact,
              p.property_description, p.image_url, lst.listing_date as dateAdded,
              lst.listing_status, CASE WHEN lst.listing_status = 'Approved' THEN true ELSE false END as approved
       FROM property p
       JOIN location l ON p.location_id = l.location_id
       JOIN city c ON l.zipcode = c.zipcode
       JOIN users u ON p.user_id = u.user_id
       JOIN user_details ud ON u.email = ud.email
       LEFT JOIN listing lst ON p.property_id = lst.property_id
       WHERE p.user_id = ?
       ORDER BY p.property_id DESC`,
      [userId]
    );

    return res.json({ success: true, properties });
  } catch (err) {
    console.error('Get user properties error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── USER: CREATE PROPERTY ──────────────────────────────────────────────────
app.post('/api/properties', upload.single('image'), async (req, res) => {
  const { userId, title, type, size, price, location, address, city, zipcode, status, property_description } = req.body;

  if (!userId || !title || !type || !size || !price || !location || !address || !city || !zipcode) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [cityRows] = await conn.query('SELECT zipcode FROM city WHERE zipcode = ? LIMIT 1', [zipcode]);
    if (cityRows.length === 0) {
      await conn.query('INSERT INTO city (zipcode, city) VALUES (?, ?)', [zipcode, city]);
    }

    const [locationRows] = await conn.query(
      'SELECT location_id FROM location WHERE area = ? AND zipcode = ? LIMIT 1',
      [location, zipcode]
    );

    let locationId;
    let locationCreated = false;

    if (locationRows.length > 0) {
      locationId = locationRows[0].location_id;
    } else {
      const [maxLocId] = await conn.query('SELECT MAX(CAST(location_id AS UNSIGNED)) AS maxId FROM location');
      locationId = String((maxLocId[0].maxId || 0) + 1);
      await conn.query(
        'INSERT INTO location (location_id, area, address, zipcode) VALUES (?, ?, ?, ?)',
        [locationId, location, address, zipcode]
      );
      locationCreated = true;
    }

    const [maxRow] = await conn.query('SELECT MAX(CAST(property_id AS UNSIGNED)) AS maxId FROM property');
    const nextPropertyId = String((maxRow[0].maxId || 100) + 1);

    await conn.query(
      'INSERT INTO property (property_id, property_type, area_size, title, user_id, location_id, status, property_description, image_url, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [nextPropertyId, type, size, title, userId, locationId, status || 'Available', property_description || null, imageUrl, parseFloat(price)]
    );

    const [maxListingId] = await conn.query('SELECT MAX(CAST(listing_id AS UNSIGNED)) AS maxId FROM listing');
    const nextListingId = String((maxListingId[0].maxId || 1000) + 1);

    await conn.query(
      'INSERT INTO listing (listing_id, listing_date, listing_status, property_id) VALUES (?, ?, ?, ?)',
      [nextListingId, new Date().toISOString().split('T')[0], 'Pending', nextPropertyId]
    );

    await conn.commit();
    conn.release();

    return res.json({
      success: true,
      message: locationCreated ? `Property created! New area "${location}" was added.` : 'Property created successfully',
      propertyId: nextPropertyId,
      locationId,
      locationCreated,
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    if (req.file) fs.unlinkSync(req.file.path);
    console.error('Create property error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create property: ' + err.message });
  }
});

// ─── USER: UPDATE PROPERTY ──────────────────────────────────────────────────
app.put('/api/properties/:id', upload.single('image'), async (req, res) => {
  const { id } = req.params;
  const { title, price, status, property_description, removeImage } = req.body;

  if (!title || !price) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Get current property status and owner info before updating
    const [currentRows] = await conn.query(
      `SELECT p.status, p.price, p.image_url, p.user_id
       FROM property p WHERE p.property_id = ?`,
      [id]
    );

    if (currentRows.length === 0) {
      await conn.rollback();
      conn.release();
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    const currentProperty = currentRows[0];

    let oldImagePath = null;
    let newImageUrl = undefined; // undefined = don't change; null = remove; string = new path

    if (req.file) {
      // New image uploaded
      newImageUrl = `/uploads/${req.file.filename}`;
      if (currentProperty.image_url) {
        oldImagePath = path.join(__dirname, currentProperty.image_url);
      }
    } else if (removeImage === 'true') {
      // User explicitly removed the image
      newImageUrl = null;
      if (currentProperty.image_url) {
        oldImagePath = path.join(__dirname, currentProperty.image_url);
      }
    }

    const updateQuery = newImageUrl !== undefined
      ? 'UPDATE property SET title = ?, price = ?, status = ?, property_description = ?, image_url = ? WHERE property_id = ?'
      : 'UPDATE property SET title = ?, price = ?, status = ?, property_description = ? WHERE property_id = ?';

    const updateParams = newImageUrl !== undefined
      ? [title, parseFloat(price), status || 'Available', property_description || null, newImageUrl, id]
      : [title, parseFloat(price), status || 'Available', property_description || null, id];

    await conn.query(updateQuery, updateParams);

    // If status changed to Sold, record a transaction only if listing is Approved
    if (status === 'Sold' && currentProperty.status !== 'Sold') {
      const [listingRows] = await conn.query(
        'SELECT listing_status FROM listing WHERE property_id = ? LIMIT 1',
        [id]
      );
      const isApproved = listingRows.length > 0 && listingRows[0].listing_status === 'Approved';

      if (isApproved) {
        const [maxTxRow] = await conn.query(
          'SELECT MAX(CAST(transaction_id AS UNSIGNED)) AS maxId FROM transactions'
        );
        const nextTxId = String((maxTxRow[0].maxId || 0) + 1);

        await conn.query(
          `INSERT INTO transactions (transaction_id, property_id, user_id, amount, transaction_date)
           VALUES (?, ?, ?, ?, ?)`,
          [
            nextTxId,
            id,
            currentProperty.user_id,
            parseFloat(price),
            new Date().toISOString().split('T')[0],
          ]
        );
      }
    }

    await conn.commit();
    conn.release();

    if (oldImagePath && fs.existsSync(oldImagePath)) {
      fs.unlinkSync(oldImagePath);
    }

    return res.json({ success: true, message: 'Property updated successfully' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    if (req.file) fs.unlinkSync(req.file.path);
    console.error('Update property error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update property: ' + err.message });
  }
});

// ─── ADMIN: RECENT ACTIVITY ──────────────────────────────────────────────────
app.get('/api/dashboard/recent-activity', async (req, res) => {
  try {
    const [listings] = await pool.query(
      `SELECT p.title, ud.user_name as userName, lst.listing_date as date,
              'listed' as type, NULL as amount
       FROM listing lst
       JOIN property p ON lst.property_id = p.property_id
       JOIN users u ON p.user_id = u.user_id
       JOIN user_details ud ON u.email = ud.email
       ORDER BY lst.listing_date DESC
       LIMIT 10`
    );

    const [sales] = await pool.query(
      `SELECT p.title, ud.user_name as userName, t.transaction_date as date,
              'sold' as type, t.amount
       FROM transactions t
       JOIN property p ON t.property_id = p.property_id
       JOIN users u ON p.user_id = u.user_id
       JOIN user_details ud ON u.email = ud.email
       ORDER BY t.transaction_date DESC
       LIMIT 10`
    );

    const [newUsers] = await pool.query(
      `SELECT ud.user_name as userName, NULL as title,
              NULL as date, 'registered' as type, NULL as amount
       FROM users u
       JOIN user_details ud ON u.email = ud.email
       ORDER BY u.user_id DESC
       LIMIT 10`
    );

    // Reserve 3 slots each for listings, sales, users = 9 total
    const combined = [
      ...listings.slice(0, 3),
      ...sales.slice(0, 3),
      ...newUsers.slice(0, 3),
    ];

    return res.json({ success: true, activity: combined });
  } catch (err) {
    console.error('Recent activity error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
