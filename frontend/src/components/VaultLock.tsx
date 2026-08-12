import { motion } from 'framer-motion';

interface VaultLockProps {
  isUnlocking?: boolean;
}

export default function VaultLock({ isUnlocking = false }: VaultLockProps) {
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-24 h-24">
        {/* Outer ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-cyan-500/30"
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
        {/* Middle ring */}
        <motion.div
          className="absolute inset-3 rounded-full border border-cyan-500/20"
          animate={{ rotate: -360 }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        />
        {/* Glow */}
        <motion.div
          className="absolute inset-0 rounded-full bg-cyan-500/5"
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
        {/* Lock icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.span
            className="text-3xl"
            animate={isUnlocking ? {
              scale: [1, 1.3, 1],
              rotate: [0, -15, 0],
            } : {
              scale: [1, 1.05, 1],
            }}
            transition={{ duration: 0.5, repeat: isUnlocking ? 0 : Infinity, repeatDelay: 2 }}
          >
            {isUnlocking ? '🔓' : '🔐'}
          </motion.span>
        </div>
      </div>

      {/* Scanning line */}
      {isUnlocking && (
        <motion.div
          className="w-24 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent mt-2"
          animate={{ opacity: [0, 1, 0], scaleX: [0, 1, 0] }}
          transition={{ duration: 0.8, repeat: 3 }}
        />
      )}
    </div>
  );
}