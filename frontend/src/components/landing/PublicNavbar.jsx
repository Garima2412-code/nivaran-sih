import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Menu, X, ArrowUpRight } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import Button from '../common/Button';
import { useAuth } from '../../hooks/useAuth';
import { LANGUAGES, PUBLIC_COPY } from '../../utils/i18n';
import { EDITORIAL_EASE } from '../../utils/motion';

export default function PublicNavbar({ lang = 'en', onChangeLang }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const t = PUBLIC_COPY[lang] || PUBLIC_COPY.en;
  const workspacePath = user?.role === 'citizen' ? '/citizen' : '/staff';

  const navItems = [
    { label: t.navHome, href: '/#top' },
    { label: t.navHowItWorks, href: '/#how-it-works' },
    { label: t.navFeatures, href: '/#features' },
    { label: t.navAbout, href: '/#about' },
    { label: t.navContact, href: '/#contact' },
  ];

  const handleNavClick = (e, href) => {
    setMobileOpen(false);
    const [path, hash] = href.split('#');
    if (location.pathname === '/' && hash) {
      e.preventDefault();
      if (hash === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (path === '/' && !hash) {
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#F6F3EC]/95 backdrop-blur-sm border-b border-[#D6CFC2]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="shrink-0 focus-visible:outline-2" aria-label="JanSahayAI Home">
          <BrandMark subtitle="Civic Grievance Platform" />
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="group relative py-1 text-sm font-medium text-[#242725] hover:text-[#713B3B] transition-colors"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#713B3B] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200"
              />
            </a>
          ))}
        </nav>

        {/* Desktop Utilities & Auth */}
        <div className="hidden lg:flex items-center gap-3">
          {onChangeLang && (
            <div className="flex items-center gap-1.5 border border-[#D6CFC2] bg-[#FAF8F4] px-2.5 py-1.5 rounded-[2px]">
              <Globe className="w-3.5 h-3.5 text-[#585751]" aria-hidden="true" />
              <label htmlFor="public-lang-select" className="sr-only">
                Select Language
              </label>
              <select
                id="public-lang-select"
                value={lang}
                onChange={(e) => onChangeLang(e.target.value)}
                className="bg-transparent text-xs font-medium text-[#242725] focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isAuthenticated ? (
            <>
              <Link to={workspacePath}>
                <Button variant="primary" size="sm">
                  <span>Open Workspace</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={logout}>
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  {t.navLogin}
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="primary" size="sm">
                  {t.navGetStarted}
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="lg:hidden p-2 border border-[#D6CFC2] bg-[#FAF8F4] text-[#242725] hover:border-[#242725] transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            className="lg:hidden overflow-hidden border-t border-[#D6CFC2] bg-[#FAF8F4]"
          >
            <div className="px-5 py-5 space-y-4">
              <div className="flex flex-col divide-y divide-[#E8E3D9] border-y border-[#E8E3D9]">
                {navItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className="py-3 text-sm font-medium text-[#242725] hover:text-[#713B3B]"
                  >
                    {item.label}
                  </a>
                ))}
              </div>

              {onChangeLang && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs uppercase tracking-[0.08em] text-[#585751] font-medium">
                    Language
                  </span>
                  <select
                    value={lang}
                    onChange={(e) => onChangeLang(e.target.value)}
                    aria-label="Language selector"
                    className="border border-[#C9C1B2] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#242725]"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                {isAuthenticated ? (
                  <>
                    <Link to={workspacePath} onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" size="md" className="w-full">
                        Workspace
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="md"
                      className="w-full"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                    >
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" size="md" className="w-full">
                        {t.navLogin}
                      </Button>
                    </Link>
                    <Link to="/signup" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" size="md" className="w-full">
                        {t.navGetStarted}
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
