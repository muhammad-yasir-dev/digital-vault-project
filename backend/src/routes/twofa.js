const express = require('express');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { query } = require('../db/connection');
const { verifyToken } = require('./auth');

const router = express.Router();

// ══════════════════════════════════════
// SETUP 2FA — Generate QR Code
// POST /api/2fa/setup
// ══════════════════════════════════════
router.post('/setup', verifyToken, async (req, res) => {
  try {
    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Digital Vault (${req.user.email})`,
      issuer: 'Digital Vault',
    });

    // Save secret to database temporarily
    await query(
      `UPDATE users SET 
        two_fa_secret = $1,
        two_fa_enabled = false
       WHERE id = $2`,
      [secret.base32, req.user.id]
    );

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      secret: secret.base32,
      qrCode,
      otpauth_url: secret.otpauth_url,
    });

  } catch (error) {
    console.error('2FA setup error:', error.message);
    res.status(500).json({ error: 'Failed to setup 2FA.' });
  }
});

// ══════════════════════════════════════
// VERIFY & ENABLE 2FA
// POST /api/2fa/verify
// ══════════════════════════════════════
router.post('/verify', verifyToken, async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token required.' });
    }

    // Get user secret
    const result = await query(
      'SELECT two_fa_secret FROM users WHERE id = $1',
      [req.user.id]
    );

    if (!result.rows[0]?.two_fa_secret) {
      return res.status(400).json({ error: '2FA not set up yet.' });
    }

    // Verify token
    const verified = speakeasy.totp.verify({
      secret: result.rows[0].two_fa_secret,
      encoding: 'base32',
      token: token,
      window: 2,
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid 2FA code.' });
    }

    // Enable 2FA
    await query(
      'UPDATE users SET two_fa_enabled = true WHERE id = $1',
      [req.user.id]
    );

    res.json({ message: '2FA enabled successfully!' });

  } catch (error) {
    console.error('2FA verify error:', error.message);
    res.status(500).json({ error: 'Failed to verify 2FA.' });
  }
});

// ══════════════════════════════════════
// VALIDATE 2FA TOKEN (during login)
// POST /api/2fa/validate
// ══════════════════════════════════════
router.post('/validate', async (req, res) => {
  try {
    const { email, token } = req.body;

    if (!email || !token) {
      return res.status(400).json({ error: 'Email and token required.' });
    }

    // Get user
    const result = await query(
      'SELECT id, two_fa_secret, two_fa_enabled FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = result.rows[0];

    if (!user.two_fa_enabled) {
      return res.status(400).json({ error: '2FA not enabled for this account.' });
    }

    // Verify token
    const verified = speakeasy.totp.verify({
      secret: user.two_fa_secret,
      encoding: 'base32',
      token: token,
      window: 2,
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid 2FA code.' });
    }

    res.json({ valid: true, message: '2FA validated successfully.' });

  } catch (error) {
    console.error('2FA validate error:', error.message);
    res.status(500).json({ error: 'Failed to validate 2FA.' });
  }
});

// ══════════════════════════════════════
// DISABLE 2FA
// POST /api/2fa/disable
// ══════════════════════════════════════
router.post('/disable', verifyToken, async (req, res) => {
  try {
    const { token } = req.body;

    // Get user secret
    const result = await query(
      'SELECT two_fa_secret FROM users WHERE id = $1',
      [req.user.id]
    );

    // Verify token before disabling
    const verified = speakeasy.totp.verify({
      secret: result.rows[0].two_fa_secret,
      encoding: 'base32',
      token: token,
      window: 2,
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid 2FA code.' });
    }

    await query(
      'UPDATE users SET two_fa_enabled = false, two_fa_secret = NULL WHERE id = $1',
      [req.user.id]
    );

    res.json({ message: '2FA disabled successfully.' });

  } catch (error) {
    console.error('2FA disable error:', error.message);
    res.status(500).json({ error: 'Failed to disable 2FA.' });
  }
});

// ══════════════════════════════════════
// GET 2FA STATUS
// GET /api/2fa/status
// ══════════════════════════════════════
router.get('/status', verifyToken, async (req, res) => {
  try {
    const result = await query(
      'SELECT two_fa_enabled FROM users WHERE id = $1',
      [req.user.id]
    );

    res.json({
      enabled: result.rows[0]?.two_fa_enabled || false,
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to get 2FA status.' });
  }
});

module.exports = router;