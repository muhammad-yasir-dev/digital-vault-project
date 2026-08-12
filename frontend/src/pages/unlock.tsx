import { useState, useEffect } from 'react';
import { nomineeAPI } from '../api/client';

export default function Unlock() {
  const [token, setToken] = useState('');
  const [shareInput, setShareInput] = useState('');
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Extract token from URL: e.g. http://localhost:5173/unlock?token=abc123
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token');
    if (t) {
      setToken(t);
      loadInfo(t);
    }
  }, []);

  const loadInfo = async (t: string) => {
    try {
      const res = await nomineeAPI.getUnlockInfo(t);
      setInfo(res.data);
    } catch (err: any) {
      setMessage(err.response?.data?.error || 'Invalid or expired link.');
    }
  };

  const handleSubmitShare = async () => {
    if (!shareInput.trim()) {
      setMessage('Please paste your key share.');
      return;
    }
    setLoading(true);
    try {
      const res = await nomineeAPI.submitShare({
        token,
        share_base64: shareInput.trim(),
      });
      setMessage(
        res.data.ready_to_unlock
          ? '✅ Threshold met! Vault has been reconstructed.'
          : `✅ Share submitted. ${res.data.shares_submitted}/${res.data.shares_required} shares collected.`
      );
      loadInfo(token);
      setShareInput('');
    } catch (err: any) {
      setMessage(err.response?.data?.error || '❌ Failed to submit share.');
    }
    setLoading(false);
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
        <p className="text-gray-400">Invalid link — no token provided.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-gray-900 border border-purple-500/30 rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-purple-400 font-mono mb-2 text-center">
          🔐 VAULT UNLOCK
        </h1>

        {info && (
          <p className="text-center text-gray-400 text-sm mb-6">
            Hello {info.nominee_name}, this concerns {info.owner_name}'s vault.
          </p>
        )}

        {message && (
          <div className="mb-4 p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-cyan-400 text-sm">
            {message}
          </div>
        )}

        {info?.reconstructed_secret ? (
          <div className="p-6 bg-green-500/10 border border-green-500/30 rounded-xl text-center">
            <p className="text-green-400 font-bold mb-2">🔓 Vault Unlocked</p>
            <p className="text-xs text-gray-400 mb-3">Reconstructed master password:</p>
            <code className="block break-all text-green-300 bg-gray-800 p-3 rounded-lg text-sm">
              {atob(info.reconstructed_secret)}
            </code>
            <p className="text-xs text-gray-500 mt-3">
              Use this password on the login page to access the vault contents.
            </p>
          </div>
        ) : (
          <div>
            <label className="text-xs text-gray-400 uppercase tracking-wider">
              Paste Your Key Share
            </label>
            <textarea
              placeholder="Paste the key share from your email..."
              value={shareInput}
              onChange={(e) => setShareInput(e.target.value)}
              rows={3}
              className="w-full mt-1 px-4 py-3 bg-gray-800 border border-purple-500/30 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 resize-none"
            />
            <button
              onClick={handleSubmitShare}
              disabled={loading}
              className="w-full mt-4 py-3 bg-purple-500 text-white rounded-lg font-bold hover:bg-purple-400 transition-all disabled:opacity-50"
            >
              {loading ? 'SUBMITTING...' : 'SUBMIT SHARE'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}