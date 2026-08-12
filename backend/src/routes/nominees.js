const express = require('express');
const { query } = require('../db/connection');
const { verifyToken } = require('./auth');
const crypto = require('crypto');
const { sendNomineeConfirmationEmail } = require('../emailservice');
const { reconstructSecret } = require('../services/cryptoClient');

const router = express.Router();

// ══════════════════════════════════════
// ADD NOMINEE
// POST /api/nominees
// ══════════════════════════════════════
router.post('/', verifyToken, async (req, res) => {
  try {
    const { full_name, email, relationship } = req.body;

    if (!full_name || !email) {
      return res.status(400).json({ error: 'full_name and email are required.' });
    }

    const countResult = await query(
      'SELECT COUNT(*) FROM nominees WHERE user_id = $1',
      [req.user.id]
    );

    if (parseInt(countResult.rows[0].count) >= 3) {
      return res.status(400).json({ error: 'Maximum 3 nominees allowed.' });
    }

    const dupCheck = await query(
      'SELECT id FROM nominees WHERE user_id = $1 AND email = $2',
      [req.user.id, email.toLowerCase()]
    );

    if (dupCheck.rows.length > 0) {
      return res.status(409).json({ error: 'This email is already a nominee.' });
    }

    const confirmation_token = crypto.randomBytes(32).toString('hex');

    const result = await query(
      `INSERT INTO nominees (user_id, full_name, email, relationship, verification_status, confirmation_token)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING id, full_name, email, relationship, verification_status, created_at`,
      [req.user.id, full_name, email.toLowerCase(), relationship || 'trusted person', confirmation_token]
    );

    // Get vault owner's name for the email
    const ownerResult = await query('SELECT full_name FROM users WHERE id = $1', [req.user.id]);
    const owner = ownerResult.rows[0];

    // Send confirmation email to nominee (NEW)
    await sendNomineeConfirmationEmail(
      result.rows[0],
      owner,
      confirmation_token
    );

    res.status(201).json({
      message: 'Nominee added successfully. Confirmation email sent.',
      nominee: result.rows[0]
    });

  } catch (error) {
    console.error('Add nominee error:', error.message);
    res.status(500).json({ error: 'Failed to add nominee.' });
  }
});

// ══════════════════════════════════════
// GET ALL NOMINEES
// GET /api/nominees
// ══════════════════════════════════════
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, full_name, email, relationship, verification_status, confirmed_at, created_at
       FROM nominees
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [req.user.id]
    );

    res.json({
      nominees: result.rows,
      count: result.rows.length,
      max_allowed: 3
    });

  } catch (error) {
    console.error('Get nominees error:', error.message);
    res.status(500).json({ error: 'Failed to get nominees.' });
  }
});

// ══════════════════════════════════════
// DELETE NOMINEE
// DELETE /api/nominees/:id
// ══════════════════════════════════════
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM nominees WHERE id = $1 AND user_id = $2 RETURNING id, full_name',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Nominee not found.' });
    }

    res.json({ message: `Nominee ${result.rows[0].full_name} removed successfully.` });

  } catch (error) {
    console.error('Delete nominee error:', error.message);
    res.status(500).json({ error: 'Failed to delete nominee.' });
  }
});

