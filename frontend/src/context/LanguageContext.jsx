import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  TRANSLATIONS,
  normalizeLanguage,
  translate,
} from '../utils/i18n';

const STORAGE_KEY = 'jansahayai-language';

const LanguageContext = createContext(null);

function readStoredLanguage() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? normalizeLanguage(stored) : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function writeStoredLanguage(lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage quota/privacy-mode errors
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(readStoredLanguage);

  const changeLanguage = useCallback((lang) => {
    const normalized = normalizeLanguage(lang);
    setLanguage(normalized);
    writeStoredLanguage(normalized);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        setLanguage(normalizeLanguage(event.newValue || DEFAULT_LANGUAGE));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const t = useCallback(
    (key, params = null) => translate(language, key, params),
    [language]
  );

  const copy = useMemo(
    () => TRANSLATIONS[language] || TRANSLATIONS[DEFAULT_LANGUAGE],
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      changeLanguage,
      t,
      copy,
      languages: LANGUAGES,
    }),
    [language, changeLanguage, t, copy]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }

  return context;
}
