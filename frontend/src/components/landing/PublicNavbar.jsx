import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import Button from '../common/Button';
import LanguageSelector from '../common/LanguageSelector';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { EDITORIAL_EASE } from '../../utils/motion';

export default function PublicNavbar({ lang, onChangeLang }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const { language, changeLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const activeLang = lang ?? language;
  const handleChangeLang = onChangeLang ?? changeLanguage;
  const workspacePath = user?.role === 'citizen' ? '/citizen' : '/staff';

  const navItems = [
    { label: t('nav.home'), href: '/#top' },
    { label: t('nav.howItWorks'), href: '/#how-it-works' },
    { label: t('nav.features'), href: '/#features' },
    { label: t('nav.about'), href: '/#about' },
    { label: t('nav.contact'), href: '/#contact' },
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
        <Link to="/" className="shrink-0 focus-visible:outline-2" aria-label={t('common.homeAria')}>
          <BrandMark subtitle={t('common.brandSubtitle')} />
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label={t('nav.primaryAria')}>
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
          <LanguageSelector
            id="public-lang-select"
            value={activeLang}
            onChange={handleChangeLang}
          />

          {isAuthenticated ? (
            <>
              <Link to={workspacePath}>
                <Button variant="primary" size="sm">
                  <span>{t('nav.openWorkspace')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={logout}>
                {t('nav.signOut')}
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  {t('nav.login')}
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="primary" size="sm">
                  {t('nav.getStarted')}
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
          aria-label={mobileOpen ? t('common.closeMenuAria') : t('common.openMenuAria')}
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

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs uppercase tracking-[0.08em] text-[#585751] font-medium">
                  {t('common.languageLabel')}
                </span>
                <LanguageSelector
                  id="public-mobile-lang-select"
                  value={activeLang}
                  onChange={handleChangeLang}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                {isAuthenticated ? (
                  <>
                    <Link to={workspacePath} onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" size="md" className="w-full">
                        {t('nav.workspace')}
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
                      {t('nav.signOut')}
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" size="md" className="w-full">
                        {t('nav.login')}
                      </Button>
                    </Link>
                    <Link to="/signup" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" size="md" className="w-full">
                        {t('nav.getStarted')}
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
