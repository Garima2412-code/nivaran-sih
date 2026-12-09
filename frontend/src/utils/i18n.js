import { useLanguage } from '../context/LanguageContext';

import en from './locales/en.js';
import hi from './locales/hi.js';
import mr from './locales/mr.js';
import ta from './locales/ta.js';
import te from './locales/te.js';

export const DEFAULT_LANGUAGE = 'en';

export const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en-IN', intlLocale: 'en-IN' },
  { code: 'hi', label: 'हिन्दी', locale: 'hi-IN', intlLocale: 'hi-IN' },
  { code: 'mr', label: 'मराठी', locale: 'mr-IN', intlLocale: 'mr-IN' },
  { code: 'ta', label: 'தமிழ்', locale: 'ta-IN', intlLocale: 'ta-IN' },
  { code: 'te', label: 'తెలుగు', locale: 'te-IN', intlLocale: 'te-IN' },
];

export const TRANSLATIONS = { en, hi, mr, ta, te };

const SUPPORTED_CODES = new Set(LANGUAGES.map(({ code }) => code));

export function isValidLanguage(code) {
  return typeof code === 'string' && SUPPORTED_CODES.has(code);
}

export function normalizeLanguage(code) {
  if (typeof code !== 'string') return DEFAULT_LANGUAGE;

  const trimmed = code.trim().toLowerCase();

  if (SUPPORTED_CODES.has(trimmed)) return trimmed;

  const base = trimmed.split('-')[0];

  return SUPPORTED_CODES.has(base) ? base : DEFAULT_LANGUAGE;
}

function mergeWithFallback(target, fallback) {
  if (Array.isArray(fallback)) {
    return Array.isArray(target) && target.length > 0 ? target : fallback;
  }

  if (fallback && typeof fallback === 'object') {
    const result = { ...fallback };

    if (target && typeof target === 'object') {
      for (const key of Object.keys(target)) {
        result[key] = key in fallback
          ? mergeWithFallback(target[key], fallback[key])
          : target[key];
      }
    }

    return result;
  }

  return target !== undefined && target !== null && target !== ''
    ? target
    : fallback;
}

export function getCopy(lang = DEFAULT_LANGUAGE) {
  const normalized = normalizeLanguage(lang);
  const selected = TRANSLATIONS[normalized] || en;

  if (normalized === DEFAULT_LANGUAGE) return en;

  return mergeWithFallback(selected, en);
}

export function getLocaleCode(lang = DEFAULT_LANGUAGE) {
  const normalized = normalizeLanguage(lang);
  const entry = LANGUAGES.find(({ code }) => code === normalized);

  return entry ? entry.locale : 'en-IN';
}

export const getIntlLocale = getLocaleCode;

export function formatMessage(template = '', vars = {}) {
  if (typeof template !== 'string') return template;

  return Object.entries(vars).reduce(
    (result, [key, value]) =>
      result.replaceAll(`{${key}}`, String(value ?? '')),
    template
  );
}

export function interpolate(template, params = {}) {
  if (typeof template !== 'string' || !params) return template;

  return template.replace(/\{(\w+)\}/g, (match, key) =>
    params[key] !== undefined && params[key] !== null
      ? String(params[key])
      : match
  );
}

function getByPath(obj, path) {
  if (!obj || typeof path !== 'string') return undefined;

  return path.split('.').reduce((current, part) => {
    if (current && typeof current === 'object' && part in current) {
      return current[part];
    }

    return undefined;
  }, obj);
}

export function translate(lang, key, params = null) {
  const dictionary = getCopy(lang);
  let value = getByPath(dictionary, key);

  if (value === undefined || value === '') {
    value = getByPath(en, key);
  }

  if (value === undefined) return key;

  return typeof value === 'string'
    ? interpolate(value, params)
    : value;
}

const API_ERROR_MAP = {
  'your session has expired. please sign in again to continue.': 'errors.sessionExpired',
  'session expired. please sign in again.': 'errors.sessionExpired',
  'invalid email or password': 'errors.invalidCredentials',
  'invalid email or password.': 'errors.invalidCredentials',
  'email already registered': 'errors.emailAlreadyRegistered',
  'email already registered.': 'errors.emailAlreadyRegistered',
  'registration failed. please check your details.': 'errors.registrationFailed',
  'cannot reach the jansahayai server. verify the backend service is running.': 'errors.serverUnreachable',
  'unable to complete request. please try again.': 'errors.genericRequestFailed',
  'not authorized': 'errors.unauthorized',
  'access denied': 'errors.unauthorized',
  'grievance not found': 'errors.notFound',
  'department not found': 'errors.notFound',
  'unable to look up grievance.': 'track.lookupFailedError',
  'unable to load your grievances.': 'citizen.dashboard.loadError',
  'unable to load grievances.': 'citizen.myGrievances.loadError',
  'unable to load grievance details.': 'citizen.detail.loadError',
  'failed to update grievance status.': 'citizen.detail.statusUpdateFailed',
  'unable to load notifications.': 'citizen.notifications.loadError',
  'failed to analyze grievance.': 'citizen.lodge.errors.analyzeFailed',
  'failed to submit grievance.': 'citizen.lodge.errors.submitFailed',
  'unable to load command center data.': 'staff.dashboard.loadError',
  'failed to recalculate sla risk.': 'staff.dashboard.recalcError',
  'unable to load grievance queue.': 'staff.grievances.loadError',
  'unable to update status.': 'staff.grievances.updateError',
  'unable to load departments.': 'staff.departments.loadError',
  'failed to create department.': 'staff.departments.createFailed',
};

export function translateApiError(message, lang = DEFAULT_LANGUAGE) {
  if (!message || typeof message !== 'string') return '';

  const trimmed = message.trim();
  const mappedKey = API_ERROR_MAP[trimmed.toLowerCase()];

  return mappedKey ? translate(lang, mappedKey) : trimmed;
}

export function useTranslation() {
  const { language, changeLanguage } = useLanguage();

  return {
    language,
    changeLanguage,
    t: getCopy(language),
    intlLocale: getIntlLocale(language),
    formatMessage,
  };
}

export const PUBLIC_COPY = Object.fromEntries(
  LANGUAGES.map(({ code }) => {
    const copy = getCopy(code);
    const hero = copy.hero || copy.landing?.hero || {};

    return [
      code,
      {
        brand: copy.common?.brand,
        tagline: copy.common?.tagline,
        navHome: copy.nav?.home,
        navHowItWorks: copy.nav?.howItWorks,
        navFeatures: copy.nav?.features,
        navAbout: copy.nav?.about,
        navContact: copy.nav?.contact,
        navLogin: copy.nav?.login,
        navGetStarted: copy.nav?.getStarted,
        heroEyebrow: hero.eyebrow,
        heroHeadline: hero.headline,
        heroSubhead: hero.subhead,
        ctaLodge: hero.ctaLodge,
        ctaTrack: hero.ctaTrack,
      },
    ];
  })
);
