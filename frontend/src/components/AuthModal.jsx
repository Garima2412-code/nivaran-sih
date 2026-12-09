import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Lock,
  Mail,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LogIn,
  UserPlus
} from 'lucide-react';
import { loginUser, registerUser } from '../utils/api';

export default function AuthModal({
  isOpen,
  onClose,
  initialRole = 'citizen',
  initialIsRegister = false,
  onLoginSuccess,
  t
}) {
  const [role, setRole] = useState(initialRole);
  const [isRegister, setIsRegister] = useState(initialIsRegister);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const userData =
        isRegister && role === 'citizen'
          ? await registerUser(name.trim(), email.trim(), password)
          : await loginUser(email.trim(), password);

      setSuccessMsg(`${t.welcomeLabel} ${userData.name}`);
      onLoginSuccess(userData);
      setTimeout(() => {
        onClose();
        setSuccessMsg('');
        setPassword('');
      }, 400);
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs font-sans">
      <div className="bg-white border border-slate-300 w-full max-w-md rounded-lg p-6 text-slate-900 shadow-2xl relative">

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded bg-[#0F2E5A] text-amber-300 font-bold mb-2 shadow-xs">
            {role === 'officer' ? (
              <ShieldCheck className="w-5 h-5" />
            ) : isRegister ? (
              <UserPlus className="w-5 h-5" />
            ) : (
              <LogIn className="w-5 h-5" />
            )}
          </div>

          <h3 className="text-lg font-extrabold font-heading text-[#0F2E5A]">
            {role === 'officer'
              ? t.authOfficerSignIn
              : isRegister
              ? t.authCitizenSignUp
              : t.authCitizenSignIn}
          </h3>
          <p className="text-slate-600 text-xs mt-0.5">
            {role === 'officer' ? t.authOfficerSubtitle : t.authCitizenSubtitle}
          </p>
        </div>

        {/* Role Tab Switcher */}
        <div className="flex bg-slate-100 p-1 rounded mb-5 border border-slate-300 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setRole('citizen');
              setIsRegister(false);
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded transition flex items-center justify-center space-x-1 ${
              role === 'citizen'
                ? 'bg-[#0F2E5A] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{t.authCitizenPortal}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('officer');
              setIsRegister(false);
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded transition flex items-center justify-center space-x-1 ${
              role === 'officer'
                ? 'bg-[#0F2E5A] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t.authOfficerAdminPortal}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 bg-rose-50 border border-rose-300 text-rose-800 p-2.5 rounded text-xs flex items-center space-x-1.5 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 bg-emerald-50 border border-emerald-300 text-emerald-800 p-2.5 rounded text-xs flex items-center space-x-1.5 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {isRegister && role === 'citizen' && (
            <div>
              <label className="block text-slate-700 font-bold mb-1">{t.authFullName}</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded py-2 pl-9 pr-3 text-slate-900 placeholder-slate-400 focus:border-[#0F2E5A] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-700 font-bold mb-1">
              {role === 'officer' ? t.authOfficerEmailLabel : t.authEmailLabel}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                placeholder={
                  role === 'officer' ? 'admin@nivaran.gov.in' : 'citizen@example.com'
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded py-2 pl-9 pr-3 text-slate-900 placeholder-slate-400 focus:border-[#0F2E5A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">{t.authPasswordLabel}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded py-2 pl-9 pr-3 text-slate-900 placeholder-slate-400 focus:border-[#0F2E5A] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#D97706] hover:bg-[#C2410C] disabled:opacity-60 text-white font-extrabold py-2.5 rounded shadow-xs transition flex items-center justify-center space-x-1.5 text-xs mt-2"
          >
            <span>
              {submitting
                ? t.authSigningIn
                : isRegister
                ? t.authCreateAccountBtn
                : t.authSignInBtn}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Footer Mode Switcher */}
        {role === 'citizen' && (
          <div className="mt-4 text-center text-slate-600 text-xs">
            {isRegister ? (
              <p>
                {t.authAlreadyAccount}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setErrorMsg('');
                  }}
                  className="text-[#0F2E5A] font-bold underline"
                >
                  {t.authSignInLink}
                </button>
              </p>
            ) : (
              <p>
                {t.authNewToPortal}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setErrorMsg('');
                  }}
                  className="text-[#D97706] font-bold underline"
                >
                  {t.authCreateAccountLink}
                </button>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
