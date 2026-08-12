const nodemailer = require('nodemailer');

// ══════════════════════════════════════
// EMAIL TRANSPORTER
// ══════════════════════════════════════
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify connection
transporter.verify((error) => {
  if (error) {
    console.error('❌ Email service error:', error.message);
  } else {
    console.log('✅ Email service ready!');
  }
});

// ══════════════════════════════════════
// WARNING EMAIL — User inactive 150 days
// ══════════════════════════════════════
const sendWarningEmail = async (userEmail, userName, daysRemaining) => {
  try {
    await transporter.sendMail({
      from: `"Digital Vault" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: '⚠️ Digital Vault — Inactivity Warning',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 12px; border: 1px solid #00d4ff33;">
          <h1 style="color: #00d4ff; font-size: 24px; text-align: center; letter-spacing: 4px;">DIGITAL VAULT</h1>
          <div style="background: #ff6b0020; border: 1px solid #ff6b00; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #ff6b00; margin: 0;">⚠️ Inactivity Warning</h2>
          </div>
          <p style="color: #aaaaaa;">Hello <strong style="color: #ffffff;">${userName}</strong>,</p>
          <p style="color: #aaaaaa;">You have not logged into your Digital Vault for a long time.</p>
          <div style="background: #111111; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
            <p style="color: #aaaaaa; margin: 0;">Days remaining before vault trigger:</p>
            <h1 style="color: #ff6b00; font-size: 48px; margin: 10px 0;">${daysRemaining}</h1>
            <p style="color: #aaaaaa; margin: 0;">days</p>
          </div>
          <p style="color: #aaaaaa;">If you do not log in within <strong style="color: #ffffff;">${daysRemaining} days</strong>, your nominees will be notified to confirm your status.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="http://localhost:5173" style="background: #00d4ff; color: #000000; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">LOGIN NOW — RESET TIMER</a>
          </div>
          <p style="color: #555555; font-size: 12px; text-align: center;">Digital Vault — Secure Digital Inheritance System</p>
        </div>
      `,
    });
    console.log(`✅ Warning email sent to ${userEmail}`);
    return true;
  } catch (error) {
    console.error(`❌ Warning email failed: ${error.message}`);
    return false;
  }
};

// ══════════════════════════════════════
// NOMINEE NOTIFICATION — Confirm death
// ══════════════════════════════════════
const sendNomineeConfirmationEmail = async (nominee, vaultOwner, confirmationToken) => {
  const confirmUrl = `http://localhost:5000/api/nominees/confirm-death/${confirmationToken}`;

  try {
    await transporter.sendMail({
      from: `"Digital Vault" <${process.env.EMAIL_USER}>`,
      to: nominee.email,
      subject: `🔐 Digital Vault — Action Required for ${vaultOwner.full_name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 12px; border: 1px solid #00d4ff33;">
          <h1 style="color: #00d4ff; font-size: 24px; text-align: center; letter-spacing: 4px;">DIGITAL VAULT</h1>
          <div style="background: #bf5af220; border: 1px solid #bf5af2; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #bf5af2; margin: 0;">🔔 Nominee Action Required</h2>
          </div>
          <p style="color: #aaaaaa;">Hello <strong style="color: #ffffff;">${nominee.full_name}</strong>,</p>
          <p style="color: #aaaaaa;">You are listed as a nominee for <strong style="color: #ffffff;">${vaultOwner.full_name}</strong>'s Digital Vault.</p>
          <p style="color: #aaaaaa;">Their vault has been inactive for <strong style="color: #ff6b00;">6 months</strong>. As a trusted nominee, we need you to confirm their status.</p>
          <div style="background: #111111; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="color: #aaaaaa; margin: 0 0 10px 0;"><strong>What happens next:</strong></p>
            <p style="color: #aaaaaa; margin: 5px 0;">• If 2 of 3 nominees confirm, the vault unlock process begins</p>
            <p style="color: #aaaaaa; margin: 5px 0;">• There is a 7-day cooling-off period before the vault unlocks</p>
            <p style="color: #aaaaaa; margin: 5px 0;">• You will need your key share to decrypt the vault contents</p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${confirmUrl}" style="background: #bf5af2; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">CONFIRM STATUS</a>
          </div>
          <p style="color: #555555; font-size: 12px;">If you believe this is an error, please ignore this email. The vault owner can cancel this by logging in.</p>
          <p style="color: #555555; font-size: 12px; text-align: center;">Digital Vault — Secure Digital Inheritance System</p>
        </div>
      `,
    });
    console.log(`✅ Nominee email sent to ${nominee.email}`);
    return true;
  } catch (error) {
    console.error(`❌ Nominee email failed: ${error.message}`);
    return false;
  }
};

