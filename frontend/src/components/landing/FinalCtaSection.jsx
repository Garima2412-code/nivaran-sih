import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../common/Button';
import { Reveal } from '../common/Reveal';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';

export default function FinalCtaSection() {
  const { isAuthenticated, user } = useAuth();
  const { copy, t } = useLanguage();

  const cta = copy?.finalCta || copy?.landing?.finalCta || {};

  const primaryPath = isAuthenticated
    ? user?.role === 'citizen'
      ? '/citizen/lodge'
      : '/staff'
    : '/signup';

  return (
    <section className="bg-[#713B3B] text-[#F6F3EC] py-18 lg:py-22 border-b border-[#5A2D2D]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E8E3D9]/80">
                {cta.eyebrow || t('landing.finalCta.eyebrow')}
              </p>

              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] leading-tight text-[#FFFFFF]">
                {cta.heading || cta.headline || t('landing.finalCta.headline')}
              </h2>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <Link to={primaryPath}>
                <Button variant="secondary" size="lg">
                  <span>
                    {isAuthenticated
                      ? cta.goToWorkspace || t('landing.finalCta.goToWorkspace')
                      : cta.createAccount || t('landing.finalCta.createAccount')}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>

              <Link to="/track">
                <Button variant="outlineLight" size="lg">
                  {cta.trackGrievance || t('landing.finalCta.trackGrievance')}
                </Button>
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
