import { en } from './locales/en.js';
import { hi } from './locales/hi.js';
import { mr } from './locales/mr.js';
import { ta } from './locales/ta.js';
import { te } from './locales/te.js';
import { bn } from './locales/bn.js';

export const DEFAULT_LANGUAGE = 'en';

export const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en-IN' },
  { code: 'hi', label: 'हिन्दी', locale: 'hi-IN' },
  { code: 'bn', label: 'বাংলা (Bengali)', locale: 'bn-IN' },
  { code: 'mr', label: 'मराठी', locale: 'mr-IN' },
  { code: 'ta', label: 'தமிழ்', locale: 'ta-IN' },
  { code: 'te', label: 'తెలుగు', locale: 'te-IN' },
];

export const TRANSLATIONS = {
  en,
  hi,
  bn,
  mr,
  ta,
  te,
};

const SUPPORTED_CODES = new Set(LANGUAGES.map((l) => l.code));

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

export function getLocaleCode(lang) {
  const normalized = normalizeLanguage(lang);
  const found = LANGUAGES.find((l) => l.code === normalized);
  return found ? found.locale : 'en-IN';
}

function getByPath(obj, path) {
  if (!obj || typeof path !== 'string') return undefined;
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return current;
}

export function interpolate(template, params) {
  if (typeof template !== 'string' || !params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    params[key] !== undefined && params[key] !== null ? String(params[key]) : match
  );
}

export function translate(lang, key, params = null) {
  const normalized = normalizeLanguage(lang);
  const dict = TRANSLATIONS[normalized] || TRANSLATIONS[DEFAULT_LANGUAGE];
  let value = getByPath(dict, key);
  if (value === undefined || value === '') {
    value = getByPath(TRANSLATIONS[DEFAULT_LANGUAGE], key);
  }
  if (value === undefined) {
    return key;
  }
  return typeof value === 'string' ? interpolate(value, params) : value;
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

export function translateApiError(message, lang) {
  if (!message || typeof message !== 'string') return '';
  const trimmed = message.trim();
  const mappedKey = API_ERROR_MAP[trimmed.toLowerCase()];
  if (mappedKey) {
    return translate(lang, mappedKey);
  }
  return trimmed;
}

export const PUBLIC_COPY = Object.fromEntries(
  LANGUAGES.map(({ code }) => {
    const t = TRANSLATIONS[code];
    return [
      code,
      {
        brand: t.common.brand,
        tagline: t.common.tagline,
        navHome: t.nav.home,
        navHowItWorks: t.nav.howItWorks,
        navFeatures: t.nav.features,
        navAbout: t.nav.about,
        navContact: t.nav.contact,
        navLogin: t.nav.login,
        navGetStarted: t.nav.getStarted,
        heroEyebrow: t.landing.hero.eyebrow,
        heroHeadline: t.landing.hero.headline,
        heroSubhead: t.landing.hero.subhead,
        ctaLodge: t.landing.hero.ctaLodge,
        ctaTrack: t.landing.hero.ctaTrack,
      },
    ];
  })
);
