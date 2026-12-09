import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  FilePlus2,
  ListChecks,
  Bell,
  UserCircle2,
  Building2,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import BrandMark from '../components/common/BrandMark';
import LanguageSelector from '../components/common/LanguageSelector';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../utils/i18n';
import { EDITORIAL_EASE } from '../utils/motion';

export default function WorkspaceLayout() {
  const { user, isStaff, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const citizenLinks = [
    { to: '/citizen', label: t.nav.overview, icon: LayoutDashboard, end: true },
    { to: '/citizen/lodge', label: t.nav.lodgeGrievance, icon: FilePlus2 },
    { to: '/citizen/grievances', label: t.nav.myGrievances, icon: ListChecks },
    { to: '/citizen/notifications', label: t.nav.notifications, icon: Bell },
    { to: '/citizen/profile', label: t.nav.profile, icon: UserCircle2 },
  ];

  const staffLinks = [
    { to: '/staff', label: t.nav.commandCenter, icon: LayoutDashboard, end: true },
    { to: '/staff/grievances', label: t.nav.allGrievances, icon: ClipboardList },
    { to: '/staff/departments', label: t.nav.departmentsSla, icon: Building2 },
  ];

  const navLinks = isStaff ? staffLinks : citizenLinks;
  const roleDisplay = t.common.roles[user?.role] || user?.role;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderLinks = (onNavigate) => (
    <nav className="space-y-1" aria-label="Workspace Navigation">
      {navLinks.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `relative flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[#F6F3EC] bg-white/10'
                  : 'text-[#B9B4AA] hover:text-[#F6F3EC] hover:bg-white/5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="workspace-nav-indicator"
                    transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                    className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#B56E55]"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#242725] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-[#242725] text-[#F6F3EC] flex-col justify-between border-r border-[#3A3E3B] sticky top-0 h-screen">
        <div className="overflow-y-auto">
          <div className="px-5 h-16 flex items-center border-b border-white/15">
            <Link to="/" aria-label="JanSahayAI Home">
              <BrandMark inverted compact />
            </Link>
          </div>

          <div className="px-5 py-5 border-b border-white/10">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#A68B59] font-semibold">
              {t.nav.signedInAs}
            </p>
            <p className="text-sm font-medium text-[#FFFFFF] mt-1 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-[#B9B4AA] truncate">{user?.email}</p>
            <span className="inline-block mt-2.5 px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.12em] bg-white/10 text-[#E8E3D9] border border-white/15">
              {t.nav.roleLabel}: {roleDisplay}
            </span>
          </div>

          <div className="py-5">{renderLinks()}</div>
        </div>

        <div className="p-5 border-t border-white/10 space-y-3">
          <LanguageSelector
            id="workspace-lang-select"
            variant="dark"
            label={t.common.selectLanguage}
            className="w-full justify-between"
          />
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-[#B9B4AA] hover:text-[#F6F3EC] py-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.nav.publicPortal}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs font-medium text-[#E3A98F] hover:text-[#FFFFFF] py-1 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#242725] text-[#F6F3EC] border-b border-white/15">
        <div className="px-4 h-14 flex items-center justify-between gap-2">
          <Link to="/" aria-label="JanSahayAI Home">
            <BrandMark inverted compact />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSelector
              id="workspace-mobile-lang-select"
              variant="dark"
              label={t.common.selectLanguage}
            />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? t.nav.closeWorkspaceMenu : t.nav.openWorkspaceMenu}
              className="p-1.5 border border-white/20 text-[#F6F3EC]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="overflow-hidden border-t border-white/15 bg-[#2B2F2C]"
            >
              <div className="px-4 py-3 border-b border-white/10 text-xs">
                <p className="font-medium text-[#FFFFFF]">{user?.name}</p>
                <p className="text-[#B9B4AA]">
                  {t.nav.roleLabel}: {roleDisplay}
                </p>
              </div>
              <div className="py-3">{renderLinks(() => setMobileOpen(false))}</div>
              <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between text-xs">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="text-[#B9B4AA] hover:text-[#F6F3EC]"
                >
                  {t.nav.publicPortal}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-[#E3A98F] font-medium"
                >
                  {t.nav.signOut}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
