import { useLanguage } from '../context/LanguageContext';
import en from './locales/en';
import hi from './locales/hi';
import mr from './locales/mr';
import ta from './locales/ta';
import te from './locales/te';

export const LANGUAGES = [
  { code: 'en', label: 'English', intlLocale: 'en-IN' },
  { code: 'hi', label: 'हिन्दी', intlLocale: 'hi-IN' },
  { code: 'mr', label: 'मराठी', intlLocale: 'mr-IN' },
  { code: 'ta', label: 'தமிழ்', intlLocale: 'ta-IN' },
  { code: 'te', label: 'తెలుగు', intlLocale: 'te-IN' },
];

export const TRANSLATIONS = { en, hi, mr, ta, te };

function mergeWithFallback(target, fallback) {
  if (Array.isArray(fallback)) {
    return Array.isArray(target) && target.length > 0 ? target : fallback;
  }
  if (fallback && typeof fallback === 'object') {
    const out = { ...fallback };
    if (target && typeof target === 'object') {
      for (const key of Object.keys(fallback)) {
        out[key] = mergeWithFallback(target[key], fallback[key]);
      }
    }
    return out;
  }
  return target !== undefined && target !== null && target !== '' ? target : fallback;
}

export function getCopy(lang = 'en') {
  const selected = TRANSLATIONS[lang];
  if (!selected || lang === 'en') return en;
  return mergeWithFallback(selected, en);
}

export function getIntlLocale(lang = 'en') {
  const entry = LANGUAGES.find((l) => l.code === lang);
  return entry ? entry.intlLocale : 'en-IN';
}

export function formatMessage(template = '', vars = {}) {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value ?? '')),
    template
  );
}

export function useTranslation() {
  const { language, changeLanguage } = useLanguage();
  const t = getCopy(language);
  const intlLocale = getIntlLocale(language);
  return { language, changeLanguage, t, intlLocale, formatMessage };
}

// Backwards-compatible export for components referencing PUBLIC_COPY
export const PUBLIC_COPY = Object.fromEntries(
  LANGUAGES.map(({ code }) => {
    const c = getCopy(code);
    return [
      code,
      {
        brand: c.common.brand,
        tagline: c.common.tagline,
        navHome: c.nav.home,
        navHowItWorks: c.nav.howItWorks,
        navFeatures: c.nav.features,
        navAbout: c.nav.about,
        navContact: c.nav.contact,
        navLogin: c.nav.login,
        navGetStarted: c.nav.getStarted,
        heroEyebrow: c.hero.eyebrow,
        heroHeadline: c.hero.headline,
        heroSubhead: c.hero.subhead,
        ctaLodge: c.hero.ctaLodge,
        ctaTrack: c.hero.ctaTrack,
      },
    ];
  })
);
