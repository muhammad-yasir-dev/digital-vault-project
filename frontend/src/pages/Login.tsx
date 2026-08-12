import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { authAPI } from '../api/client';
import VaultLock from '../components/VaultLock';

interface LoginProps {
  onLogin: (token: string, user: any) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bootSequence, setBootSequence] = useState(true);
  const [bootText, setBootText] = useState('');
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    masterPassword: '',
  });

  const bootLines = [
    'INITIALIZING JAVRIUS VAULT SYSTEM...',
    'LOADING ENCRYPTION MODULES...',
    'AES-256 ENCRYPTION: READY',
    'SHAMIR SECRET SHARING: ONLINE',
    'ZERO-KNOWLEDGE PROOF: ACTIVE',
    'ALL SYSTEMS OPERATIONAL',
    'WELCOME TO DIGITAL VAULT',
  ];

  useEffect(() => {
    let lineIndex = 0;
    let charIndex = 0;
    let currentText = '';

    const interval = setInterval(() => {
      if (lineIndex >= bootLines.length) {
        clearInterval(interval);
        setTimeout(() => setBootSequence(false), 500);
        return;
      }
      const currentLine = bootLines[lineIndex];
      if (charIndex < currentLine.length) {
        currentText += currentLine[charIndex];
        charIndex++;
        setBootText(currentText + '█');
      } else {
        currentText += '\n';
        lineIndex++;
        charIndex = 0;
        setBootText(currentText);
      }
    }, 25);

    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      if (isSignup) {
        if (!form.full_name || !form.email || !form.password || !form.masterPassword) {
          setError('All fields are required.');
          setLoading(false);
          return;
        }
        const res = await authAPI.signup({
          email: form.email,
          password: form.password,
          full_name: form.full_name,
        });
        localStorage.setItem('vault_token', res.data.token);
        localStorage.setItem('vault_user', JSON.stringify(res.data.user));
        localStorage.setItem('master_password', form.masterPassword);
        onLogin(res.data.token, res.data.user);
      } else {
        if (!form.email || !form.password || !form.masterPassword) {
          setError('All fields are required.');
          setLoading(false);
          return;
        }
        const res = await authAPI.login({
          email: form.email,
          password: form.password,
        });
        localStorage.setItem('vault_token', res.data.token);
        localStorage.setItem('vault_user', JSON.stringify(res.data.user));
        localStorage.setItem('master_password', form.masterPassword);
        onLogin(res.data.token, res.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong.');
    }
    setLoading(false);
  };

  if (bootSequence) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-8">
        <div className="max-w-2xl w-full">
          <motion.div
            className="h-px bg-cyan-400 w-full mb-8"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          <pre className="font-mono text-cyan-400 text-sm leading-relaxed whitespace-pre-wrap">
            {bootText}
          </pre>
          <motion.div
            className="h-px bg-cyan-400 w-full mt-8"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px]" />
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-cyan-500/5 blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-blue-500/5 blur-3xl"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 5, repeat: Infinity }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-md z-10"
      >
        <div className="text-center mb-8">
          <div className="mb-4">
            <VaultLock isUnlocking={loading} />
          </div>
          <motion.h1
            className="text-3xl font-bold text-cyan-400 tracking-widest font-mono"
            animate={{ textShadow: ['0 0 10px rgba(0,212,255,0.5)', '0 0 30px rgba(0,212,255,0.8)', '0 0 10px rgba(0,212,255,0.5)'] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            DIGITAL VAULT
          </motion.h1>
          <p className="text-gray-500 text-xs mt-1 tracking-widest font-mono">
            SECURE DIGITAL INHERITANCE SYSTEM v2.0
          </p>
          <div className="flex justify-center gap-4 mt-3">
            {['AES-256', 'ZERO-KNOWLEDGE', 'SHAMIR-SSS'].map((label) => (
              <div key={label} className="flex items-center gap-1">
                <motion.div
                  className="w-1.5 h-1.5 rounded-full bg-green-400"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span className="text-xs text-gray-600 font-mono">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <motion.div
          className="relative bg-gray-900/80 backdrop-blur-xl border border-cyan-500/20 rounded-2xl p-8 shadow-2xl"
          style={{ boxShadow: '0 0 40px rgba(0,212,255,0.1), inset 0 1px 0 rgba(0,212,255,0.1)' }}
        >
          <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-cyan-500/50 rounded-tl-2xl" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-cyan-500/50 rounded-tr-2xl" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-cyan-500/50 rounded-bl-2xl" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-cyan-500/50 rounded-br-2xl" />

          <div className="flex mb-6 bg-gray-800/50 rounded-lg p-1 border border-gray-700/50">
            {['LOGIN', 'SIGN UP'].map((tab, i) => (
              <button
                key={tab}
                onClick={() => { setIsSignup(i === 1); setError(''); }}
                className={`flex-1 py-2 rounded-md text-sm font-mono font-bold transition-all tracking-wider ${
                  (i === 0 && !isSignup) || (i === 1 && isSignup)
                    ? 'bg-cyan-500 text-gray-900 shadow-lg shadow-cyan-500/25'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm font-mono"
              >
                ⚠️ {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-4">
            {isSignup && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                <label className="text-xs text-cyan-500/70 tracking-widest uppercase font-mono">Full Name</label>
                <input
                  type="text"
                  placeholder="Muhammad Yasir"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 transition-colors font-mono text-sm"
                />
              </motion.div>
            )}
            <div>
              <label className="text-xs text-cyan-500/70 tracking-widest uppercase font-mono">Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 transition-colors font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-cyan-500/70 tracking-widest uppercase font-mono">Account Password</label>
              <input
                type="password"
                placeholder="Min 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 transition-colors font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-cyan-500/70 tracking-widest uppercase font-mono">
                Master Password <span className="text-yellow-500">(encrypts vault)</span>
              </label>
              <input
                type="password"
                placeholder="Never stored — remember this!"
                value={form.masterPassword}
                onChange={(e) => setForm({ ...form, masterPassword: e.target.value })}
                className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-cyan-500/30 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 transition-colors font-mono text-sm"
              />
              <p className="text-xs text-yellow-500/60 mt-1 font-mono">
                ⚠ If forgotten — vault data is permanently unrecoverable
              </p>
            </div>
          </div>

          <motion.button
            onClick={handleSubmit}
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full mt-6 py-3 bg-cyan-500 hover:bg-cyan-400 disabled:bg-cyan-500/30 text-gray-900 font-bold rounded-lg transition-all tracking-widest font-mono"
            style={{ boxShadow: '0 0 20px rgba(0,212,255,0.3)' }}
          >
            {loading ? '⟳ PROCESSING...' : isSignup ? '⚡ CREATE VAULT' : '🔓 UNLOCK VAULT'}
          </motion.button>
        </motion.div>

        <p className="text-center text-gray-600 text-xs mt-4 font-mono tracking-wider">
          ZERO-KNOWLEDGE ENCRYPTION — YOUR DATA IS YOURS ALONE
        </p>
      </motion.div>
    </div>
  );
}
