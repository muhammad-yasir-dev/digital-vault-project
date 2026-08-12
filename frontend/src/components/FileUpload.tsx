import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { vaultAPI } from '../api/client';
import { encryptFile } from '../crypto/encrypt';

interface FileUploadProps {
  user: any;
  onUploadSuccess: () => void;
}

export default function FileUpload({ user, onUploadSuccess }: FileUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [masterPassword, setMasterPassword] = useState(localStorage.getItem('master_password') || '');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState({ text: '', type: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  const showMsg = (text: string, type: string = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) setSelectedFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type: string) => {
    if (type.includes('image')) return '🖼️';
    if (type.includes('pdf')) return '📕';
    if (type.includes('video')) return '🎥';
    if (type.includes('audio')) return '🎵';
    if (type.includes('zip') || type.includes('rar')) return '🗜️';
    if (type.includes('text')) return '📝';
    return '📄';
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      showMsg('❌ Please select a file.', 'error');
      return;
    }
    if (!masterPassword) {
      showMsg('❌ Master password required.', 'error');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      showMsg('❌ File too large. Max 10MB.', 'error');
      return;
    }

    setUploading(true);
    setProgress(20);

    try {
      // Encrypt file
      setProgress(40);
      const { encryptedBlob, metadata } = await encryptFile(selectedFile, masterPassword, user.email);
      setProgress(70);

      // Upload to vault
      await vaultAPI.addItem({
        item_type: 'file',
        item_name: selectedFile.name,
        encrypted_blob: encryptedBlob,
        metadata: {
          ...metadata,
          is_file: true,
        },
      });

      setProgress(100);
      showMsg(`✅ "${selectedFile.name}" encrypted and uploaded!`);
      setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = '';
      onUploadSuccess();
    } catch (err) {
      showMsg('❌ Upload failed. Check master password.', 'error');
    }

    setUploading(false);
    setTimeout(() => setProgress(0), 1000);
  };

  return (
    <div className="mt-6 p-6 bg-gray-900/40 border border-blue-500/20 rounded-2xl backdrop-blur">
      <h3 className="text-blue-400 font-mono font-bold tracking-wider mb-4">📁 FILE UPLOAD</h3>
      <p className="text-xs text-gray-600 font-mono mb-4">Files are AES-256 encrypted before upload — max 10MB</p>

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

      {/* Drop Zone */}
      <motion.div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        animate={{ borderColor: dragging ? 'rgba(59,130,246,0.6)' : 'rgba(59,130,246,0.2)' }}
        className="border-2 border-dashed border-blue-500/20 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500/40 transition-all mb-4"
        style={{ background: dragging ? 'rgba(59,130,246,0.05)' : 'transparent' }}
      >
        <input ref={fileRef} type="file" className="hidden" onChange={handleFileSelect} />

        {selectedFile ? (
          <div className="flex items-center justify-center gap-4">
            <span className="text-3xl">{getFileIcon(selectedFile.type)}</span>
            <div className="text-left">
              <p className="text-white font-mono text-sm font-bold">{selectedFile.name}</p>
              <p className="text-gray-500 font-mono text-xs">{formatSize(selectedFile.size)} • {selectedFile.type || 'Unknown type'}</p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
              className="text-red-400 hover:text-red-300 ml-4"
            >✕</button>
          </div>
        ) : (
          <div>
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-4xl mb-3"
            >📂</motion.div>
            <p className="text-gray-400 font-mono text-sm">Drop file here or click to select</p>
            <p className="text-gray-600 font-mono text-xs mt-1">Max 10MB — All file types supported</p>
          </div>
        )}
      </motion.div>

      {/* Master Password */}
      <div className="mb-4">
        <label className="text-xs text-blue-400/70 uppercase tracking-widest font-mono">Master Password</label>
        <input
          type="password"
          placeholder="Your vault master password"
          value={masterPassword}
          onChange={(e) => setMasterPassword(e.target.value)}
          className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-blue-500/30 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 font-mono text-sm"
        />
      </div>

      {/* Progress bar */}
      {progress > 0 && (
        <div className="mb-4">
          <div className="flex justify-between text-xs font-mono text-gray-500 mb-1">
            <span>ENCRYPTING & UPLOADING</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-blue-500 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              style={{ boxShadow: '0 0 8px rgba(59,130,246,0.5)' }}
            />
          </div>
        </div>
      )}

      {/* Upload button */}
      <motion.button
        onClick={handleUpload}
        disabled={uploading || !selectedFile}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full py-3 bg-blue-500 text-white rounded-xl font-bold font-mono tracking-wider disabled:opacity-50 transition-all"
        style={{ boxShadow: '0 0 16px rgba(59,130,246,0.25)' }}
      >
        {uploading ? '⟳ ENCRYPTING & UPLOADING...' : '🔒 ENCRYPT & UPLOAD FILE'}
      </motion.button>
    </div>
  );
}