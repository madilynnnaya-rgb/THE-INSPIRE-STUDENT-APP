import React, { createContext, useContext, useEffect, useState } from 'react';
import { translateString, type Lang } from '../lib/i18n';

interface LanguageContextValue {
  lang: Lang;
  isUrdu: boolean;
  toggleLanguage: () => void;
  setLang: (lang: Lang) => void;
  t: (en: string, urOverride?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>('en');

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.body.classList.toggle('font-urdu', lang === 'ur');
    document.body.classList.toggle('font-body', lang === 'en');
  }, [lang]);

  const toggleLanguage = () => setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
  const t = (en: string, urOverride?: string) => translateString(en, lang, urOverride);

  return (
    <LanguageContext.Provider value={{ lang, isUrdu: lang === 'ur', toggleLanguage, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
