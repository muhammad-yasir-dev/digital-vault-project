import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { vaultAPI, activityAPI, nomineeAPI } from '../api/client';
import { encryptData } from '../crypto/encrypt';
import ParticlesBackground from '../components/ParticlesBackground';
import LastLetters from './LastLetters';
import CryptoTracker from '../components/CryptoTracker';
import TwoFA from '../components/TwoFA';
import Settings from './Settings';
import FileUpload from '../components/FileUpload';
import VideoMessages from '../components/VideoMessages';
import LanguageSwitcher from '../components/LanguageSwitcher';

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

interface VaultItem {
  id: string;
  item_type: string;
  item_name: string;
  metadata: any;
  created_at: string;
}

interface Nominee {
  id: string;
  full_name: string;
  email: string;
  relationship: string;
  verification_status: string;
}

const ITEM_ICONS: any = {
  password: '🔑',
  file: '📄',
  crypto_key: '₿',
  social_account: '👤',
  note: '📝',
};

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'vault' | 'nominees' | 'activity' | 'settings'>('vault');
  const [items, setItems] = useState<VaultItem[]>([]);
  const [nominees, setNominees] = useState<Nominee[]>([]);
  const [activityStatus, setActivityStatus] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showAddNominee, setShowAddNominee] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [auditLog, setAuditLog] = useState<any[]>([]);

  const [itemForm, setItemForm] = useState({
    item_type: 'password',
    item_name: '',
    content: '',
    masterPassword: localStorage.getItem('master_password') || '',
  });

  const [nomineeForm, setNomineeForm] = useState({
    full_name: '',
    email: '',
    relationship: '',
  });

  useEffect(() => {
    loadData();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async () => {
    try {
      const [itemsRes, nomineesRes, activityRes, statsRes] = await Promise.all([
        vaultAPI.getItems(),
        nomineeAPI.getNominees(),
        activityAPI.getStatus(),
        vaultAPI.getStats(),
      ]);
      setItems(itemsRes.data.items);
      setNominees(nomineesRes.data.nominees);
      setActivityStatus(activityRes.data);
      setStats(statsRes.data.stats);

      // Build local audit log
      const log = itemsRes.data.items.map((item: VaultItem) => ({
        action: 'ITEM ADDED',
        detail: item.item_name,
        time: item.created_at,
        icon: ITEM_ICONS[item.item_type] || '📦',
      }));
      setAuditLog(log.slice(0, 10));
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const showMsg = (text: string, type: string = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const handleAddItem = async () => {
    if (!itemForm.item_name || !itemForm.content || !itemForm.masterPassword) {
      showMsg('All fields required!', 'error');
      return;
    }
    setLoading(true);
    try {
      const encrypted = await encryptData(itemForm.content, itemForm.masterPassword, user.email);
      await vaultAPI.addItem({
        item_type: itemForm.item_type,
        item_name: itemForm.item_name,
        encrypted_blob: encrypted,
      });
      showMsg('✅ Item encrypted and saved!');
      setShowAddItem(false);
      setItemForm({ ...itemForm, item_name: '', content: '' });
      loadData();
    } catch {
      showMsg('❌ Failed to add item.', 'error');
    }
    setLoading(false);
  };

  const handleAddNominee = async () => {
    if (!nomineeForm.full_name || !nomineeForm.email) {
      showMsg('Name and email required!', 'error');
      return;
    }
    setLoading(true);
    try {
      await nomineeAPI.addNominee(nomineeForm);
      showMsg('✅ Nominee added!');
      setShowAddNominee(false);
      setNomineeForm({ full_name: '', email: '', relationship: '' });
      loadData();
    } catch (err: any) {
      showMsg(err.response?.data?.error || '❌ Failed.', 'error');
    }
    setLoading(false);
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Delete this item?')) return;
    try {
      await vaultAPI.deleteItem(id);
      showMsg('✅ Item deleted.');
      loadData();
    } catch { showMsg('❌ Failed.', 'error'); }
  };

  const handleDeleteNominee = async (id: string) => {
    if (!confirm('Remove nominee?')) return;
    try {
      await nomineeAPI.deleteNominee(id);
      showMsg('✅ Nominee removed.');
      loadData();
    } catch { showMsg('❌ Failed.', 'error'); }
  };

  const handleCheckIn = async () => {
    try {
      await activityAPI.checkIn();
      showMsg('✅ Timer reset to 180 days!');
      loadData();
    } catch { showMsg('❌ Check-in failed.', 'error'); }
  };

  // Filter items
  const filteredItems = items.filter(item => {
    const matchSearch = item.item_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.item_type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchType = filterType === 'all' || item.item_type === filterType;
    return matchSearch && matchType;
  });

  const inactivityPercent = activityStatus
    ? Math.min(100, (activityStatus.inactivity_days / 180) * 100)
    : 0;

  const tabs = [
    { id: 'vault', label: 'VAULT', icon: '🔐' },
    { id: 'nominees', label: 'NOMINEES', icon: '👥' },
    { id: 'activity', label: 'ACTIVITY', icon: '⏱️' },
    { id: 'settings', label: 'SETTINGS', icon: '⚙️' },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white relative overflow-hidden">
      <ParticlesBackground />

      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]" />
        <motion.div
          className="absolute top-0 left-1/2 w-[600px] h-[300px] -translate-x-1/2 rounded-full bg-cyan-500/5 blur-3xl"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-cyan-500/20 bg-gray-900/60 backdrop-blur-xl px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <motion.div
                className="w-10 h-10 rounded-full border border-cyan-500/40"
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-lg">🔐</div>
            </div>
            <div>
              <h1 className="text-lg font-bold font-mono tracking-widest" style={{ color: '#00d4ff', textShadow: '0 0 20px rgba(0,212,255,0.5)' }}>
                DIGITAL VAULT
              </h1>
              <div className="flex items-center gap-2">
                <motion.div className="w-1.5 h-1.5 rounded-full bg-green-400" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
                <span className="text-xs text-gray-500 font-mono">ONLINE — {user.full_name}</span>
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8">
            {[
              { label: 'ITEMS', value: stats?.total_items || 0, color: 'text-cyan-400' },
              { label: 'NOMINEES', value: `${nominees.length}/3`, color: 'text-purple-400' },
              { label: 'STATUS', value: activityStatus?.status?.toUpperCase() || '...', color: activityStatus?.is_at_risk ? 'text-red-400' : 'text-green-400' },
              { label: 'DAYS LEFT', value: activityStatus?.days_remaining || '...', color: activityStatus?.is_at_risk ? 'text-red-400' : 'text-cyan-400' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className={`text-lg font-bold font-mono ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-gray-600 font-mono tracking-wider">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <div className="text-cyan-400 font-mono text-sm">{currentTime.toLocaleTimeString('en-US', { hour12: false })}</div>
              <div className="text-gray-600 font-mono text-xs">{currentTime.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()}</div>
            </div>
            <motion.button onClick={onLogout} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg hover:bg-red-500/20 transition-all text-sm font-mono tracking-wider">
              <LanguageSwitcher />
              LOGOUT
            </motion.button>
          </div>
        </div>
      </header>
      <VideoMessages user={user} nominees={nominees} />

      {/* Toast message */}
      <AnimatePresence>
        {message.text && (
          <motion.div
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl border font-mono text-sm ${
              message.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-green-500/10 border-green-500/30 text-green-400'
            }`}
            style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-6 pb-12">

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {tabs.map((tab) => (
            <motion.button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className={`px-6 py-2.5 rounded-xl font-mono text-sm font-bold tracking-wider transition-all ${
                activeTab === tab.id ? 'bg-cyan-500 text-gray-900' : 'bg-gray-900/60 text-gray-400 border border-gray-800 hover:border-cyan-500/30 hover:text-white'
              }`}
              style={activeTab === tab.id ? { boxShadow: '0 0 20px rgba(0,212,255,0.3)' } : {}}>
              {tab.icon} {tab.label}
            </motion.button>
          ))}
        </div>

        {/* ── VAULT TAB ── */}
        {activeTab === 'vault' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>

            {/* Stats row */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
              {[
                { label: 'Passwords', value: stats?.passwords || 0, icon: '🔑' },
                { label: 'Crypto Keys', value: stats?.crypto_keys || 0, icon: '₿' },
                { label: 'Files', value: stats?.files || 0, icon: '📄' },
                { label: 'Socials', value: stats?.social_accounts || 0, icon: '👤' },
                { label: 'Notes', value: stats?.notes || 0, icon: '📝' },
              ].map((s) => (
                <motion.div key={s.label} whileHover={{ scale: 1.03 }}
                  className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 text-center backdrop-blur cursor-pointer hover:border-cyan-500/30 transition-all"
                  onClick={() => setFilterType(filterType === s.label.toLowerCase().replace(' ', '_') ? 'all' : s.label.toLowerCase().replace(' ', '_'))}
                  style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)' }}>
                  <div className="text-2xl mb-1">{s.icon}</div>
                  <div className="text-xl font-bold font-mono text-white">{s.value}</div>
                  <div className="text-xs text-gray-600 font-mono">{s.label.toUpperCase()}</div>
                </motion.div>
              ))}
            </div>

            {/* Search + Filter + Add */}
            <div className="flex flex-wrap justify-between items-center mb-4 gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold font-mono text-white tracking-wider">VAULT ITEMS</h2>
                {searchQuery && (
                  <span className="text-xs text-cyan-400 font-mono bg-cyan-500/10 px-2 py-1 rounded-full">
                    {filteredItems.length} results
                  </span>
                )}
              </div>
              <div className="flex gap-3 items-center flex-wrap">
                {/* Filter dropdown */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-xl text-gray-400 font-mono text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value="all">All Types</option>
                  <option value="password">Passwords</option>
                  <option value="crypto_key">Crypto Keys</option>
                  <option value="file">Files</option>
                  <option value="social_account">Socials</option>
                  <option value="note">Notes</option>
                </select>
                {/* Search */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="🔍 Search vault..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-sm w-48"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">✕</button>
                  )}
                </div>
                <motion.button onClick={() => setShowAddItem(!showAddItem)}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  className="px-5 py-2 bg-cyan-500 text-gray-900 rounded-xl font-bold text-sm font-mono tracking-wider"
                  style={{ boxShadow: '0 0 16px rgba(0,212,255,0.3)' }}>
                  + ADD ITEM
                </motion.button>
              </div>
            </div>

            {/* Add Item Form */}
            <AnimatePresence>
              {/* File Upload */}
                <FileUpload user={user} onUploadSuccess={loadData} />
              {showAddItem && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="mb-6 p-6 bg-gray-900/80 border border-cyan-500/30 rounded-2xl backdrop-blur relative"
                  style={{ boxShadow: '0 0 30px rgba(0,212,255,0.08)' }}>
                  <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-cyan-500/50 rounded-tl-2xl" />
                  <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-cyan-500/50 rounded-tr-2xl" />
                  <h3 className="text-cyan-400 font-mono font-bold mb-4 tracking-wider">⚡ NEW VAULT ITEM</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Type</label>
                      <select value={itemForm.item_type} onChange={(e) => setItemForm({ ...itemForm, item_type: e.target.value })}
                        className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-cyan-500 font-mono text-sm">
                        <option value="password">🔑 Password</option>
                        <option value="crypto_key">₿ Crypto Key / Seed Phrase</option>
                        <option value="file">📄 File / Document</option>
                        <option value="social_account">👤 Social Account</option>
                        <option value="note">📝 Note</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Name</label>
                      <input type="text" placeholder="e.g. Gmail Password" value={itemForm.item_name}
                        onChange={(e) => setItemForm({ ...itemForm, item_name: e.target.value })}
                        className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-sm" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Content (will be AES-256 encrypted)</label>
                      <textarea placeholder="Enter password, seed phrase, or any sensitive data..."
                        value={itemForm.content} onChange={(e) => setItemForm({ ...itemForm, content: e.target.value })}
                        rows={3} className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-sm resize-none" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-cyan-500/70 uppercase tracking-widest font-mono">Master Password</label>
                      <input type="password" placeholder="Your vault master password" value={itemForm.masterPassword}
                        onChange={(e) => setItemForm({ ...itemForm, masterPassword: e.target.value })}
                        className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-cyan-500/30 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-sm" />
                    </div>
                  </div>
                  <div className="flex gap-3 mt-4">
                    <motion.button onClick={handleAddItem} disabled={loading} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      className="px-6 py-2.5 bg-cyan-500 text-gray-900 rounded-xl font-bold font-mono tracking-wider disabled:opacity-50"
                      style={{ boxShadow: '0 0 16px rgba(0,212,255,0.25)' }}>
                      {loading ? '⟳ ENCRYPTING...' : '🔒 ENCRYPT & SAVE'}
                    </motion.button>
                    <button onClick={() => setShowAddItem(false)}
                      className="px-6 py-2.5 bg-gray-800 text-gray-400 rounded-xl font-mono hover:bg-gray-700 transition-all">
                      Cancel
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Items Grid */}
            {filteredItems.length === 0 ? (
              <div className="text-center py-20">
                <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }} className="text-5xl mb-4">
                  {searchQuery ? '🔍' : '🔐'}
                </motion.div>
                <p className="font-mono text-gray-600 tracking-wider">
                  {searchQuery ? 'NO RESULTS FOUND' : 'VAULT IS EMPTY'}
                </p>
                <p className="text-sm text-gray-700 mt-1 font-mono">
                  {searchQuery ? `No items matching "${searchQuery}"` : 'Add your first encrypted item above'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredItems.map((item, i) => (
                  <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    whileHover={{ scale: 1.02, borderColor: 'rgba(0,212,255,0.3)' }}
                    className="p-4 bg-gray-900/60 border border-gray-800 rounded-xl transition-all backdrop-blur group relative"
                    style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)' }}>
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-500/30 rounded-tl-xl" />
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-2xl">{ITEM_ICONS[item.item_type] || '📦'}</span>
                      <button onClick={() => handleDeleteItem(item.id)}
                        className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">✕</button>
                    </div>
                    <p className="font-bold text-white text-sm font-mono">{item.item_name}</p>
                    <p className="text-xs text-gray-600 font-mono mt-1 capitalize">{item.item_type.replace('_', ' ')}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full font-mono">🔒 ENCRYPTED</span>
                    </div>
                    <p className="text-xs text-gray-700 font-mono mt-2">{new Date(item.created_at).toLocaleDateString()}</p>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Audit Log */}
            {auditLog.length > 0 && (
              <div className="mt-8 p-6 bg-gray-900/40 border border-gray-800 rounded-2xl backdrop-blur">
                <h3 className="text-gray-500 font-mono text-xs uppercase tracking-widest mb-4">📝 AUDIT LOG</h3>
                <div className="space-y-2">
                  {auditLog.map((log, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800/30 transition-all">
                      <span className="text-sm">{log.icon}</span>
                      <span className="text-xs text-cyan-400 font-mono">{log.action}</span>
                      <span className="text-xs text-gray-400 font-mono flex-1">{log.detail}</span>
                      <span className="text-xs text-gray-600 font-mono">{new Date(log.time).toLocaleDateString()}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Last Letters */}
            <LastLetters user={user} nominees={nominees} />
            <CryptoTracker />

          </motion.div>
        )}

        {/* ── NOMINEES TAB ── */}
        {activeTab === 'nominees' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg font-bold font-mono text-white tracking-wider">NOMINEES</h2>
                <p className="text-xs text-gray-600 font-mono mt-1">2 OF {nominees.length || '?'} MUST CONFIRM TO UNLOCK VAULT</p>
              </div>
              {nominees.length < 3 && (
                <motion.button onClick={() => setShowAddNominee(!showAddNominee)}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  className="px-5 py-2 bg-purple-500 text-white rounded-xl font-bold text-sm font-mono tracking-wider"
                  style={{ boxShadow: '0 0 16px rgba(191,90,242,0.3)' }}>
                  + ADD NOMINEE
                </motion.button>
              )}
            </div>

            <AnimatePresence>
              {showAddNominee && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="mb-6 p-6 bg-gray-900/80 border border-purple-500/30 rounded-2xl backdrop-blur">
                  <h3 className="text-purple-400 font-mono font-bold mb-4 tracking-wider">👥 NEW NOMINEE</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { label: 'Full Name', key: 'full_name', placeholder: 'Ali Khan', type: 'text' },
                      { label: 'Email', key: 'email', placeholder: 'ali@example.com', type: 'email' },
                      { label: 'Relationship', key: 'relationship', placeholder: 'Brother, Lawyer...', type: 'text' },
                    ].map((field) => (
                      <div key={field.key}>
                        <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">{field.label}</label>
                        <input type={field.type} placeholder={field.placeholder}
                          value={(nomineeForm as any)[field.key]}
                          onChange={(e) => setNomineeForm({ ...nomineeForm, [field.key]: e.target.value })}
                          className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 font-mono text-sm" />
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <motion.button onClick={handleAddNominee} disabled={loading} whileHover={{ scale: 1.02 }}
                      className="px-6 py-2.5 bg-purple-500 text-white rounded-xl font-bold font-mono tracking-wider disabled:opacity-50">
                      {loading ? '⟳ ADDING...' : '+ ADD NOMINEE'}
                    </motion.button>
                    <button onClick={() => setShowAddNominee(false)}
                      className="px-6 py-2.5 bg-gray-800 text-gray-400 rounded-xl font-mono hover:bg-gray-700 transition-all">Cancel</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {nominees.length === 0 ? (
              <div className="text-center py-20">
                <div className="text-5xl mb-4">👥</div>
                <p className="font-mono text-gray-600 tracking-wider">NO NOMINEES ADDED</p>
                <p className="text-sm text-gray-700 mt-1 font-mono">Add up to 3 trusted people</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {nominees.map((nominee, i) => (
                  <motion.div key={nominee.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className="p-6 bg-gray-900/60 border border-gray-800 rounded-2xl hover:border-purple-500/30 transition-all backdrop-blur relative group">
                    <div className="flex justify-between items-start mb-4">
                      <motion.div className="w-12 h-12 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-xl" whileHover={{ scale: 1.1 }}>👤</motion.div>
                      <button onClick={() => handleDeleteNominee(nominee.id)}
                        className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">✕</button>
                    </div>
                    <p className="font-bold text-white font-mono">{nominee.full_name}</p>
                    <p className="text-sm text-gray-500 font-mono mt-0.5">{nominee.email}</p>
                    <p className="text-xs text-gray-700 font-mono mt-1">{nominee.relationship}</p>
                    <div className="mt-4">
                      <span className={`text-xs px-3 py-1 rounded-full font-mono ${
                        nominee.verification_status === 'confirmed'
                          ? 'bg-green-400/10 text-green-400 border border-green-400/20'
                          : 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/20'
                      }`}>
                        {nominee.verification_status === 'confirmed' ? '✅ CONFIRMED' : '⏳ PENDING'}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── ACTIVITY TAB ── */}
        {/* ── SETTINGS TAB ── */}
{activeTab === 'settings' && (
  <Settings user={user} onLogout={onLogout} />
)}
        {activeTab === 'activity' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-lg font-bold font-mono text-white tracking-wider mb-6">INACTIVITY MONITOR</h2>

            {activityStatus && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-gray-900/60 border border-gray-800 rounded-2xl backdrop-blur relative"
                  style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)' }}>
                  <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-cyan-500/30 rounded-tl-2xl" />
                  <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-cyan-500/30 rounded-tr-2xl" />
                  <h3 className="text-gray-500 font-mono text-xs uppercase tracking-widest mb-6">TIMER STATUS</h3>

                  <div className="text-center mb-6">
                    <motion.div
                      className={`text-6xl font-bold font-mono ${activityStatus.is_at_risk ? 'text-red-400' : 'text-cyan-400'}`}
                      animate={{ textShadow: activityStatus.is_at_risk
                        ? ['0 0 10px rgba(255,58,58,0.5)', '0 0 25px rgba(255,58,58,0.8)', '0 0 10px rgba(255,58,58,0.5)']
                        : ['0 0 10px rgba(0,212,255,0.5)', '0 0 25px rgba(0,212,255,0.8)', '0 0 10px rgba(0,212,255,0.5)']
                      }}
                      transition={{ duration: 2, repeat: Infinity }}>
                      {activityStatus.days_remaining}
                    </motion.div>
                    <p className="text-gray-600 font-mono text-sm mt-1">DAYS REMAINING</p>
                  </div>

                  <div className="mb-6">
                    <div className="flex justify-between text-xs text-gray-600 font-mono mb-2">
                      <span>ACTIVE</span>
                      <span>{activityStatus.inactivity_days || 0} / 180 DAYS</span>
                    </div>
                    <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${activityStatus.is_at_risk ? 'bg-red-500' : 'bg-cyan-500'}`}
                        initial={{ width: 0 }} animate={{ width: `${inactivityPercent}%` }} transition={{ duration: 1 }}
                        style={{ boxShadow: activityStatus.is_at_risk ? '0 0 8px rgba(255,58,58,0.5)' : '0 0 8px rgba(0,212,255,0.5)' }} />
                    </div>
                  </div>

                  <div className="space-y-3 mb-6">
                    {[
                      { label: 'STATUS', value: activityStatus.status?.toUpperCase() },
                      { label: 'LAST CHECK-IN', value: activityStatus.last_check_in ? new Date(activityStatus.last_check_in).toLocaleDateString() : 'Never' },
                      { label: 'INACTIVE DAYS', value: `${activityStatus.inactivity_days || 0} days` },
                    ].map((row) => (
                      <div key={row.label} className="flex justify-between items-center">
                        <span className="text-gray-600 font-mono text-xs">{row.label}</span>
                        <span className="text-white font-mono text-xs">{row.value}</span>
                      </div>
                    ))}
                  </div>

                  <motion.button onClick={handleCheckIn} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    className="w-full py-3 bg-green-500 text-gray-900 rounded-xl font-bold font-mono tracking-wider"
                    style={{ boxShadow: '0 0 16px rgba(0,255,136,0.3)' }}>
                    ✅ I'M ALIVE — RESET TIMER
                  </motion.button>
                </div>

                <div className="p-6 bg-gray-900/60 border border-gray-800 rounded-2xl backdrop-blur">
                  <h3 className="text-gray-500 font-mono text-xs uppercase tracking-widest mb-6">HOW IT WORKS</h3>
                  <TwoFA user={user} />
                  <div className="space-y-5">
                    {[
                      { num: '01', text: 'You log in regularly — this resets the 180-day inactivity timer', color: 'text-cyan-400' },
                      { num: '02', text: 'At 150 days inactive, we send you a warning email to check in', color: 'text-yellow-400' },
                      { num: '03', text: 'At 180 days, your nominees receive emails to confirm your status', color: 'text-orange-400' },
                      { num: '04', text: 'If 2 of 3 nominees confirm, a 7-day cooling-off period begins', color: 'text-red-400' },
                      { num: '05', text: 'After cooling-off, nominees combine key shares to decrypt vault', color: 'text-purple-400' },
                    ].map((step) => (
                      <motion.div key={step.num} className="flex gap-4 items-start"
                        initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: parseInt(step.num) * 0.1 }}>
                        <span className={`font-mono font-bold text-sm ${step.color} flex-shrink-0`}>{step.num}</span>
                        <p className="text-gray-500 text-sm font-mono">{step.text}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}