// ══════════════════════════════════════
// NOMINEE CONFIRMS DEATH (public route)
// POST /api/nominees/confirm-death/:token
// ══════════════════════════════════════
router.get('/confirm-death/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const nomineeResult = await query(
      `SELECT n.*, u.email as owner_email, u.required_threshold
       FROM nominees n
       JOIN users u ON n.user_id = u.id
       WHERE n.confirmation_token = $1`,
      [token]
    );

    if (nomineeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid confirmation token.' });
    }

    const nominee = nomineeResult.rows[0];
    const requiredThreshold = nominee.required_threshold || 2; // dynamic now (NEW)

    await query(
      `UPDATE nominees
       SET verification_status = 'confirmed', confirmed_at = NOW()
       WHERE id = $1`,
      [nominee.id]
    );

    const confirmCount = await query(
      `SELECT COUNT(*) FROM nominees
       WHERE user_id = $1 AND verification_status = 'confirmed'`,
      [nominee.user_id]
    );

    const confirmed = parseInt(confirmCount.rows[0].count);

    const activityResult = await query(
      'SELECT * FROM activity_log WHERE user_id = $1',
      [nominee.user_id]
    );

    const activity = activityResult.rows[0];
    const inactiveLongEnough = activity && activity.inactivity_days >= 180;

    if (confirmed >= requiredThreshold && inactiveLongEnough) {
      const coolingOffEnd = new Date();
      coolingOffEnd.setDate(coolingOffEnd.getDate() + 7);

      await query(
        `INSERT INTO unlock_requests
         (user_id, requested_by, status, confirmations_count, confirmations_required, cooling_off_ends_at)
         VALUES ($1, $2, 'cooling_off', $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        [nominee.user_id, nominee.id, confirmed, requiredThreshold, coolingOffEnd]
      );

      return res.json({
        message: 'Death confirmed. Vault unlock initiated with 7-day cooling-off period.',
        unlock_status: 'cooling_off',
        cooling_off_ends: coolingOffEnd
      });
    }

    res.json({
      message: `Confirmation received. ${confirmed}/${requiredThreshold} required confirmations done.`,
      confirmations: confirmed,
      required: requiredThreshold,
      inactivity_met: inactiveLongEnough
    });

  } catch (error) {
    console.error('Confirm death error:', error.message);
    res.status(500).json({ error: 'Failed to process confirmation.' });
  }
});
// ══════════════════════════════════════
// SUBMIT KEY SHARE (during unlock)
// POST /api/nominees/submit-share
// Body: { token: confirmation_token, share_base64: string }
// ══════════════════════════════════════
router.post('/submit-share', async (req, res) => {
  try {
    const { token, share_base64 } = req.body;

    if (!token || !share_base64) {
      return res.status(400).json({ error: 'token and share_base64 are required.' });
    }

    // Identify nominee by their confirmation token — never a raw ID
    const nomineeResult = await query(
      `SELECT * FROM nominees WHERE confirmation_token = $1 AND verification_status = 'confirmed'`,
      [token]
    );

    if (nomineeResult.rows.length === 0) {
      return res.status(403).json({ error: 'Invalid token or nominee not confirmed.' });
    }

    const nominee = nomineeResult.rows[0];

    if (!nominee.share_index) {
      return res.status(400).json({ error: 'No share was ever assigned to this nominee.' });
    }

    // Store the share nominee pasted back in
    await query(
      `UPDATE key_shares
       SET encrypted_share = $1, submitted_at = NOW()
       WHERE nominee_id = $2`,
      [share_base64, nominee.id]
    );

    // Get owner's required threshold
    const ownerResult = await query('SELECT required_threshold FROM users WHERE id = $1', [nominee.user_id]);
    const requiredThreshold = ownerResult.rows[0]?.required_threshold || 2;

    // Count how many shares have been submitted so far
    const submittedSharesResult = await query(
      `SELECT encrypted_share, share_index FROM key_shares
       WHERE user_id = $1 AND submitted_at IS NOT NULL`,
      [nominee.user_id]
    );

    const submittedShares = submittedSharesResult.rows;
    const readyToUnlock = submittedShares.length >= requiredThreshold;

    // Auto-reconstruct once threshold is met
    if (readyToUnlock) {
      const sharesForReconstruct = submittedShares.map(s =>
        Array.from(Buffer.from(s.encrypted_share, 'base64'))
      );

      const reconstructed = await reconstructSecret(sharesForReconstruct);
      const reconstructedBase64 = Buffer.from(reconstructed).toString('base64');

      await query(
        `UPDATE unlock_requests
         SET reconstructed_secret = $1, updated_at = NOW()
         WHERE user_id = $2 AND status IN ('cooling_off', 'approved')`,
        [reconstructedBase64, nominee.user_id]
      );
    }

    res.json({
      message: 'Key share submitted successfully.',
      shares_submitted: submittedShares.length,
      shares_required: requiredThreshold,
      ready_to_unlock: readyToUnlock
    });

  } catch (error) {
    console.error('Submit share error:', error.message);
    res.status(500).json({ error: 'Failed to submit key share.' });
  }
});

// ══════════════════════════════════════
// GET UNLOCK INFO (public — nominee checks status via their token)
// GET /api/nominees/unlock-info/:token
// ══════════════════════════════════════
router.get('/unlock-info/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const nomineeResult = await query(
      `SELECT n.id, n.full_name, n.verification_status, n.share_index,
              u.full_name as owner_name, u.id as owner_id
       FROM nominees n
       JOIN users u ON n.user_id = u.id
       WHERE n.confirmation_token = $1`,
      [token]
    );

    if (nomineeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid token.' });
    }

    const nominee = nomineeResult.rows[0];

    const unlockResult = await query(
      `SELECT status, reconstructed_secret FROM unlock_requests
       WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [nominee.owner_id]
    );

    const unlock = unlockResult.rows[0];

    res.json({
      nominee_name: nominee.full_name,
      owner_name: nominee.owner_name,
      verification_status: nominee.verification_status,
      unlock_status: unlock?.status || 'none',
      reconstructed_secret: unlock?.reconstructed_secret || null
    });

  } catch (error) {
    console.error('Get unlock info error:', error.message);
    res.status(500).json({ error: 'Failed to get unlock info.' });
  }
});

module.exports = router;