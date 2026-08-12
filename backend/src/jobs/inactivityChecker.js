const cron = require('node-cron');
const { query } = require('../db/connection');
const {
  sendWarningEmail,
  sendNomineeConfirmationEmail,
  sendVaultUnlockedEmail
} = require('../emailservice');

const startInactivityChecker = () => {
  console.log('⏰ Inactivity checker started — runs daily at midnight');

  cron.schedule('0 0 * * *', async () => {
    console.log('🔍 Running inactivity check...', new Date().toISOString());

    try {
      await query(`
        UPDATE activity_log
        SET
          inactivity_days = EXTRACT(EPOCH FROM (NOW() - last_check_in))/86400,
          updated_at = NOW()
        WHERE trigger_status != 'unlocked'
      `);

      // ── WARNING: User inactive for 150 days (30 days left) ──
      const warningUsers = await query(`
        SELECT a.user_id, u.email, u.full_name, a.inactivity_days
        FROM activity_log a
        JOIN users u ON a.user_id = u.id
        WHERE a.inactivity_days >= 150
          AND a.inactivity_days < 180
          AND a.trigger_status = 'watching'
          AND a.warning_sent_at IS NULL
      `);

      for (const user of warningUsers.rows) {
        console.log(`⚠️  Warning: ${user.email} inactive for ${Math.floor(user.inactivity_days)} days`);

        await query(`
          UPDATE activity_log
          SET trigger_status = 'warning_sent',
              warning_sent_at = NOW(),
              updated_at = NOW()
          WHERE user_id = $1
        `, [user.user_id]);

        // Send warning email (NEW — was TODO)
        const daysRemaining = Math.max(0, 180 - Math.floor(user.inactivity_days));
        await sendWarningEmail(user.email, user.full_name, daysRemaining);
      }

      // ── TRIGGER: User inactive for 180+ days ──
      const triggeredUsers = await query(`
        SELECT a.user_id, u.email, u.full_name, a.inactivity_days
        FROM activity_log a
        JOIN users u ON a.user_id = u.id
        WHERE a.inactivity_days >= 180
          AND a.trigger_status IN ('watching', 'warning_sent')
      `);

      for (const user of triggeredUsers.rows) {
        console.log(`🔔 Trigger activated: ${user.email} inactive for ${Math.floor(user.inactivity_days)} days`);

        await query(`
          UPDATE activity_log
          SET trigger_status = 'trigger_active',
              trigger_activated_at = NOW(),
              updated_at = NOW()
          WHERE user_id = $1
        `, [user.user_id]);

        const nominees = await query(`
          SELECT * FROM nominees WHERE user_id = $1
        `, [user.user_id]);

        for (const nominee of nominees.rows) {
          console.log(`📧 Notifying nominee: ${nominee.email} for user ${user.email}`);
          // Send nominee confirmation email (NEW — was TODO)
          await sendNomineeConfirmationEmail(
            nominee,
            { full_name: user.full_name },
            nominee.confirmation_token
          );
        }
      }

      // ── UNLOCK: Cooling off period ended ──
      const readyToUnlock = await query(`
        SELECT ur.*, u.email, u.full_name
        FROM unlock_requests ur
        JOIN users u ON ur.user_id = u.id
        WHERE ur.status = 'cooling_off'
          AND ur.cooling_off_ends_at <= NOW()
      `);

      for (const request of readyToUnlock.rows) {
        console.log(`🔓 Vault unlocking for: ${request.email}`);

        await query(`
          UPDATE unlock_requests
          SET status = 'approved',
              completed_at = NOW(),
              updated_at = NOW()
          WHERE id = $1
        `, [request.id]);

        await query(`
          UPDATE activity_log
          SET trigger_status = 'unlocked',
              unlock_completed_at = NOW(),
              updated_at = NOW()
          WHERE user_id = $1
        `, [request.user_id]);

        // Send unlock email to all nominees (NEW — was TODO)
        const nominees = await query(
          `SELECT * FROM nominees WHERE user_id = $1 AND verification_status = 'confirmed'`,
          [request.user_id]
        );

        for (const nominee of nominees.rows) {
          await sendVaultUnlockedEmail(nominee, { full_name: request.full_name });
        }
      }

      console.log('✅ Inactivity check complete');

    } catch (error) {
      console.error('❌ Inactivity checker error:', error.message);
    }
  });
};

module.exports = { startInactivityChecker };