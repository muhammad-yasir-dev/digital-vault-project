const express = require('express');
const { query } = require('../db/connection');
const { verifyToken } = require('./auth');

const router = express.Router();

// ══════════════════════════════════════
// GET ACTIVITY STATUS
// GET /api/activity/status
// ══════════════════════════════════════
router.get('/status', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT
         a.last_check_in,
         a.inactivity_days,
         a.trigger_status,
         a.warning_sent_at,
         a.trigger_activated_at,
         EXTRACT(EPOCH FROM (NOW() - a.last_check_in))/86400 AS days_since_checkin
       FROM activity_log a
       WHERE a.user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Activity log not found.' });
    }

    const activity = result.rows[0];
    const daysRemaining = Math.max(0, 180 - Math.floor(activity.days_since_checkin));

    res.json({
      status: activity.trigger_status,
      last_check_in: activity.last_check_in,
      inactivity_days: Math.floor(activity.days_since_checkin),
      days_remaining: daysRemaining,
      warning_sent_at: activity.warning_sent_at,
      trigger_activated_at: activity.trigger_activated_at,
      is_at_risk: daysRemaining <= 30
    });

  } catch (error) {
    console.error('Get activity status error:', error.message);
    res.status(500).json({ error: 'Failed to get activity status.' });
  }
});

// ══════════════════════════════════════
// CHECK IN (manual — resets timer)
// POST /api/activity/checkin
// ══════════════════════════════════════
router.post('/checkin', verifyToken, async (req, res) => {
  try {
    await query(
      `UPDATE activity_log
       SET last_check_in = NOW(),
           inactivity_days = 0,
           trigger_status = 'watching',
           updated_at = NOW()
       WHERE user_id = $1`,
      [req.user.id]
    );

    res.json({
      message: 'Check-in successful. Inactivity timer reset.',
      checked_in_at: new Date().toISOString(),
      next_check_in_required: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString()
    });

  } catch (error) {
    console.error('Check-in error:', error.message);
    res.status(500).json({ error: 'Failed to check in.' });
  }
});

// ══════════════════════════════════════
// CANCEL UNLOCK (user is alive!)
// POST /api/activity/cancel-unlock
// ══════════════════════════════════════
router.post('/cancel-unlock', verifyToken, async (req, res) => {
  try {
    // Reset activity log
    await query(
      `UPDATE activity_log
       SET last_check_in = NOW(),
           inactivity_days = 0,
           trigger_status = 'watching',
           trigger_activated_at = NULL,
           updated_at = NOW()
       WHERE user_id = $1`,
      [req.user.id]
    );

    // Cancel any pending unlock requests
    await query(
      `UPDATE unlock_requests
       SET status = 'cancelled', updated_at = NOW()
       WHERE user_id = $1 AND status IN ('pending', 'cooling_off')`,
      [req.user.id]
    );

    res.json({
      message: 'Vault unlock cancelled. You are alive! Timer has been reset.',
      status: 'watching'
    });

  } catch (error) {
    console.error('Cancel unlock error:', error.message);
    res.status(500).json({ error: 'Failed to cancel unlock.' });
  }
});

// ══════════════════════════════════════
// GET UNLOCK STATUS
// GET /api/activity/unlock-status
// ══════════════════════════════════════
router.get('/unlock-status', verifyToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT
         ur.id,
         ur.status,
         ur.confirmations_count,
         ur.confirmations_required,
         ur.cooling_off_ends_at,
         ur.completed_at,
         ur.created_at
       FROM unlock_requests ur
       WHERE ur.user_id = $1
       ORDER BY ur.created_at DESC
       LIMIT 1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.json({ unlock_status: 'none', message: 'No unlock request found.' });
    }

    const unlock = result.rows[0];
    const coolingOffDaysLeft = unlock.cooling_off_ends_at
      ? Math.max(0, Math.ceil((new Date(unlock.cooling_off_ends_at) - new Date()) / (1000 * 60 * 60 * 24)))
      : null;

    res.json({
      unlock_status: unlock.status,
      confirmations: unlock.confirmations_count,
      required: unlock.confirmations_required,
      cooling_off_ends: unlock.cooling_off_ends_at,
      cooling_off_days_left: coolingOffDaysLeft,
      completed_at: unlock.completed_at,
      requested_at: unlock.created_at
    });

  } catch (error) {
    console.error('Get unlock status error:', error.message);
    res.status(500).json({ error: 'Failed to get unlock status.' });
  }
});

module.exports = router;