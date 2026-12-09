import React from 'react';
import { Link } from 'react-router-dom';
import BrandMark from '../common/BrandMark';
import { useLanguage } from '../../context/LanguageContext';

export default function PublicFooter() {
  const { t } = useLanguage();

  const tr = (primary, fallback, params) => {
    const value = t(primary, params);
    return value === primary ? t(fallback, params) : value;
  };

  return (
    <footer id="contact" className="bg-[#242725] text-[#D6CFC2] pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">

          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-4">
            <BrandMark
              inverted
              subtitle={tr('common.brandSubtitleLong', 'footer.subtitle')}
            />
            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              {t('footer.summary')}
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              {tr('footer.navigationHeading', 'footer.navHeading')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/#top" className="hover:text-[#FFFFFF] transition-colors">
                  {t('nav.home')}
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-[#FFFFFF] transition-colors">
                  {t('nav.howItWorks')}
                </a>
              </li>
              <li>
                <a href="/#features" className="hover:text-[#FFFFFF] transition-colors">
                  {tr('footer.capabilitiesLink', 'nav.features')}
                </a>
              </li>
              <li>
                <a href="/#about" className="hover:text-[#FFFFFF] transition-colors">
                  {t('nav.about')}
                </a>
              </li>
              <li>
                <Link to="/track" className="hover:text-[#FFFFFF] transition-colors">
                  {tr('footer.trackGrievanceLink', 'footer.navTrack')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Access & Platform */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              {t('footer.accessHeading')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/login" className="hover:text-[#FFFFFF] transition-colors">
                  {t('footer.citizenStaffLogin')}
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#FFFFFF] transition-colors">
                  {tr('footer.citizenRegistration', 'footer.citizenReg')}
                </Link>
              </li>
              <li>
                <Link to="/citizen/lodge" className="hover:text-[#FFFFFF] transition-colors">
                  {tr('footer.lodgeGrievanceLink', 'footer.lodgeGrievance')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Project & Contact Information */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              {tr('footer.platformContactHeading', 'footer.contactHeading')}
            </h3>
            <ul className="space-y-2 text-sm text-[#B9B4AA]">
              <li>{tr('footer.projectTag', 'footer.projectInfo')}</li>
              <li>{tr('footer.architectureTag', 'footer.architectureInfo')}</li>
              <li>
                {tr('footer.supportDeskLabel', 'footer.supportDesk')}{' '}
                <a
                  href="mailto:support@jansahayai.local"
                  className="text-[#F6F3EC] underline underline-offset-4 hover:text-[#E3A98F]"
                >
                  support@jansahayai.local
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Governance & Accessibility Strip */}
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9B968C]">
          <p>
            {t('footer.copyright', { year: new Date().getFullYear() })}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="/#about" className="hover:text-[#F6F3EC] transition-colors">
              {tr('footer.privacyLink', 'footer.privacyHandling')}
            </a>
            <a href="/#features" className="hover:text-[#F6F3EC] transition-colors">
              {tr('footer.accessibilityLink', 'footer.accessibilityCommitment')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
