import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import BrandMark from '../../components/common/BrandMark';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { useAuth } from '../../hooks/useAuth';
import { pageTransition } from '../../utils/motion';

export default function SignupPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'citizen' ? '/citizen' : '/staff', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = 'Full name is required.';
    }
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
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

  return (
    <motion.div
      {...pageTransition}
      className="min-h-screen bg-[#F6F3EC] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Editorial Context */}
      <div className="lg:col-span-5 bg-[#242725] text-[#F6F3EC] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#3A3E3B]">
        <div className="space-y-8">
          <Link to="/" aria-label="Return to JanSahayAI Home">
            <BrandMark inverted subtitle="Civic Grievance Platform" />
          </Link>

          <div className="space-y-4 pt-6 border-t border-white/15">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              Citizen Registration
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl leading-tight text-[#FFFFFF]">
              Create a verified citizen account to lodge and track issues.
            </h1>
            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              Registration assigns the standard citizen role automatically, granting immediate access to AI-assisted grievance submission, timeline tracking, and plain-language status notifications.
            </p>
          </div>
        </div>

        <div className="pt-10 border-t border-white/10 mt-10 text-xs text-[#B9B4AA] space-y-1.5">
          <p className="font-semibold text-[#F6F3EC]">Privacy &amp; Data Scope</p>
          <p>
            Only your full name, email address, and encrypted password credential are required to register.
          </p>
        </div>
      </div>

      {/* Right Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
              New Account
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725]">
              Register as a Citizen
            </h2>
            <p className="text-sm text-[#585751]">
              All fields below are validated directly against the platform registration service.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField
              id="signup-name"
              label="Full Name"
              error={fieldErrors.name}
              required
            >
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Anita Sharma"
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              id="signup-email"
              label="Email Address"
              error={fieldErrors.email}
              required
            >
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              id="signup-password"
              label="Password"
              hint="Minimum 6 characters"
              error={fieldErrors.password}
              required
            >
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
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

            <FormField
              id="signup-confirm-password"
              label="Confirm Password"
              error={fieldErrors.confirmPassword}
              required
            >
              <input
                id="signup-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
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
                <span>{submitting ? 'Creating Account...' : 'Create Citizen Account'}</span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </Button>
            </div>
          </form>

          <div className="pt-5 border-t border-[#D6CFC2] flex flex-wrap items-center justify-between gap-2 text-sm text-[#585751]">
            <span>Already registered?</span>
            <Link
              to="/login"
              className="font-semibold text-[#713B3B] hover:underline underline-offset-4"
            >
              Sign In Instead
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