// ══════════════════════════════════════
// VAULT UNLOCKED EMAIL — Final notification
// ══════════════════════════════════════
const sendVaultUnlockedEmail = async (nominee, vaultOwner) => {
  try {
    await transporter.sendMail({
      from: `"Digital Vault" <${process.env.EMAIL_USER}>`,
      to: nominee.email,
      subject: `🔓 Digital Vault — Vault is Now Unlocked`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 12px; border: 1px solid #00d4ff33;">
          <h1 style="color: #00d4ff; font-size: 24px; text-align: center; letter-spacing: 4px;">DIGITAL VAULT</h1>
          <div style="background: #00ff8820; border: 1px solid #00ff88; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #00ff88; margin: 0;">🔓 Vault Unlocked</h2>
          </div>
          <p style="color: #aaaaaa;">Hello <strong style="color: #ffffff;">${nominee.full_name}</strong>,</p>
          <p style="color: #aaaaaa;">The Digital Vault of <strong style="color: #ffffff;">${vaultOwner.full_name}</strong> has been unlocked.</p>
          <p style="color: #aaaaaa;">To access the vault contents, you will need to submit your key share along with another nominee.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="http://localhost:5173/unlock" style="background: #00ff88; color: #000000; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">ACCESS VAULT</a>
          </div>
          <p style="color: #555555; font-size: 12px; text-align: center;">Digital Vault — Secure Digital Inheritance System</p>
        </div>
      `,
    });
    console.log(`✅ Vault unlocked email sent to ${nominee.email}`);
    return true;
  } catch (error) {
    console.error(`❌ Vault unlocked email failed: ${error.message}`);
    return false;
  }
};

// ══════════════════════════════════════
// CHECKIN REMINDER EMAIL
// ══════════════════════════════════════
const sendCheckinReminderEmail = async (userEmail, userName) => {
  try {
    await transporter.sendMail({
      from: `"Digital Vault" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: '🔐 Digital Vault — Monthly Check-in Reminder',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 12px; border: 1px solid #00d4ff33;">
          <h1 style="color: #00d4ff; font-size: 24px; text-align: center; letter-spacing: 4px;">DIGITAL VAULT</h1>
          <p style="color: #aaaaaa;">Hello <strong style="color: #ffffff;">${userName}</strong>,</p>
          <p style="color: #aaaaaa;">This is your monthly reminder to check in to your Digital Vault and reset your inactivity timer.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="http://localhost:5173" style="background: #00d4ff; color: #000000; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">CHECK IN NOW</a>
          </div>
          <p style="color: #555555; font-size: 12px; text-align: center;">Digital Vault — Secure Digital Inheritance System</p>
        </div>
      `,
    });
    console.log(`✅ Reminder email sent to ${userEmail}`);
    return true;
  } catch (error) {
    console.error(`❌ Reminder email failed: ${error.message}`);
    return false;
  }
};

// ══════════════════════════════════════
// SHARE DELIVERY EMAIL — sent once at vault finalization
// Contains the nominee's actual Shamir share — server deletes its copy after sending
// ══════════════════════════════════════
const sendShareEmail = async (nominee, vaultOwner, shareBase64) => {
  try {
    await transporter.sendMail({
      from: `"Digital Vault" <${process.env.EMAIL_USER}>`,
      to: nominee.email,
      subject: `🔑 Digital Vault — Your Secure Key Share for ${vaultOwner.full_name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 12px; border: 1px solid #00d4ff33;">
          <h1 style="color: #00d4ff; font-size: 24px; text-align: center; letter-spacing: 4px;">DIGITAL VAULT</h1>
          <div style="background: #bf5af220; border: 1px solid #bf5af2; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #bf5af2; margin: 0;">🔑 Your Key Share</h2>
          </div>
          <p style="color: #aaaaaa;">Hello <strong style="color: #ffffff;">${nominee.full_name}</strong>,</p>
          <p style="color: #aaaaaa;"><strong style="color: #ffffff;">${vaultOwner.full_name}</strong> has designated you as a trusted nominee for their Digital Vault.</p>
          <p style="color: #ff6b00;"><strong>IMPORTANT: Save this share somewhere safe. We do not keep a copy.</strong></p>
          <div style="background: #111111; border-radius: 8px; padding: 20px; margin: 20px 0; word-break: break-all;">
            <p style="color: #aaaaaa; margin: 0 0 10px 0; font-size: 12px;">YOUR KEY SHARE:</p>
            <code style="color: #00ff88; font-size: 13px;">${shareBase64}</code>
          </div>
          <p style="color: #aaaaaa;">If the vault is ever unlocked (after inactivity + nominee confirmation), you will be asked to paste this exact share back into the site to help reconstruct access.</p>
          <p style="color: #555555; font-size: 12px;">Do not share this with anyone else. Anyone with enough shares can access the vault.</p>
          <p style="color: #555555; font-size: 12px; text-align: center;">Digital Vault — Secure Digital Inheritance System</p>
        </div>
      `,
    });
    console.log(`✅ Share email sent to ${nominee.email}`);
    return true;
  } catch (error) {
    console.error(`❌ Share email failed: ${error.message}`);
    return false;
  }
};

module.exports = {
  sendWarningEmail,
  sendNomineeConfirmationEmail,
  sendVaultUnlockedEmail,
  sendCheckinReminderEmail,
  sendShareEmail,
};