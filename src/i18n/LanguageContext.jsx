import { createContext, useContext, useState, useEffect } from 'react';
import { translations } from './translations';
import { browserStorage } from '../utils/storage';

/**
 * `t` gets a text in the language of the page. Some are functions that put values into it.
 * @type {import('react').Context<{ language: string, setLanguage: (language: string) => void, t: (key: string) => any }>}
 */
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    // Check what was chosen before
    const saved = browserStorage.get('language');
    if (saved && translations[saved]) {
      return saved;
    }

    // Detect browser language
    const browserLang = navigator.language.toLowerCase();
    if (browserLang.startsWith('zh-tw') || browserLang.startsWith('zh-hant')) {
      return 'zh-TW';
    } else if (browserLang.startsWith('zh')) {
      return 'zh-CN';
    }
    return 'en';
  });

  useEffect(() => {
    browserStorage.set('language', language);
    document.documentElement.lang = language;
    document.title = translations[language].appTitle;
  }, [language]);

  const t = (key) => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
