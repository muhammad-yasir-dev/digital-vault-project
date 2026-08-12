import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

interface VideoMessagesProps {
  user: any;
  nominees: any[];
}

export default function VideoMessages({ user, nominees }: VideoMessagesProps) {
  const [videos, setVideos] = useState<any[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [uploadMode, setUploadMode] = useState<'record' | 'file'>('file');
  const [form, setForm] = useState({
    title: '',
    nominee_name: '',
    description: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { Authorization: `Bearer ${localStorage.getItem('vault_token')}` },
  });

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    try {
      const res = await api.get('/videos');
      setVideos(res.data.videos);
    } catch (err) {
      console.error('Load videos error:', err);
    }
  };

  const showMsg = (text: string, type: string = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const file = new File([blob], `recording_${Date.now()}.webm`, { type: 'video/webm' });
        setSelectedFile(file);
        stream.getTracks().forEach(t => t.stop());
        if (videoRef.current) videoRef.current.srcObject = null;
      };

      mediaRecorder.start();
      setRecording(true);
    } catch (err) {
      showMsg('❌ Camera access denied.', 'error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      showMsg('❌ Please select or record a video.', 'error');
      return;
    }
    if (!form.title) {
      showMsg('❌ Title required.', 'error');
      return;
    }

    setUploading(true);
    setProgress(20);

    try {
      const formData = new FormData();
      formData.append('video', selectedFile);
      formData.append('title', form.title);
      formData.append('nominee_name', form.nominee_name);
      formData.append('description', form.description);

      setProgress(50);

      await axios.post('http://localhost:5000/api/videos/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${localStorage.getItem('vault_token')}`,
        },
        onUploadProgress: (e) => {
          const percent = Math.round((e.loaded * 100) / (e.total || 1));
          setProgress(50 + percent / 2);
        },
      });

      setProgress(100);
      showMsg('✅ Video message saved!');
      setShowUpload(false);
      setSelectedFile(null);
      setForm({ title: '', nominee_name: '', description: '' });
      loadVideos();
    } catch (err) {
      showMsg('❌ Upload failed.', 'error');
    }

    setUploading(false);
    setTimeout(() => setProgress(0), 1000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this video message?')) return;
    try {
      await api.delete(`/videos/${id}`);
      showMsg('✅ Video deleted.');
      loadVideos();
    } catch {
      showMsg('❌ Failed to delete.', 'error');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="mt-6 p-6 bg-gray-900/40 border border-purple-500/20 rounded-2xl backdrop-blur">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-purple-400 font-mono font-bold tracking-wider">🎥 VIDEO MESSAGES</h3>
          <p className="text-xs text-gray-600 font-mono mt-1">Record or upload video messages for nominees</p>
        </div>
        <motion.button
          onClick={() => setShowUpload(!showUpload)}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          className="px-4 py-2 bg-purple-500/20 border border-purple-500/30 text-purple-400 rounded-xl font-bold text-sm font-mono tracking-wider hover:bg-purple-500/30 transition-all"
        >
          🎥 ADD VIDEO
        </motion.button>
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

      {/* Upload Form */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-6 bg-gray-900/80 border border-purple-500/30 rounded-2xl"
          >
            <h4 className="text-purple-400 font-mono font-bold mb-4">🎥 NEW VIDEO MESSAGE</h4>

            {/* Mode tabs */}
            <div className="flex gap-2 mb-4">
              {[
                { id: 'file', label: '📁 Upload File' },
                { id: 'record', label: '🔴 Record Now' },
              ].map((mode) => (
                <button key={mode.id} onClick={() => setUploadMode(mode.id as any)}
                  className={`px-4 py-2 rounded-lg font-mono text-xs transition-all ${
                    uploadMode === mode.id ? 'bg-purple-500 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
                  }`}>
                  {mode.label}
                </button>
              ))}
            </div>

            {/* File upload */}
            {uploadMode === 'file' && (
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-purple-500/20 rounded-xl p-6 text-center cursor-pointer hover:border-purple-500/40 transition-all mb-4"
              >
                <input ref={fileRef} type="file" accept="video/*" className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                {selectedFile ? (
                  <div>
                    <p className="text-white font-mono text-sm font-bold">🎥 {selectedFile.name}</p>
                    <p className="text-gray-500 font-mono text-xs">{formatSize(selectedFile.size)}</p>
                  </div>
                ) : (
                  <div>
                    <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 2, repeat: Infinity }} className="text-3xl mb-2">🎥</motion.div>
                    <p className="text-gray-400 font-mono text-sm">Click to select video file</p>
                    <p className="text-gray-600 font-mono text-xs">MP4, WebM, MOV — Max 100MB</p>
                  </div>
                )}
              </div>
            )}

            {/* Record video */}
            {uploadMode === 'record' && (
              <div className="mb-4">
                <video ref={videoRef} className="w-full rounded-xl bg-gray-800 mb-3" style={{ maxHeight: '240px' }} muted />
                <div className="flex gap-3 justify-center">
                  {!recording ? (
                    <motion.button onClick={startRecording} whileHover={{ scale: 1.05 }}
                      className="px-6 py-2.5 bg-red-500 text-white rounded-xl font-bold font-mono">
                      🔴 START RECORDING
                    </motion.button>
                  ) : (
                    <motion.button onClick={stopRecording} whileHover={{ scale: 1.05 }}
                      animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 1, repeat: Infinity }}
                      className="px-6 py-2.5 bg-gray-700 text-white rounded-xl font-bold font-mono">
                      ⏹️ STOP RECORDING
                    </motion.button>
                  )}
                </div>
                {selectedFile && !recording && (
                  <p className="text-green-400 font-mono text-xs text-center mt-2">
                    ✅ Recording saved — {formatSize(selectedFile.size)}
                  </p>
                )}
              </div>
            )}

            {/* Form fields */}
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Title *</label>
                <input type="text" placeholder="My message to family..." value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 font-mono text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">For (Nominee)</label>
                <input type="text" placeholder="Ali Khan or All Nominees" value={form.nominee_name}
                  onChange={(e) => setForm({ ...form, nominee_name: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 font-mono text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest font-mono">Description</label>
                <textarea placeholder="Brief description..." value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2} className="w-full mt-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 font-mono text-sm resize-none" />
              </div>
            </div>

            {/* Progress */}
            {progress > 0 && (
              <div className="mt-4">
                <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                  <motion.div className="h-full bg-purple-500 rounded-full"
                    animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }}
                    style={{ boxShadow: '0 0 8px rgba(191,90,242,0.5)' }} />
                </div>
                <p className="text-xs text-gray-500 font-mono mt-1 text-center">{progress}% uploaded</p>
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <motion.button onClick={handleUpload} disabled={uploading || !selectedFile}
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="px-6 py-2.5 bg-purple-500 text-white rounded-xl font-bold font-mono tracking-wider disabled:opacity-50"
                style={{ boxShadow: '0 0 16px rgba(191,90,242,0.25)' }}>
                {uploading ? '⟳ UPLOADING...' : '🎥 SAVE VIDEO'}
              </motion.button>
              <button onClick={() => { setShowUpload(false); setSelectedFile(null); }}
                className="px-6 py-2.5 bg-gray-800 text-gray-400 rounded-xl font-mono hover:bg-gray-700 transition-all">
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Videos List */}
      {videos.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-gray-800 rounded-2xl">
          <div className="text-3xl mb-2">🎥</div>
          <p className="font-mono text-gray-600 text-sm">No video messages yet</p>
          <p className="text-xs text-gray-700 mt-1 font-mono">Record or upload messages for your nominees</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {videos.map((video, i) => (
            <motion.div key={video.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="p-4 bg-gray-900/60 border border-purple-500/20 rounded-xl hover:border-purple-500/40 transition-all backdrop-blur group">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🎥</span>
                  <div>
                    <p className="font-mono text-white text-sm font-bold">{video.title}</p>
                    {video.nominee_name && (
                      <p className="text-xs text-purple-400 font-mono">For: {video.nominee_name}</p>
                    )}
                  </div>
                </div>
                <button onClick={() => handleDelete(video.id)}
                  className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">✕</button>
              </div>
              {video.description && (
                <p className="text-xs text-gray-500 font-mono mb-2">{video.description}</p>
              )}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-600 font-mono">{formatSize(video.file_size || 0)}</span>
                <span className="text-xs text-gray-600 font-mono">{new Date(video.created_at).toLocaleDateString()}</span>
                <span className="text-xs text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded-full font-mono">🔒 STORED</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}