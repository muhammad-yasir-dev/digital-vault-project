const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db/connection');
const { verifyToken } = require('./auth');

const router = express.Router();

// Create uploads directory
const uploadDir = path.join(__dirname, '../../uploads/videos');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only video files allowed!'));
    }
  },
});

// ══════════════════════════════════════
// UPLOAD VIDEO MESSAGE
// POST /api/videos/upload
// ══════════════════════════════════════
router.post('/upload', verifyToken, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded.' });
    }

    const { title, nominee_name, description } = req.body;

    // Save to database
    const result = await query(
      `INSERT INTO video_messages 
       (user_id, title, nominee_name, description, file_path, file_size, duration)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, nominee_name, description, file_size, created_at`,
      [
        req.user.id,
        title || 'Video Message',
        nominee_name || 'All Nominees',
        description || '',
        req.file.filename,
        req.file.size,
        0,
      ]
    );

    res.status(201).json({
      message: 'Video uploaded successfully.',
      video: result.rows[0],
    });

  } catch (error) {
    console.error('Video upload error:', error.message);
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Failed to upload video.' });
  }
});

// ══════════════════════════════════════
// GET ALL VIDEO MESSAGES
// GET /api/videos
// ══════════════════════════════════════
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, title, nominee_name, description, file_size, created_at
       FROM video_messages
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ videos: result.rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get videos.' });
  }
});

// ══════════════════════════════════════
// DELETE VIDEO
// DELETE /api/videos/:id
// ══════════════════════════════════════
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const result = await query(
      'SELECT file_path FROM video_messages WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Video not found.' });
    }

    // Delete file
    const filePath = path.join(uploadDir, result.rows[0].file_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from DB
    await query('DELETE FROM video_messages WHERE id = $1', [req.params.id]);

    res.json({ message: 'Video deleted.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete video.' });
  }
});

module.exports = router;