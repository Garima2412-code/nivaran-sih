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

  useEffect(() => {
    if (isAuthenticated && user) {
      const roleHome =
        user.role === 'citizen'
          ? '/citizen'
          : user.role === 'department_head'
          ? '/department'
          : '/staff';
      const target = location.state?.from || roleHome;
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
    const result = await login({
      email: email.trim(),
      password,
      rememberMe,
    });
    setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    const fallback =
      result.user.role === 'citizen'
        ? '/citizen'
        : result.user.role === 'department_head'
        ? '/department'
        : '/staff';
    navigate(location.state?.from || fallback, { replace: true });
  };

  const alertMessage = translateApiError(serverError || sessionNotice, language);

  return (
    <motion.div
      {...pageTransition}
      className="min-h-screen bg-[#F6F3EC] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Institutional Panel */}
      <div className="lg:col-span-5 bg-[#242725] text-[#F6F3EC] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#3A3E3B]">
        <div className="space-y-8">
          <Link to="/" aria-label={t('common.returnHomeAria')}>
            <BrandMark inverted subtitle={t('common.brandSubtitle')} />
          </Link>

          <div className="space-y-4 pt-6 border-t border-white/15">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              {t('login.leftEyebrow')}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl leading-tight text-[#FFFFFF]">
              {t('login.leftHeading')}
            </h1>
            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              {t('login.leftDescription')}
            </p>
          </div>
        </div>

        <div className="pt-10 space-y-2 border-t border-white/10 mt-10 text-xs text-[#B9B4AA]">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#A68B59] font-semibold">
            {t('login.leftRoutingTitle')}
          </p>
          <p className="leading-relaxed">
            {t('login.leftRoutingDescription')}
          </p>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="lg:col-span-7 flex flex-col p-6 sm:p-10 lg:p-12">
        <div className="flex justify-end pb-4">
          <LanguageSelector id="login-lang-select" />
        </div>

        <div className="flex-1 flex items-center justify-center py-4">
          <div className="w-full max-w-md space-y-7">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                {t('login.eyebrow')}
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725]">
                {t('login.heading')}
              </h2>
              <p className="text-sm text-[#585751]">
                {t('login.subtitle')}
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
                label={t('login.emailLabel')}
                error={fieldErrorKeys.email ? t(fieldErrorKeys.email) : ''}
                required
              >
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('login.emailPlaceholder')}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                id="login-password"
                label={t('login.passwordLabel')}
                error={fieldErrorKeys.password ? t(fieldErrorKeys.password) : ''}
                required
              >
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('login.passwordPlaceholder')}
                    className={`${inputBaseClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t('common.hidePassword') : t('common.showPassword')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#585751] hover:text-[#242725] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                  <span>{t('login.rememberMe')}</span>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                <span>{submitting ? t('login.submittingBtn') : t('login.submitBtn')}</span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </Button>
            </form>

            <div className="pt-5 border-t border-[#D6CFC2] flex flex-wrap items-center justify-between gap-2 text-sm text-[#585751]">
              <span>{t('login.newCitizenPrompt')}</span>
              <Link
                to="/signup"
                className="font-semibold text-[#713B3B] hover:underline underline-offset-4"
              >
                {t('login.createAccountLink')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
