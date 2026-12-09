import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Save } from 'lucide-react';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { getMyProfile, updateMyProfile } from '../../services/userService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { useTranslation } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const { language, t } = useTranslation();

  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((data) => {
        if (!active) return;
        if (!data || typeof data !== 'object' || !data._id) {
          setLoadError({ message: '' });
          return;
        }
        setProfile(data);
        setName(data.name || '');
        setEmail(data.email || '');
        updateUserProfile({
          _id: data._id,
          name: data.name,
          email: data.email,
          role: data.role,
          department: data.department || null,
        });
        setLoadError(null);
      })
      .catch((err) => {
        if (active) setLoadError({ message: extractApiError(err, '') });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [updateUserProfile]);

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = 'nameRequired';
    }
    if (!email.trim()) {
      errors.email = 'emailRequired';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'emailInvalid';
    }
    if (newPassword) {
      if (newPassword.length < 6) {
        errors.newPassword = 'passwordMin';
      }
      if (!currentPassword) {
        errors.currentPassword = 'currentPasswordRequired';
      }
      if (confirmPassword !== newPassword) {
        errors.confirmPassword = 'passwordMismatch';
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveSuccess(false);
    setSaveError('');
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
      };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const updated = await updateMyProfile(payload);
      setProfile(updated);
      setName(updated.name || '');
      setEmail(updated.email || '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      updateUserProfile({
        _id: updated._id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        department: updated.department || null,
      });
      setSaveSuccess(true);
    } catch (err) {
      setSaveError(extractApiError(err, t.profile.saveError));
    } finally {
      setSaving(false);
    }
  };

  const roleDisplay = t.common.roles[profile?.role || user?.role] || profile?.role || user?.role;

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          {t.profile.eyebrow}
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          {t.profile.heading}
        </h1>
        <p className="text-sm text-[#585751] mt-1 max-w-2xl">
          {t.profile.subtitle}
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError.message || t.profile.loadError}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label={t.profile.loadingLabel} rows={3} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Account Summary */}
          <aside className="lg:col-span-4 border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-5">
            <div className="border-b border-[#E8E3D9] pb-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                {t.profile.accountSummaryTitle}
              </p>
              <h2 className="font-heading text-lg font-semibold text-[#242725] mt-1">
                {profile?.name || user?.name}
              </h2>
              <p className="text-xs font-mono text-[#585751] mt-0.5 break-all">
                {profile?.email || user?.email}
              </p>
            </div>

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t.profile.roleLabel}
                </dt>
                <dd className="mt-0.5 font-mono text-xs uppercase tracking-[0.08em] text-[#242725]">
                  {roleDisplay}
                </dd>
              </div>
              {profile?.department?.name && (
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                    {t.profile.departmentLabel}
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#713B3B] font-medium">
                    {profile.department.name}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t.profile.memberSince}
                </dt>
                <dd className="mt-0.5 font-mono text-xs text-[#585751]">
                  {formatDate(profile?.createdAt, language)}
                </dd>
              </div>
            </dl>
          </aside>

          {/* Profile Edit Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-8 border border-[#D6CFC2] bg-[#FAF8F4] p-6 sm:p-8 space-y-6"
          >
            <div className="border-b border-[#E8E3D9] pb-3">
              <h2 className="font-heading text-lg font-semibold text-[#242725]">
                {t.profile.editProfileTitle}
              </h2>
            </div>

            {saveSuccess && (
              <div
                role="status"
                className="border border-[#B6D0BF] bg-[#E2ECE5]/60 px-4 py-3 text-sm text-[#2B533F] flex items-center gap-2.5 font-medium"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.profile.saveSuccess}</span>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField
                id="profile-name"
                label={t.profile.nameLabel}
                error={fieldErrors.name ? t.profile[fieldErrors.name] : ''}
                required
              >
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.profile.namePlaceholder}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                id="profile-email"
                label={t.profile.emailLabel}
                error={fieldErrors.email ? t.profile[fieldErrors.email] : ''}
                required
              >
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.profile.emailPlaceholder}
                  className={inputBaseClass}
                />
              </FormField>
            </div>

            <div className="pt-4 border-t border-[#E8E3D9] space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#242725]">
                    {t.profile.passwordSectionTitle}
                  </h3>
                  <p className="text-xs text-[#585751]">{t.profile.passwordSectionHint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? t.auth.hidePassword : t.auth.showPassword}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#585751] hover:text-[#242725] cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPasswords ? t.auth.hidePassword : t.auth.showPassword}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  id="profile-current-password"
                  label={t.profile.currentPasswordLabel}
                  error={
                    fieldErrors.currentPassword ? t.profile[fieldErrors.currentPassword] : ''
                  }
                >
                  <input
                    id="profile-current-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t.profile.currentPasswordPlaceholder}
                    className={inputBaseClass}
                  />
                </FormField>

                <FormField
                  id="profile-new-password"
                  label={t.profile.newPasswordLabel}
                  error={fieldErrors.newPassword ? t.profile[fieldErrors.newPassword] : ''}
                >
                  <input
                    id="profile-new-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t.profile.newPasswordPlaceholder}
                    className={inputBaseClass}
                  />
                </FormField>

                <FormField
                  id="profile-confirm-password"
                  label={t.profile.confirmPasswordLabel}
                  error={
                    fieldErrors.confirmPassword ? t.profile[fieldErrors.confirmPassword] : ''
                  }
                >
                  <input
                    id="profile-confirm-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t.profile.confirmPasswordPlaceholder}
                    className={inputBaseClass}
                  />
                </FormField>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8E3D9] flex justify-end">
              <Button type="submit" variant="primary" size="md" loading={saving}>
                <Save className="w-4 h-4" />
                <span>{saving ? t.profile.savingBtn : t.profile.saveBtn}</span>
              </Button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
}
