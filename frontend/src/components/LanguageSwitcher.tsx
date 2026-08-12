import { motion } from 'framer-motion';
import { useLanguage } from '../i18n';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  const languages = [
    { code: 'en', label: 'EN', flag: '🇬🇧', name: 'English' },
    { code: 'ur', label: 'اردو', flag: '🇵🇰', name: 'Urdu' },
    { code: 'ar', label: 'عربي', flag: '🇸🇦', name: 'Arabic' },
  ];

  return (
    <div className="flex items-center gap-1 bg-gray-800/50 border border-gray-700 rounded-xl p-1">
      {languages.map((lang) => (
        <motion.button
          key={lang.code}
          onClick={() => setLanguage(lang.code as any)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          title={lang.name}
          className={`px-2 py-1 rounded-lg font-mono text-xs transition-all ${
            language === lang.code
              ? 'bg-cyan-500 text-gray-900 font-bold'
              : 'text-gray-500 hover:text-white'
          }`}
        >
          {lang.flag} {lang.label}
        </motion.button>
      ))}
    </div>
  );
}