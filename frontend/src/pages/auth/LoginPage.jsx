import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import BrandMark from '../../components/common/BrandMark';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { useAuth } from '../../hooks/useAuth';
import { pageTransition } from '../../utils/motion';

export default function LoginPage() {
  const { login, isAuthenticated, user, sessionNotice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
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

    const fallback = result.user.role === 'citizen' ? '/citizen' : '/staff';
    navigate(location.state?.from || fallback, { replace: true });
  };

  return (
    <motion.div
      {...pageTransition}
      className="min-h-screen bg-[#F6F3EC] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Institutional Panel */}
      <div className="lg:col-span-5 bg-[#242725] text-[#F6F3EC] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#3A3E3B]">
        <div className="space-y-8">
          <Link to="/" aria-label="Return to JanSahayAI Home">
            <BrandMark inverted subtitle="Civic Grievance Platform" />
          </Link>

          <div className="space-y-4 pt-6 border-t border-white/15">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              Unified Portal Access
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl leading-tight text-[#FFFFFF]">
              Sign in to file, inspect, or resolve civic grievances.
            </h1>
            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              JanSahayAI authenticates citizens, department officers, and administrators through a single JWT-secured gateway and routes each account to its designated workspace.
            </p>
          </div>
        </div>

        <div className="pt-10 space-y-2 border-t border-white/10 mt-10 text-xs text-[#B9B4AA]">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#A68B59] font-semibold">
            Role-Based Routing
          </p>
          <p className="leading-relaxed">
            Citizen accounts open the grievance lodging and tracking workspace; officer and administrator accounts open the departmental operations console.
          </p>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
              Account Sign In
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725]">
              Welcome back
            </h2>
            <p className="text-sm text-[#585751]">
              Enter your registered email and password to continue.
            </p>
          </div>

          {(sessionNotice || serverError) && (
            <div
              role="alert"
              className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError || sessionNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <FormField
              id="login-email"
              label="Email Address"
              error={fieldErrors.email}
              required
            >
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              id="login-password"
              label="Password"
              error={fieldErrors.password}
              required
            >
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${inputBaseClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                <span>Keep session signed in on this device</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <div className="pt-5 border-t border-[#D6CFC2] flex flex-wrap items-center justify-between gap-2 text-sm text-[#585751]">
            <span>New citizen to JanSahayAI?</span>
            <Link
              to="/signup"
              className="font-semibold text-[#713B3B] hover:underline underline-offset-4"
            >
              Create Citizen Account
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
