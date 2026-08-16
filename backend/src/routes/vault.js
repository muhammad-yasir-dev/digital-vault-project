const express = require('express');
const { query } = require('../db/connection');
const { verifyToken } = require('./auth');
// ✅ Fix: Capital 'C' ko small 'c' kar diya aur ek hi line mein destructure kar liya
const { splitSecret, reconstructSecret } = require('../services/cryptoclient');
const { sendShareEmail } = require('../services/emailservice'); 

const router = express.Router();

// ══════════════════════════════════════
// ADD VAULT ITEM
// POST /api/vault/items
// ══════════════════════════════════════
router.post('/items', verifyToken, async (req, res) => {
  try {
    const { item_type, item_name, encrypted_blob, metadata } = req.body;

    if (!item_type || !item_name || !encrypted_blob) {
      return res.status(400).json({ error: 'item_type, item_name and encrypted_blob are required.' });
    }

    // Valid item types
    const validTypes = ['file', 'password', 'crypto_key', 'social_account', 'note'];
    if (!validTypes.includes(item_type)) {
      return res.status(400).json({ error: `item_type must be one of: ${validTypes.join(', ')}` });
    }

    const result = await query(
      `INSERT INTO vault_items (user_id, item_type, item_name, encrypted_blob, metadata)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, item_type, item_name, metadata, created_at`,
      [req.user.id, item_type, item_name, encrypted_blob, metadata || {}]
    );

    res.status(201).json({
      message: 'Item added to vault successfully.',
      item: result.rows[0]
    });

  } catch (error) {
    console.error('Add vault item error:', error.message);
    res.status(500).json({ error: 'Failed to add item to vault.' });
  }
});

// ══════════════════════════════════════
// GET ALL VAULT ITEMS (metadata only — no blobs)
// GET /api/vault/items
// ══════════════════════════════════════
router.get('/items', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, item_type, item_name, metadata, created_at, updated_at
       FROM vault_items
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({
      items: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Get vault items error:', error.message);
    res.status(500).json({ error: 'Failed to get vault items.' });
  }
});

// ══════════════════════════════════════
// GET SINGLE VAULT ITEM (with encrypted blob)
// GET /api/vault/items/:id
// ══════════════════════════════════════
router.get('/items/:id', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, item_type, item_name, encrypted_blob, metadata, created_at
       FROM vault_items
       WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    res.json({ item: result.rows[0] });

  } catch (error) {
    console.error('Get vault item error:', error.message);
    res.status(500).json({ error: 'Failed to get vault item.' });
  }
});

// ══════════════════════════════════════
// UPDATE VAULT ITEM
// PUT /api/vault/items/:id
// ══════════════════════════════════════
router.put('/items/:id', verifyToken, async (req, res) => {
  try {
    const { item_name, encrypted_blob, metadata } = req.body;

    const result = await query(
      `UPDATE vault_items
       SET item_name = COALESCE($1, item_name),
           encrypted_blob = COALESCE($2, encrypted_blob),
           metadata = COALESCE($3, metadata),
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, item_type, item_name, metadata, updated_at`,
      [item_name, encrypted_blob, metadata, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    res.json({
      message: 'Item updated successfully.',
      item: result.rows[0]
    });

  } catch (error) {
    console.error('Update vault item error:', error.message);
    res.status(500).json({ error: 'Failed to update vault item.' });
  }
});

// ══════════════════════════════════════
// DELETE VAULT ITEM
// DELETE /api/vault/items/:id
// ══════════════════════════════════════
router.delete('/items/:id', verifyToken, async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM vault_items WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    res.json({ message: 'Item deleted from vault.' });

  } catch (error) {
    console.error('Delete vault item error:', error.message);
    res.status(500).json({ error: 'Failed to delete vault item.' });
  }
});

// ══════════════════════════════════════
// GET VAULT STATS
// GET /api/vault/stats
// ══════════════════════════════════════
router.get('/stats', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT
         COUNT(*) as total_items,
         COUNT(*) FILTER (WHERE item_type = 'file') as files,
         COUNT(*) FILTER (WHERE item_type = 'password') as passwords,
         COUNT(*) FILTER (WHERE item_type = 'crypto_key') as crypto_keys,
         COUNT(*) FILTER (WHERE item_type = 'social_account') as social_accounts,
         COUNT(*) FILTER (WHERE item_type = 'note') as notes
       FROM vault_items
       WHERE user_id = $1`,
      [req.user.id]
    );

    res.json({ stats: result.rows[0] });

  } catch (error) {
    console.error('Get vault stats error:', error.message);
    res.status(500).json({ error: 'Failed to get vault stats.' });
  }
});

// ══════════════════════════════════════
// FINALIZE VAULT — split master key among nominees
// POST /api/vault/finalize
// Body: { master_secret: [byte array from client] }
// ══════════════════════════════════════
router.post('/finalize', verifyToken, async (req, res) => {
  try {
    const { master_secret } = req.body;

    if (!master_secret || !Array.isArray(master_secret)) {
      return res.status(400).json({ error: 'master_secret (byte array) is required.' });
    }

    const nomineesResult = await query(
      `SELECT id, full_name, email FROM nominees WHERE user_id = $1 ORDER BY created_at ASC`,
      [req.user.id]
    );

    const nominees = nomineesResult.rows;

    if (nominees.length < 2) {
      return res.status(400).json({ error: 'At least 2 nominees are required before finalizing the vault.' });
    }

    const userResult = await query(
      'SELECT required_threshold, full_name FROM users WHERE id = $1',
      [req.user.id]
    );

    const threshold = userResult.rows[0].required_threshold || 2;
    const owner = userResult.rows[0];
    const totalShares = nominees.length;

    if (threshold > totalShares) {
      return res.status(400).json({ error: 'Threshold cannot exceed number of nominees.' });
    }

    // Generate shares via Rust crypto-service
    const shares = await splitSecret(new Uint8Array(master_secret), threshold, totalShares);

    // For each nominee: email their share, keep only a placeholder record (NO share stored)
    for (let i = 0; i < nominees.length; i++) {
      const nominee = nominees[i];
      const shareBase64 = Buffer.from(shares[i]).toString('base64');

      // Email the share directly — this is the ONLY place it's ever visible
      await sendShareEmail(nominee, owner, shareBase64);

      // Record share_index against the nominee (needed later to identify which share they hold)
      await query(
        `UPDATE nominees SET share_index = $1 WHERE id = $2`,
        [i + 1, nominee.id]
      );

      // Create empty key_shares row — encrypted_share stays NULL until nominee submits it back
      await query(
        `INSERT INTO key_shares (nominee_id, user_id, share_index, encrypted_share)
         VALUES ($1, $2, $3, NULL)
         ON CONFLICT (nominee_id) DO UPDATE SET share_index = $3`,
        [nominee.id, req.user.id, i + 1]
      );
    }

    await query(
      `UPDATE users SET vault_finalized = TRUE, total_shares = $1 WHERE id = $2`,
      [totalShares, req.user.id]
    );

    res.json({
      message: 'Vault finalized. Key shares emailed to nominees — server does not retain copies.',
      threshold,
      total_shares: totalShares,
      nominees_count: nominees.length
    });

  } catch (error) {
    console.error('Finalize vault error:', error.message);
    res.status(500).json({ error: 'Failed to finalize vault.' });
  }
});
module.exports = router;