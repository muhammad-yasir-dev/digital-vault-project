import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

interface TwoFAProps {
  user: any;
}

export default function TwoFA({ user }: TwoFAProps) {
  const [status, setStatus] = useState<boolean>(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [token, setToken] = useState('');
  const [step, setStep] = useState<'idle' | 'setup' | 'verify'>('idle');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { Authorization: `Bearer ${localStorage.getItem('vault_token')}` },
  });

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const res = await api.get('/2fa/status');
      setStatus(res.data.enabled);
    } catch (err) {
      console.error('2FA status error:', err);
    }
  };

  const showMsg = (text: string, type: string = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const handleSetup = async () => {
    setLoading(true);
    try {
      const res = await api.post('/2fa/setup');
      setQrCode(res.data.qrCode);
      setSecret(res.data.secret);
      setStep('setup');
    } catch {
      showMsg('❌ Failed to setup 2FA.', 'error');
    }
    setLoading(false);
  };

  const handleVerify = async () => {
    if (!token || token.length !== 6) {
      showMsg('❌ Enter 6-digit code from Google Authenticator.', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.post('/2fa/verify', { token });
      showMsg('✅ 2FA enabled successfully!');
      setStatus(true);
      setStep('idle');
      setQrCode('');
      setToken('');
    } catch {
      showMsg('❌ Invalid code. Try again.', 'error');
    }
    setLoading(false);
  };

  const handleDisable = async () => {
    if (!token || token.length !== 6) {
      showMsg('❌ Enter 6-digit code to disable.', 'error');
      return;
    }
    if (!confirm('Are you sure you want to disable 2FA?')) return;
    setLoading(true);
    try {
      await api.post('/2fa/disable', { token });
      showMsg('✅ 2FA disabled.');
      setStatus(false);
      setToken('');
      setStep('idle');
    } catch {
      showMsg('❌ Invalid code.', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="mt-6 p-6 bg-gray-900/40 border border-blue-500/20 rounded-2xl backdrop-blur">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-blue-400 font-mono font-bold tracking-wider">📱 2FA AUTHENTICATION</h3>
          <p className="text-xs text-gray-600 font-mono mt-1">
            Google Authenticator extra security layer
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.div
            className={`w-2 h-2 rounded-full ${status ? 'bg-green-400' : 'bg-gray-600'}`}
            animate={{ opacity: status ? [1, 0.3, 1] : 1 }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className={`text-xs font-mono font-bold ${status ? 'text-green-400' : 'text-gray-500'}`}>
            {status ? 'ENABLED' : 'DISABLED'}
          </span>
        </div>
      </div>

      {/* Message */}
      <AnimatePresence>
        {message.text && (
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`mb-4 p-3 rounded-xl border font-mono text-sm ${
              message.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-green-500/10 border-green-500/30 text-green-400'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Not enabled */}
      {!status && step === 'idle' && (
        <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-xl border border-gray-700">
          <div>
            <p className="text-gray-400 font-mono text-sm">2FA adds an extra layer of security</p>
            <p className="text-gray-600 font-mono text-xs mt-1">Requires Google Authenticator app</p>
          </div>
          <motion.button
            onClick={handleSetup} disabled={loading}
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="px-4 py-2 bg-blue-500 text-white rounded-xl font-bold font-mono text-sm tracking-wider disabled:opacity-50"
            style={{ boxShadow: '0 0 12px rgba(59,130,246,0.3)' }}
          >
            {loading ? '⟳' : '⚡ ENABLE 2FA'}
          </motion.button>
        </div>
      )}

      {/* Setup step — show QR code */}
      {step === 'setup' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="p-4 bg-gray-800/30 rounded-xl border border-blue-500/20">
            <p className="text-blue-400 font-mono text-sm font-bold mb-3">
              📱 Step 1: Scan QR Code
            </p>
            <div className="flex flex-col md:flex-row gap-6 items-start">
              {qrCode && (
                <div className="p-3 bg-white rounded-xl">
                  <img src={qrCode} alt="QR Code" className="w-40 h-40" />
                </div>
              )}
              <div className="flex-1">
                <p className="text-gray-400 font-mono text-xs mb-3">
                  1. Open Google Authenticator app<br />
                  2. Tap "+" → "Scan QR Code"<br />
                  3. Scan the QR code on the left<br />
                  4. Enter the 6-digit code below
                </p>
                <div className="p-3 bg-gray-900/50 rounded-lg border border-gray-700">
                  <p className="text-xs text-gray-500 font-mono mb-1">Manual entry key:</p>
                  <p className="text-xs text-cyan-400 font-mono break-all">{secret}</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs text-blue-400/70 uppercase tracking-widest font-mono">
              Step 2: Enter 6-digit code from app
            </label>
            <div className="flex gap-3 mt-2">
              <input
                type="text"
                maxLength={6}
                placeholder="000000"
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
                className="flex-1 px-4 py-3 bg-gray-800/50 border border-blue-500/30 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 font-mono text-center text-xl tracking-widest"
              />
              <motion.button
                onClick={handleVerify} disabled={loading}
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="px-6 py-3 bg-blue-500 text-white rounded-xl font-bold font-mono tracking-wider disabled:opacity-50"
              >
                {loading ? '⟳' : 'VERIFY'}
              </motion.button>
              <button onClick={() => { setStep('idle'); setQrCode(''); setToken(''); }}
                className="px-4 py-3 bg-gray-800 text-gray-400 rounded-xl font-mono hover:bg-gray-700 transition-all">
                Cancel
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Enabled — show disable option */}
      {status && step === 'idle' && (
        <div className="p-4 bg-green-500/5 rounded-xl border border-green-500/20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-green-400">✅</span>
              <p className="text-green-400 font-mono text-sm font-bold">2FA is Active</p>
            </div>
            <button
              onClick={() => setStep('verify')}
              className="text-xs text-red-400/60 font-mono hover:text-red-400 transition-colors"
            >
              Disable
            </button>
          </div>
          <p className="text-gray-500 font-mono text-xs">
            Your account is protected with Google Authenticator
          </p>
        </div>
      )}

      {/* Disable step */}
      {status && step === 'verify' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <label className="text-xs text-red-400/70 uppercase tracking-widest font-mono">
            Enter 6-digit code to disable 2FA
          </label>
          <div className="flex gap-3 mt-2">
            <input
              type="text"
              maxLength={6}
              placeholder="000000"
              value={token}
              onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
              className="flex-1 px-4 py-3 bg-gray-800/50 border border-red-500/30 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-red-500 font-mono text-center text-xl tracking-widest"
            />
            <motion.button
              onClick={handleDisable} disabled={loading}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="px-6 py-3 bg-red-500 text-white rounded-xl font-bold font-mono tracking-wider disabled:opacity-50"
            >
              {loading ? '⟳' : 'DISABLE'}
            </motion.button>
            <button onClick={() => { setStep('idle'); setToken(''); }}
              className="px-4 py-3 bg-gray-800 text-gray-400 rounded-xl font-mono hover:bg-gray-700 transition-all">
              Cancel
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}