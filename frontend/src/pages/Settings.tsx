import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import TwoFA from '../components/TwoFA';

interface SettingsProps {
  user: any;
  onLogout: () => void;
}

export default function Settings({ user, onLogout }: SettingsProps) {
  const [activeSection, setActiveSection] = useState('security');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    newPass: '',
    confirm: '',
  });

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { Authorization: `Bearer ${localStorage.getItem('vault_token')}` },
  });

  const showMsg = (text: string, type: string = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const handleChangePassword = async () => {
    if (!passwords.current || !passwords.newPass || !passwords.confirm) {
      showMsg('❌ All fields required.', 'error');
      return;
    }
    if (passwords.newPass !== passwords.confirm) {
      showMsg('❌ New passwords do not match.', 'error');
      return;
    }
    if (passwords.newPass.length < 8) {
      showMsg('❌ Password must be at least 8 characters.', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put('/auth/change-password', {
        current_password: passwords.current,
        new_password: passwords.newPass,
      });
      showMsg('✅ Password changed successfully!');
      setPasswords({ current: '', newPass: '', confirm: '' });
    } catch (err: any) {
      showMsg(err.response?.data?.error || '❌ Failed.', 'error');
    }
    setLoading(false);
  };

  const sections = [
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'account', label: 'Account', icon: '👤' },
    { id: 'about', label: 'About', icon: 'ℹ️' },
  ];

  return (
    <div className="mt-6">
      {/* Section tabs */}
      <div className="flex gap-2 mb-6">
        {sections.map((s) => (
          <motion.button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`px-4 py-2 rounded-xl font-mono text-sm transition-all ${
              activeSection === s.id
                ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-400'
                : 'bg-gray-800/50 border border-gray-700 text-gray-500 hover:text-white'
            }`}
          >
            {s.icon} {s.label}
          </motion.button>
        ))}
      </div>

      {/* Message */}
      <AnimatePresence>
        {message.text && (
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`mb-4 p-3 rounded-xl border font-mono text-sm ${
              message.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-400'
                : 'bg-green-500/10 border-green-500/30 text-green-400'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Security Section */}
      {activeSection === 'security' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">

          {/* Change Password */}
          <div className="p-6 bg-gray-900/60 border border-gray-800 rounded-2xl backdrop-blur">
            <h3 className="text-white font-mono font-bold tracking-wider mb-4">🔑 CHANGE PASSWORD</h3>
            <div className="space-y-3">
              {[
                { label: 'Current Password', key: 'current', placeholder: 'Current password' },
                { label: 'New Password', key: 'newPass', placeholder: 'Min 8 characters' },
                { label: 'Confirm New Password', key: 'confirm', placeholder: 'Repeat new password' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">{field.label}</label>
                  <input
                    type="password"
                    placeholder={field.placeholder}
                    value={(passwords as any)[field.key]}
                    onChange={(e) => setPasswords({ ...passwords, [field.key]: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-sm"
                  />
                </div>
              ))}
            </div>
            <motion.button
              onClick={handleChangePassword} disabled={loading}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="mt-4 px-6 py-2.5 bg-cyan-500 text-gray-900 rounded-xl font-bold font-mono tracking-wider disabled:opacity-50"
            >
              {loading ? '⟳ UPDATING...' : '🔑 UPDATE PASSWORD'}
            </motion.button>
          </div>

          {/* 2FA */}
          <TwoFA user={user} />
        </motion.div>
      )}

      {/* Account Section */}
      {activeSection === 'account' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="p-6 bg-gray-900/60 border border-gray-800 rounded-2xl backdrop-blur">
            <h3 className="text-white font-mono font-bold tracking-wider mb-4">👤 ACCOUNT INFO</h3>
            <div className="space-y-4">
              {[
                { label: 'Full Name', value: user.full_name },
                { label: 'Email', value: user.email },
                { label: 'Account Status', value: 'ACTIVE' },
                { label: 'Member Since', value: new Date(user.created_at || Date.now()).toLocaleDateString() },
              ].map((info) => (
                <div key={info.label} className="flex justify-between items-center p-3 bg-gray-800/30 rounded-xl">
                  <span className="text-gray-500 font-mono text-xs uppercase tracking-wider">{info.label}</span>
                  <span className="text-white font-mono text-sm">{info.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800">
              <h4 className="text-red-400 font-mono text-sm font-bold mb-3">⚠️ DANGER ZONE</h4>
              <motion.button
                onClick={onLogout}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-6 py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl font-bold font-mono tracking-wider hover:bg-red-500/20 transition-all"
              >
                🚪 LOGOUT
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* About Section */}
      {activeSection === 'about' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="p-6 bg-gray-900/60 border border-gray-800 rounded-2xl backdrop-blur">
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">🔐</div>
              <h2 className="text-2xl font-bold font-mono text-cyan-400 tracking-widest">DIGITAL VAULT</h2>
              <p className="text-gray-500 font-mono text-xs mt-1 tracking-wider">SECURE DIGITAL INHERITANCE SYSTEM</p>
              <p className="text-gray-600 font-mono text-xs mt-1">Version 2.0.0</p>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Encryption', value: 'AES-256 Client-Side' },
                { label: 'Key Splitting', value: 'Shamir Secret Sharing' },
                { label: 'Backend', value: 'Node.js + Express' },
                { label: 'Frontend', value: 'React + TypeScript' },
                { label: 'Crypto Service', value: 'Rust' },
                { label: 'Database', value: 'PostgreSQL' },
                { label: 'Developer', value: 'Muhammad Yasir — NexTech Labs' },
                { label: 'Location', value: 'Karachi, Pakistan' },
              ].map((item) => (
                <div key={item.label} className="flex justify-between items-center p-3 bg-gray-800/30 rounded-xl">
                  <span className="text-gray-500 font-mono text-xs uppercase tracking-wider">{item.label}</span>
                  <span className="text-cyan-400 font-mono text-xs">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}