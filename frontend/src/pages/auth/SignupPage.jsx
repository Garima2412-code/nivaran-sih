import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

export default function SignupPage() {
  const { register, isAuthenticated, user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrorKeys, setFieldErrorKeys] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target =
        user.role === 'citizen'
          ? '/citizen'
          : user.role === 'department_head'
          ? '/department'
          : '/staff';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = 'signup.errors.nameRequired';
    }
    if (!email.trim()) {
      errors.email = 'signup.errors.emailRequired';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'signup.errors.emailInvalid';
    }
    if (!password) {
      errors.password = 'signup.errors.passwordRequired';
    } else if (password.length < 6) {
      errors.password = 'signup.errors.passwordMinLength';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'signup.errors.passwordMismatch';
    }
    setFieldErrorKeys(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    const result = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      rememberMe: true,
    });
    setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    navigate('/citizen', { replace: true });
  };

  const translatedServerError = translateApiError(serverError, language);

  return (
    <motion.div
      {...pageTransition}
      className="min-h-screen bg-[#F6F3EC] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Editorial Context */}
      <div className="lg:col-span-5 bg-[#242725] text-[#F6F3EC] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#3A3E3B]">
        <div className="space-y-8">
          <Link to="/" aria-label={t('common.returnHomeAria')}>
            <BrandMark inverted subtitle={t('common.brandSubtitle')} />
          </Link>

          <div className="space-y-4 pt-6 border-t border-white/15">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              {t('signup.leftEyebrow')}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl leading-tight text-[#FFFFFF]">
              {t('signup.leftHeading')}
            </h1>
            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              {t('signup.leftDescription')}
            </p>
          </div>
        </div>

        <div className="pt-10 border-t border-white/10 mt-10 text-xs text-[#B9B4AA] space-y-1.5">
          <p className="font-semibold text-[#F6F3EC]">{t('signup.leftPrivacyTitle')}</p>
          <p>{t('signup.leftPrivacyDescription')}</p>
        </div>
      </div>

      {/* Right Form */}
      <div className="lg:col-span-7 flex flex-col p-6 sm:p-10 lg:p-12">
        <div className="flex justify-end pb-4">
          <LanguageSelector id="signup-lang-select" />
        </div>

        <div className="flex-1 flex items-center justify-center py-4">
          <div className="w-full max-w-md space-y-7">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                {t('signup.eyebrow')}
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725]">
                {t('signup.heading')}
              </h2>
              <p className="text-sm text-[#585751]">
                {t('signup.subtitle')}
              </p>
            </div>

            {translatedServerError && (
              <div
                role="alert"
                className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{translatedServerError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField
                id="signup-name"
                label={t('signup.nameLabel')}
                error={fieldErrorKeys.name ? t(fieldErrorKeys.name) : ''}
                required
              >
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('signup.namePlaceholder')}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                id="signup-email"
                label={t('signup.emailLabel')}
                error={fieldErrorKeys.email ? t(fieldErrorKeys.email) : ''}
                required
              >
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('signup.emailPlaceholder')}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                id="signup-password"
                label={t('signup.passwordLabel')}
                hint={t('signup.passwordHint')}
                error={fieldErrorKeys.password ? t(fieldErrorKeys.password) : ''}
                required
              >
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('signup.passwordPlaceholder')}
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

              <FormField
                id="signup-confirm-password"
                label={t('signup.confirmPasswordLabel')}
                error={fieldErrorKeys.confirmPassword ? t(fieldErrorKeys.confirmPassword) : ''}
                required
              >
                <input
                  id="signup-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('signup.confirmPasswordPlaceholder')}
                  className={inputBaseClass}
                />
              </FormField>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  <span>{submitting ? t('signup.submittingBtn') : t('signup.submitBtn')}</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </Button>
              </div>
            </form>

            <div className="pt-5 border-t border-[#D6CFC2] flex flex-wrap items-center justify-between gap-2 text-sm text-[#585751]">
              <span>{t('signup.alreadyRegisteredPrompt')}</span>
              <Link
                to="/login"
                className="font-semibold text-[#713B3B] hover:underline underline-offset-4"
              >
                {t('signup.signInInsteadLink')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
