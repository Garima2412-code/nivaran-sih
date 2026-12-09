import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Search } from 'lucide-react';
import Button from '../common/Button';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { TRANSLATIONS, normalizeLanguage } from '../../utils/i18n';
import { EDITORIAL_EASE } from '../../utils/motion';

const STAGES = ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export default function HeroSection({ lang }) {
  const { isAuthenticated, user } = useAuth();
  const { language, t } = useLanguage();
  const activeLang = normalizeLanguage(lang ?? language);
  const heroCopy = TRANSLATIONS[activeLang]?.landing?.hero || TRANSLATIONS.en.landing.hero;
  const demoCases = heroCopy.demoCases;
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveCaseIndex((prev) => (prev + 1) % demoCases.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [demoCases.length]);

  const currentCase = demoCases[activeCaseIndex] || demoCases[0];
  const currentStageKey = STAGES[currentCase.stage] || 'SUBMITTED';
  const lodgeTarget =
    isAuthenticated && user?.role === 'citizen'
      ? '/citizen/lodge'
      : isAuthenticated
      ? '/staff'
      : '/login';

  return (
    <section
      id="top"
      className="relative bg-[#F6F3EC] border-b border-[#D6CFC2] overflow-hidden"
    >
      {/* Subtle architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #D6CFC2 1px, transparent 1px), linear-gradient(to bottom, #D6CFC2 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'linear-gradient(to bottom, black 35%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 35%, transparent 100%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              className="inline-flex items-center gap-3 border-b border-[#A68B59] pb-1.5"
            >
              <span className="w-2 h-2 bg-[#713B3B]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#585751]">
                {heroCopy.eyebrow}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.06, ease: EDITORIAL_EASE }}
              className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] text-[#242725] max-w-2xl"
            >
              {heroCopy.headline}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: EDITORIAL_EASE }}
              className="text-base sm:text-lg text-[#585751] leading-relaxed max-w-xl"
            >
              {heroCopy.subhead}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center gap-4 pt-1"
            >
              <Link to={lodgeTarget}>
                <Button variant="primary" size="lg">
                  <span>{heroCopy.ctaLodge}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>

              <Link to="/track">
                <Button variant="outline" size="lg">
                  <Search className="w-4 h-4" />
                  <span>{heroCopy.ctaTrack}</span>
                </Button>
              </Link>
            </motion.div>

            {/* Editorial Metadata Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3, ease: EDITORIAL_EASE }}
              className="pt-6 border-t border-[#D6CFC2] grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-2xl"
            >
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#77766F] font-semibold">
                  {heroCopy.metaIntakeLabel}
                </p>
                <p className="text-sm font-medium text-[#242725] mt-1">
                  {heroCopy.metaIntakeValue}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#77766F] font-semibold">
                  {heroCopy.metaRoutingLabel}
                </p>
                <p className="text-sm font-medium text-[#242725] mt-1">
                  {heroCopy.metaRoutingValue}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#77766F] font-semibold">
                  {heroCopy.metaAccountabilityLabel}
                </p>
                <p className="text-sm font-medium text-[#242725] mt-1">
                  {heroCopy.metaAccountabilityValue}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Bespoke Civic Lifecycle Schematic */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: EDITORIAL_EASE }}
            className="lg:col-span-5"
          >
            <div className="bg-[#242725] text-[#F6F3EC] border border-[#242725] p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#A68B59] font-semibold">
                    {heroCopy.schematicEyebrow}
                  </p>
                  <p className="font-heading text-sm font-medium text-[#F6F3EC] mt-0.5">
                    {heroCopy.schematicTitle}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {demoCases.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveCaseIndex(idx)}
                      aria-label={t('landing.hero.sampleCaseAria', { index: idx + 1 })}
                      className={`h-1.5 transition-all duration-300 cursor-pointer ${
                        idx === activeCaseIndex ? 'w-6 bg-[#B56E55]' : 'w-2.5 bg-white/25 hover:bg-white/45'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Stage 1: Citizen Input */}
              <div className="pt-5 pb-4 border-b border-white/10">
                <div className="flex items-center justify-between text-[11px] text-[#B9B4AA] uppercase tracking-[0.1em] mb-2">
                  <span>{heroCopy.stage1Label}</span>
                  <span className="font-mono text-[#A68B59]">{heroCopy.stage1Badge}</span>
                </div>
                <motion.p
                  key={`${activeLang}-${activeCaseIndex}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                  className="font-editorial text-lg leading-snug text-[#F6F3EC]"
                >
                  {currentCase.raw}
                </motion.p>
              </div>

              {/* SVG Connector */}
              <div className="py-2 flex items-center justify-between text-[10px] font-mono text-[#B9B4AA]">
                <svg className="w-full h-7" viewBox="0 0 360 28" fill="none" aria-hidden="true">
                  <line x1="18" y1="0" x2="18" y2="14" stroke="#A68B59" strokeWidth="1.2" />
                  <line x1="18" y1="14" x2="342" y2="14" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                  <motion.line
                    key={`line-${activeCaseIndex}`}
                    x1="18"
                    y1="14"
                    x2="342"
                    y2="14"
                    stroke="#B56E55"
                    strokeWidth="1.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, ease: EDITORIAL_EASE }}
                  />
                  <circle cx="18" cy="14" r="3" fill="#A68B59" />
                  <circle cx="180" cy="14" r="3" fill="#B56E55" />
                  <circle cx="342" cy="14" r="3" fill="#F6F3EC" />
                </svg>
              </div>

              {/* Stage 2: Structured Routing Output */}
              <motion.div
                key={`struct-${activeLang}-${activeCaseIndex}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
                className="grid grid-cols-2 gap-px bg-white/10 border border-white/10"
              >
                <div className="bg-[#2B2F2C] p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#B9B4AA]">
                    {heroCopy.categoryLabel}
                  </p>
                  <p className="text-sm font-medium text-[#F6F3EC] mt-1">
                    {currentCase.category}
                  </p>
                </div>
                <div className="bg-[#2B2F2C] p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#B9B4AA]">
                    {heroCopy.assignedUnitLabel}
                  </p>
                  <p className="text-sm font-medium text-[#E3A98F] mt-1">
                    {currentCase.department}
                  </p>
                </div>
                <div className="bg-[#2B2F2C] p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#B9B4AA]">
                    {heroCopy.priorityLabel}
                  </p>
                  <p className="text-sm font-medium text-[#F6F3EC] mt-1">
                    {t(`common.priority.${currentCase.priority}`)}
                  </p>
                </div>
                <div className="bg-[#2B2F2C] p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#B9B4AA]">
                    {heroCopy.targetSlaLabel}
                  </p>
                  <p className="text-sm font-mono tabular-nums text-[#F6F3EC] mt-1">
                    {currentCase.sla}
                  </p>
                </div>
              </motion.div>

              {/* Stage 3: Lifecycle Ledger */}
              <div className="pt-5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#B9B4AA] mb-3">
                  <span>{heroCopy.stage3Label}</span>
                  <span className="font-mono text-[#F6F3EC]">
                    {t(`common.status.${currentStageKey}`)}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {STAGES.map((stage, idx) => {
                    const active = idx <= currentCase.stage;
                    const isCurrent = idx === currentCase.stage;
                    return (
                      <div key={stage} className="space-y-1.5">
                        <div
                          className={`h-1.5 transition-colors duration-300 ${
                            isCurrent
                              ? 'bg-[#B56E55]'
                              : active
                              ? 'bg-[#A68B59]'
                              : 'bg-white/15'
                          }`}
                        />
                        <p
                          className={`text-[9px] font-mono truncate ${
                            isCurrent ? 'text-[#F6F3EC]' : 'text-[#9B968C]'
                          }`}
                        >
                          {t(`common.status.${stage}`)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
