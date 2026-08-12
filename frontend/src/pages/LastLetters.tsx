import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { vaultAPI } from '../api/client';
import { encryptData } from '../crypto/encrypt';

interface LastLettersProps {
  user: any;
  nominees: any[];
}

export default function LastLetters({ user, nominees }: LastLettersProps) {
  const [letters, setLetters] = useState<any[]>([]);
  const [showCompose, setShowCompose] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    nominee_name: '',
    subject: '',
    content: '',
    masterPassword: localStorage.getItem('master_password') || '',
  });

  useEffect(() => {
    loadLetters();
  }, []);

  const loadLetters = async () => {
    try {
      const res = await vaultAPI.getItems();
      const letterItems = res.data.items.filter((item: any) => item.item_type === 'note' && item.metadata?.is_letter);
      setLetters(letterItems);
    } catch (err) {
      console.error('Load letters error:', err);
    }
  };

  const handleSaveLetter = async () => {
    if (!form.nominee_name || !form.content || !form.masterPassword) {
      setMessage('❌ All fields required!');
      return;
    }
    setLoading(true);
    try {
      const letterContent = JSON.stringify({
        to: form.nominee_name,
        subject: form.subject || 'My Last Letter',
        content: form.content,
        written_at: new Date().toISOString(),
      });

      const encrypted = await encryptData(letterContent, form.masterPassword, user.email);

      await vaultAPI.addItem({
        item_type: 'note',
        item_name: `💌 Letter to ${form.nominee_name}`,
        encrypted_blob: encrypted,
        metadata: { is_letter: true, to: form.nominee_name, subject: form.subject },
      });

      setMessage('✅ Letter encrypted and saved!');
      setShowCompose(false);
      setForm({ ...form, nominee_name: '', subject: '', content: '' });
      loadLetters();
    } catch {
      setMessage('❌ Failed to save letter.');
    }
    setLoading(false);
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="mt-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-white font-mono font-bold tracking-wider">💌 LAST LETTERS</h3>
          <p className="text-xs text-gray-600 font-mono mt-1">Encrypted messages for your nominees</p>
        </div>
        <motion.button
          onClick={() => setShowCompose(!showCompose)}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          className="px-4 py-2 bg-pink-500/20 border border-pink-500/30 text-pink-400 rounded-xl font-bold text-sm font-mono tracking-wider hover:bg-pink-500/30 transition-all"
        >
          ✍️ COMPOSE
        </motion.button>
      </div>

      {/* Message */}
      {message && (
        <div className={`mb-4 p-3 rounded-xl border font-mono text-sm ${
          message.includes('❌') ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-green-500/10 border-green-500/30 text-green-400'
        }`}>
          {message}
        </div>
      )}

      {/* Compose Form */}
      <AnimatePresence>
        {showCompose && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-6 bg-gray-900/80 border border-pink-500/30 rounded-2xl backdrop-blur"
            style={{ boxShadow: '0 0 20px rgba(236,72,153,0.08)' }}
          >
            <h4 className="text-pink-400 font-mono font-bold mb-4">✍️ COMPOSE LAST LETTER</h4>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">To (Nominee Name)</label>
                <input
                  type="text"
                  placeholder="Ali Khan"
                  value={form.nominee_name}
                  onChange={(e) => setForm({ ...form, nominee_name: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-pink-500 font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Subject</label>
                <input
                  type="text"
                  placeholder="My last message to you..."
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-pink-500 font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Message</label>
                <textarea
                  placeholder="Write your message here... This will be encrypted and only readable after vault unlock."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  rows={6}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-pink-500 font-mono text-sm resize-none"
                />
              </div>
              <div>
                <label className="text-xs text-pink-400/70 uppercase tracking-widest font-mono">Master Password</label>
                <input
                  type="password"
                  placeholder="Your vault master password"
                  value={form.masterPassword}
                  onChange={(e) => setForm({ ...form, masterPassword: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-pink-500/30 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-pink-500 font-mono text-sm"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <motion.button
                onClick={handleSaveLetter} disabled={loading}
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="px-6 py-2.5 bg-pink-500 text-white rounded-xl font-bold font-mono tracking-wider disabled:opacity-50"
                style={{ boxShadow: '0 0 16px rgba(236,72,153,0.25)' }}
              >
                {loading ? '⟳ ENCRYPTING...' : '💌 ENCRYPT & SAVE'}
              </motion.button>
              <button onClick={() => setShowCompose(false)}
                className="px-6 py-2.5 bg-gray-800 text-gray-400 rounded-xl font-mono hover:bg-gray-700 transition-all">
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Letters List */}
      {letters.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-gray-800 rounded-2xl">
          <div className="text-3xl mb-2">💌</div>
          <p className="font-mono text-gray-600 text-sm">No letters composed yet</p>
          <p className="text-xs text-gray-700 mt-1 font-mono">Leave encrypted messages for your nominees</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {letters.map((letter, i) => (
            <motion.div
              key={letter.id}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="p-4 bg-gray-900/60 border border-pink-500/20 rounded-xl hover:border-pink-500/40 transition-all backdrop-blur"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">💌</span>
                <span className="font-mono text-white text-sm font-bold">{letter.item_name}</span>
              </div>
              {letter.metadata?.subject && (
                <p className="text-xs text-gray-500 font-mono">{letter.metadata.subject}</p>
              )}
              <div className="flex items-center gap-2 mt-3">
                <span className="text-xs text-pink-400 bg-pink-400/10 px-2 py-0.5 rounded-full font-mono">🔒 ENCRYPTED</span>
                <span className="text-xs text-gray-600 font-mono">{new Date(letter.created_at).toLocaleDateString()}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}