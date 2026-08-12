// ══════════════════════════════════════
// DIGITAL VAULT — Multi-language Support
// Languages: English, Urdu, Arabic
// ══════════════════════════════════════

export type Language = 'en' | 'ur' | 'ar';

export const translations = {
  en: {
    // Header
    appName: 'DIGITAL VAULT',
    tagline: 'SECURE DIGITAL INHERITANCE SYSTEM',
    online: 'ONLINE',
    logout: 'LOGOUT',

    // Tabs
    vault: 'VAULT',
    nominees: 'NOMINEES',
    activity: 'ACTIVITY',
    settings: 'SETTINGS',

    // Vault
    vaultItems: 'VAULT ITEMS',
    addItem: '+ ADD ITEM',
    vaultEmpty: 'VAULT IS EMPTY',
    vaultEmptyDesc: 'Add your first encrypted item above',
    encrypted: 'ENCRYPTED',
    noResults: 'NO RESULTS FOUND',
    searchVault: 'Search vault...',
    allTypes: 'All Types',

    // Item types
    password: 'Password',
    cryptoKey: 'Crypto Key',
    file: 'File',
    socialAccount: 'Social Account',
    note: 'Note',

    // Add item form
    newVaultItem: 'NEW VAULT ITEM',
    type: 'Type',
    name: 'Name',
    content: 'Content (will be AES-256 encrypted)',
    masterPassword: 'Master Password',
    encryptSave: '🔒 ENCRYPT & SAVE',
    encrypting: '⟳ ENCRYPTING...',
    cancel: 'Cancel',

    // Stats
    items: 'ITEMS',
    passwords: 'Passwords',
    cryptoKeys: 'Crypto Keys',
    files: 'Files',
    socials: 'Socials',
    notes: 'Notes',

    // Nominees
    nominees_title: 'NOMINEES',
    nomineesDesc: 'MUST CONFIRM TO UNLOCK VAULT',
    addNominee: '+ ADD NOMINEE',
    noNominees: 'NO NOMINEES ADDED',
    noNomineesDesc: 'Add up to 3 trusted people',
    fullName: 'Full Name',
    email: 'Email',
    relationship: 'Relationship',
    confirmed: '✅ CONFIRMED',
    pending: '⏳ PENDING',

    // Activity
    inactivityMonitor: 'INACTIVITY MONITOR',
    daysRemaining: 'DAYS REMAINING',
    timerStatus: 'TIMER STATUS',
    active: 'ACTIVE',
    status: 'STATUS',
    lastCheckin: 'LAST CHECK-IN',
    inactiveDays: 'INACTIVE DAYS',
    iAmAlive: "✅ I'M ALIVE — RESET TIMER",
    howItWorks: 'HOW IT WORKS',

    // Login
    unlockVault: '🔓 UNLOCK VAULT',
    createVault: '⚡ CREATE VAULT',
    login: 'LOGIN',
    signup: 'SIGN UP',
    emailLabel: 'Email',
    passwordLabel: 'Account Password',
    masterPasswordLabel: 'Master Password (encrypts vault)',
    masterPasswordWarning: '⚠ If forgotten — vault data is permanently unrecoverable',
    processing: '⟳ PROCESSING...',

    // Messages
    itemAdded: '✅ Item encrypted and saved!',
    itemDeleted: '✅ Item deleted.',
    nomineeAdded: '✅ Nominee added!',
    nomineeRemoved: '✅ Nominee removed.',
    checkinSuccess: '✅ Timer reset to 180 days!',
    allFieldsRequired: 'All fields required!',
    failed: '❌ Failed.',
  },

  ur: {
    // Header
    appName: 'ڈیجیٹل والٹ',
    tagline: 'محفوظ ڈیجیٹل وراثت نظام',
    online: 'آن لائن',
    logout: 'باہر جائیں',

    // Tabs
    vault: 'والٹ',
    nominees: 'نامزد افراد',
    activity: 'سرگرمی',
    settings: 'ترتیبات',

    // Vault
    vaultItems: 'والٹ آئٹمز',
    addItem: '+ آئٹم شامل کریں',
    vaultEmpty: 'والٹ خالی ہے',
    vaultEmptyDesc: 'اپنا پہلا خفیہ کردہ آئٹم شامل کریں',
    encrypted: 'خفیہ کردہ',
    noResults: 'کوئی نتیجہ نہیں',
    searchVault: 'والٹ میں تلاش کریں...',
    allTypes: 'تمام اقسام',

    // Item types
    password: 'پاس ورڈ',
    cryptoKey: 'کرپٹو کلید',
    file: 'فائل',
    socialAccount: 'سوشل اکاؤنٹ',
    note: 'نوٹ',

    // Add item form
    newVaultItem: 'نیا والٹ آئٹم',
    type: 'قسم',
    name: 'نام',
    content: 'مواد (AES-256 سے خفیہ ہوگا)',
    masterPassword: 'ماسٹر پاس ورڈ',
    encryptSave: '🔒 خفیہ کریں اور محفوظ کریں',
    encrypting: '⟳ خفیہ ہو رہا ہے...',
    cancel: 'منسوخ',

    // Stats
    items: 'آئٹمز',
    passwords: 'پاس ورڈز',
    cryptoKeys: 'کرپٹو کلیدیں',
    files: 'فائلیں',
    socials: 'سوشل',
    notes: 'نوٹس',

    // Nominees
    nominees_title: 'نامزد افراد',
    nomineesDesc: 'والٹ کھولنے کے لیے تصدیق ضروری',
    addNominee: '+ نامزد شخص شامل کریں',
    noNominees: 'کوئی نامزد شخص نہیں',
    noNomineesDesc: '3 قابل اعتماد افراد شامل کریں',
    fullName: 'پورا نام',
    email: 'ای میل',
    relationship: 'رشتہ',
    confirmed: '✅ تصدیق شدہ',
    pending: '⏳ زیر التواء',

    // Activity
    inactivityMonitor: 'غیر فعالیت مانیٹر',
    daysRemaining: 'باقی دن',
    timerStatus: 'ٹائمر کی حالت',
    active: 'فعال',
    status: 'حالت',
    lastCheckin: 'آخری چیک ان',
    inactiveDays: 'غیر فعال دن',
    iAmAlive: '✅ میں زندہ ہوں — ٹائمر ری سیٹ کریں',
    howItWorks: 'یہ کیسے کام کرتا ہے',

    // Login
    unlockVault: '🔓 والٹ کھولیں',
    createVault: '⚡ والٹ بنائیں',
    login: 'لاگ ان',
    signup: 'سائن اپ',
    emailLabel: 'ای میل',
    passwordLabel: 'اکاؤنٹ پاس ورڈ',
    masterPasswordLabel: 'ماسٹر پاس ورڈ (والٹ خفیہ کرتا ہے)',
    masterPasswordWarning: '⚠ بھول گئے تو — والٹ کا ڈیٹا ہمیشہ کے لیے ضائع',
    processing: '⟳ پروسیسنگ...',

    // Messages
    itemAdded: '✅ آئٹم خفیہ اور محفوظ ہوگیا!',
    itemDeleted: '✅ آئٹم حذف ہوگیا۔',
    nomineeAdded: '✅ نامزد شخص شامل ہوگیا!',
    nomineeRemoved: '✅ نامزد شخص ہٹا دیا گیا۔',
    checkinSuccess: '✅ ٹائمر 180 دن پر ری سیٹ ہوگیا!',
    allFieldsRequired: 'تمام فیلڈز ضروری ہیں!',
    failed: '❌ ناکام۔',
  },

  ar: {
    // Header
    appName: 'الخزنة الرقمية',
    tagline: 'نظام الميراث الرقمي الآمن',
    online: 'متصل',
    logout: 'تسجيل خروج',

    // Tabs
    vault: 'الخزنة',
    nominees: 'المرشحون',
    activity: 'النشاط',
    settings: 'الإعدادات',

    // Vault
    vaultItems: 'عناصر الخزنة',
    addItem: '+ إضافة عنصر',
    vaultEmpty: 'الخزنة فارغة',
    vaultEmptyDesc: 'أضف أول عنصر مشفر',
    encrypted: 'مشفر',
    noResults: 'لا توجد نتائج',
    searchVault: 'ابحث في الخزنة...',
    allTypes: 'جميع الأنواع',

    // Item types
    password: 'كلمة مرور',
    cryptoKey: 'مفتاح تشفير',
    file: 'ملف',
    socialAccount: 'حساب اجتماعي',
    note: 'ملاحظة',

    // Add item form
    newVaultItem: 'عنصر خزنة جديد',
    type: 'النوع',
    name: 'الاسم',
    content: 'المحتوى (سيتم تشفيره)',
    masterPassword: 'كلمة المرور الرئيسية',
    encryptSave: '🔒 تشفير وحفظ',
    encrypting: '⟳ جاري التشفير...',
    cancel: 'إلغاء',

    // Stats
    items: 'العناصر',
    passwords: 'كلمات المرور',
    cryptoKeys: 'مفاتيح التشفير',
    files: 'الملفات',
    socials: 'الاجتماعية',
    notes: 'الملاحظات',

    // Nominees
    nominees_title: 'المرشحون',
    nomineesDesc: 'يجب التأكيد لفتح الخزنة',
    addNominee: '+ إضافة مرشح',
    noNominees: 'لا يوجد مرشحون',
    noNomineesDesc: 'أضف حتى 3 أشخاص موثوقين',
    fullName: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    relationship: 'العلاقة',
    confirmed: '✅ مؤكد',
    pending: '⏳ في الانتظار',

    // Activity
    inactivityMonitor: 'مراقب عدم النشاط',
    daysRemaining: 'الأيام المتبقية',
    timerStatus: 'حالة المؤقت',
    active: 'نشط',
    status: 'الحالة',
    lastCheckin: 'آخر تسجيل دخول',
    inactiveDays: 'أيام عدم النشاط',
    iAmAlive: '✅ أنا على قيد الحياة — إعادة تعيين',
    howItWorks: 'كيف يعمل',

    // Login
    unlockVault: '🔓 فتح الخزنة',
    createVault: '⚡ إنشاء خزنة',
    login: 'تسجيل الدخول',
    signup: 'إنشاء حساب',
    emailLabel: 'البريد الإلكتروني',
    passwordLabel: 'كلمة مرور الحساب',
    masterPasswordLabel: 'كلمة المرور الرئيسية (تشفير الخزنة)',
    masterPasswordWarning: '⚠ إذا نسيتها — البيانات ستُفقد نهائياً',
    processing: '⟳ جاري المعالجة...',

    // Messages
    itemAdded: '✅ تم تشفير العنصر وحفظه!',
    itemDeleted: '✅ تم حذف العنصر.',
    nomineeAdded: '✅ تمت إضافة المرشح!',
    nomineeRemoved: '✅ تمت إزالة المرشح.',
    checkinSuccess: '✅ تمت إعادة تعيين المؤقت!',
    allFieldsRequired: 'جميع الحقول مطلوبة!',
    failed: '❌ فشل.',
  },
};

// Language hook
import { useState, useEffect, createContext, useContext } from 'react';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: typeof translations.en;
}

export const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: translations.en,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(
    (localStorage.getItem('vault_language') as Language) || 'en'
  );

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('vault_language', lang);
    // Set RTL for Arabic and Urdu
    document.dir = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
  };

  useEffect(() => {
    document.dir = language === 'ar' || language === 'ur' ? 'rtl' : 'ltr';
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}