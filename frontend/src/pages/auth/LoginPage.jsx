import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import BrandMark from '../../components/common/BrandMark';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import LanguageSelector from '../../components/common/LanguageSelector';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { translateApiError } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function LoginPage() {
  const { login, isAuthenticated, user, sessionNotice, clearNotice } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrorKeys, setFieldErrorKeys] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const tr = (primary, fallback, params) => {
    const value = t(primary, params);
    return value === primary ? t(fallback, params) : value;
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      const target =
        location.state?.from ||
        (user.role === 'citizen' ? '/citizen' : '/staff');

      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location.state]);

  const validate = () => {
    const errors = {};

    if (!email.trim()) {
      errors.email = 'login.errors.emailRequired';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'login.errors.emailInvalid';
    }

    if (!password) {
      errors.password = 'login.errors.passwordRequired';
    }

    setFieldErrorKeys(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    clearNotice();

    if (!validate()) return;

    setSubmitting(true);

    try {
      const result = await login({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (!result.ok) {
        setServerError(
          result.error || 'login.errors.invalidCredentials'
        );
        return;
      }

      const fallback =
        result.user.role === 'citizen' ? '/citizen' : '/staff';

      navigate(location.state?.from || fallback, { replace: true });
    } catch (error) {
      setServerError(error?.message || 'login.errors.generic');
    } finally {
      setSubmitting(false);
    }
  };

  const alertMessage = serverError
    ? translateApiError(serverError, language)
    : sessionNotice
      ? tr('login.sessionExpired', 'auth.sessionExpired')
      : '';

  return (
    <motion.div
      {...pageTransition}
      className="min-h-screen bg-[#F6F3EC] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Institutional Panel */}
      <div className="lg:col-span-5 bg-[#242725] text-[#F6F3EC] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#3A3E3B]">
        <div className="space-y-8">
          <Link to="/" aria-label={t('common.returnHomeAria')}>
            <BrandMark
              inverted
              subtitle={tr('common.brandSubtitle', 'nav.platformSubtitle')}
            />
          </Link>

          <div className="space-y-4 pt-6 border-t border-white/15">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              {tr('login.leftEyebrow', 'auth.login.panelEyebrow')}
            </p>

            <h1 className="font-editorial text-3xl sm:text-4xl leading-tight text-[#FFFFFF]">
              {tr('login.leftHeading', 'auth.login.panelHeading')}
            </h1>

            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              {tr('login.leftDescription', 'auth.login.panelDesc')}
            </p>
          </div>
        </div>

        <div className="pt-10 space-y-2 border-t border-white/10 mt-10 text-xs text-[#B9B4AA]">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#A68B59] font-semibold">
            {tr('login.leftRoutingTitle', 'auth.login.roleRoutingTitle')}
          </p>

          <p className="leading-relaxed">
            {tr('login.leftRoutingDescription', 'auth.login.roleRoutingDesc')}
          </p>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-12 lg:p-16 relative">
        <div className="w-full max-w-md mx-auto space-y-7">
          <div className="flex justify-end">
            <LanguageSelector
              id="login-lang-select"
              label={t('common.languageLabel')}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
              {tr('login.eyebrow', 'auth.login.formEyebrow')}
            </p>

            <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725]">
              {tr('login.heading', 'auth.login.formHeading')}
            </h2>

            <p className="text-sm text-[#585751]">
              {tr('login.subtitle', 'auth.login.formDesc')}
            </p>
          </div>

          {alertMessage && (
            <div
              role="alert"
              className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{alertMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <FormField
              id="login-email"
              label={tr('login.emailLabel', 'auth.login.emailLabel')}
              error={
                fieldErrorKeys.email
                  ? tr(
                      fieldErrorKeys.email,
                      fieldErrorKeys.email === 'login.errors.emailRequired'
                        ? 'auth.login.emailRequired'
                        : 'auth.login.emailInvalid'
                    )
                  : ''
              }
              required
            >
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={tr(
                  'login.emailPlaceholder',
                  'auth.login.emailPlaceholder'
                )}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              id="login-password"
              label={tr('login.passwordLabel', 'auth.login.passwordLabel')}
              error={
                fieldErrorKeys.password
                  ? tr(
                      fieldErrorKeys.password,
                      'auth.login.passwordRequired'
                    )
                  : ''
              }
              required
            >
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr(
                    'login.passwordPlaceholder',
                    'auth.login.passwordPlaceholder'
                  )}
                  className={`${inputBaseClass} pr-11`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? t('common.hidePassword')
                      : t('common.showPassword')
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#585751] hover:text-[#242725] cursor-pointer"
                >
                  {showPassword
                    ? <EyeOff className="w-4 h-4" />
                    : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#242725] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-[#713B3B]"
                />
                <span>
                  {tr('login.rememberMe', 'auth.login.rememberMe')}
                </span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              <span>
                {submitting
                  ? tr('login.submittingBtn', 'auth.login.signingIn')
                  : tr('login.submitBtn', 'auth.login.signIn')}
              </span>

              {!submitting && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <div className="pt-5 border-t border-[#D6CFC2] flex flex-wrap items-center justify-between gap-2 text-sm text-[#585751]">
            <span>
              {tr('login.newCitizenPrompt', 'auth.login.newCitizen')}
            </span>

            <Link
              to="/signup"
              className="font-semibold text-[#713B3B] hover:underline underline-offset-4"
            >
              {tr('login.createAccountLink', 'auth.login.createAccount')}
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
