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
import NotificationBellDropdown from '../components/citizen/NotificationBellDropdown';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../context/LanguageContext';
import { useCitizenNotifications } from '../context/NotificationContext';
import { EDITORIAL_EASE } from '../utils/motion';

export default function WorkspaceLayout() {
  const { user, isStaff, logout } = useAuth();
  const { t } = useLanguage();
  const { unreadCount } = useCitizenNotifications();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const tr = (primary, fallback, params) => {
    const value = t(primary, params);
    return value === primary ? t(fallback, params) : value;
  };

  const citizenLinks = [
    {
      to: '/citizen',
      label: tr('workspace.citizenLinks.overview', 'nav.overview'),
      icon: LayoutDashboard,
      end: true,
    },
    {
      to: '/citizen/lodge',
      label: tr('workspace.citizenLinks.lodge', 'nav.lodgeGrievance'),
      icon: FilePlus2,
    },
    {
      to: '/citizen/grievances',
      label: tr('workspace.citizenLinks.grievances', 'nav.myGrievances'),
      icon: ListChecks,
    },
    {
      to: '/citizen/notifications',
      label: tr('workspace.citizenLinks.notifications', 'nav.notifications'),
      icon: Bell,
      badge: unreadCount,
    },
    {
      to: '/citizen/profile',
      label: tr('workspace.citizenLinks.profile', 'nav.profile'),
      icon: UserCircle2,
    },
  ];

  const staffLinks = [
    {
      to: '/staff',
      label: t('workspace.staffLinks.commandCenter'),
      icon: LayoutDashboard,
      end: true,
    },
    {
      to: '/staff/grievances',
      label: t('workspace.staffLinks.allGrievances'),
      icon: ClipboardList,
    },
    {
      to: '/staff/departments',
      label: t('workspace.staffLinks.departments'),
      icon: Building2,
    },
  ];

  const navLinks = isStaff ? staffLinks : citizenLinks;
  const roleDisplay = user?.role
    ? tr(`common.roles.${user.role}`, 'nav.roleLabel')
    : '';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderLinks = (onNavigate) => (
    <nav
      className="space-y-1"
      aria-label={tr('workspace.navAria', 'nav.workspaceNavigation')}
    >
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
                <span className="flex-1">{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#713B3B] text-[#FAF8F4] rounded-full">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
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
            <Link to="/" aria-label={t('common.homeAria')}>
              <BrandMark inverted compact />
            </Link>
          </div>

          <div className="px-5 py-5 border-b border-white/10">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#A68B59] font-semibold">
              {tr('workspace.signedInAs', 'nav.signedInAs')}
            </p>
            <p className="text-sm font-medium text-[#FFFFFF] mt-1 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-[#B9B4AA] truncate">
              {user?.email}
            </p>
            <span className="inline-block mt-2.5 px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.12em] bg-white/10 text-[#E8E3D9] border border-white/15">
              {tr('workspace.rolePrefix', 'nav.roleLabel')}: {roleDisplay}
            </span>
          </div>

          <div className="py-5">{renderLinks()}</div>
        </div>

        <div className="p-5 border-t border-white/10 space-y-3">
          <div className="pb-2 border-b border-white/10">
            <LanguageSelector
              id="workspace-lang-select"
              variant="dark"
              showLabel
            />
          </div>

          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-[#B9B4AA] hover:text-[#F6F3EC] py-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('workspace.publicPortal', 'nav.publicPortal')}</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs font-medium text-[#E3A98F] hover:text-[#FFFFFF] py-1 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{tr('workspace.signOut', 'nav.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#242725] text-[#F6F3EC] border-b border-white/15">
        <div className="px-4 h-14 flex items-center justify-between gap-2">
          <Link to="/" aria-label={t('common.homeAria')}>
            <BrandMark inverted compact />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            {!isStaff && <NotificationBellDropdown variant="dark" />}
            <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#A68B59]">
              {roleDisplay}
            </span>

            <LanguageSelector
              id="workspace-mobile-lang-select"
              variant="dark"
            />

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={
                mobileOpen
                  ? tr('workspace.closeWorkspaceMenuAria', 'nav.closeWorkspaceMenu')
                  : tr('workspace.openWorkspaceMenuAria', 'nav.openWorkspaceMenu')
              }
              className="p-1.5 border border-white/20 text-[#F6F3EC]"
            >
              {mobileOpen
                ? <X className="w-5 h-5" />
                : <Menu className="w-5 h-5" />}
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
                <p className="text-[#B9B4AA]">{user?.email}</p>
                <p className="text-[#B9B4AA] mt-1">
                  {tr('workspace.rolePrefix', 'nav.roleLabel')}: {roleDisplay}
                </p>
              </div>

              <div className="py-3">
                {renderLinks(() => setMobileOpen(false))}
              </div>

              <div className="px-4 py-3 border-t border-white/10 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-[0.08em] text-[#B9B4AA] font-medium">
                    {t('common.languageLabel')}
                  </span>
                  <LanguageSelector
                    id="workspace-mobile-menu-lang-select"
                    variant="dark"
                  />
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <Link
                    to="/"
                    onClick={() => setMobileOpen(false)}
                    className="text-[#B9B4AA] hover:text-[#F6F3EC]"
                  >
                    {tr('workspace.publicPortal', 'nav.publicPortal')}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-[#E3A98F] font-medium cursor-pointer"
                  >
                    {tr('workspace.signOut', 'nav.signOut')}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        {!isStaff && (
          <div className="hidden lg:flex items-center justify-end px-8 pt-5 pb-1 max-w-6xl mx-auto">
            <NotificationBellDropdown variant="light" />
          </div>
        )}
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
