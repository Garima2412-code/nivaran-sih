import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Reveal } from '../common/Reveal';
import { EDITORIAL_EASE } from '../../utils/motion';
import { useLanguage } from '../../context/LanguageContext';
import { getCopy, normalizeLanguage } from '../../utils/i18n';

export default function WorkflowSection({ lang }) {
  const { language } = useLanguage();
  const activeLang = normalizeLanguage(lang ?? language);

  const localeCopy = getCopy(activeLang);
  const copy = localeCopy.workflow || localeCopy.landing?.workflow || {};
  const stages = copy.stages || [];

  const [selected, setSelected] = useState(0);

  useEffect(() => {
    setSelected(0);
  }, [activeLang]);

  const current = stages[selected] || stages[0];

  if (!current || stages.length === 0) {
    return null;
  }

  return (
    <section
      id="how-it-works"
      className="bg-[#242725] text-[#F6F3EC] border-b border-[#3A3E3B] py-20 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-12 border-b border-white/15">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
                {copy.eyebrow}
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#F6F3EC] mt-2 leading-tight">
                {copy.heading}
              </h2>
            </div>

            <div className="lg:col-span-5">
              <p className="text-sm text-[#B9B4AA] leading-relaxed">
                {copy.intro}
              </p>
            </div>
          </div>
        </Reveal>

        <div className="pt-12">
          <div className="relative">
            <div className="hidden lg:block h-[1px] bg-white/15 w-full relative mb-8">
              <motion.div
                className="h-[2px] bg-[#B56E55] -top-[0.5px] relative"
                animate={{
                  width: `${(selected / Math.max(stages.length - 1, 1)) * 100}%`,
                }}
                transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 lg:gap-4">
              {stages.map((item, idx) => {
                const isActive = idx === selected;
                const isPassed = idx < selected;

                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setSelected(idx)}
                    className={`text-left p-4 border transition-colors duration-200 cursor-pointer focus-visible:outline-2 ${
                      isActive
                        ? 'bg-[#F6F3EC] text-[#242725] border-[#F6F3EC]'
                        : isPassed
                        ? 'bg-[#2E322F] text-[#F6F3EC] border-[#A68B59]/60 hover:border-[#A68B59]'
                        : 'bg-transparent text-[#F6F3EC] border-white/15 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          isActive ? 'text-[#713B3B]' : 'text-[#A68B59]'
                        }`}
                      >
                        {item.step}
                      </span>

                      <span
                        className={`w-2 h-2 ${
                          isActive
                            ? 'bg-[#713B3B]'
                            : isPassed
                            ? 'bg-[#A68B59]'
                            : 'bg-white/20'
                        }`}
                      />
                    </div>

                    <p className="font-heading text-sm font-semibold leading-snug">
                      {item.title}
                    </p>

                    <p
                      className={`text-xs mt-1 ${
                        isActive ? 'text-[#585751]' : 'text-[#B9B4AA]'
                      }`}
                    >
                      {item.short}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 border border-white/15 bg-[#2B2F2C] p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeLang}-${current.step}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
              >
                <div className="lg:col-span-7 space-y-2">
                  <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#E3A98F]">
                    {copy.stage} {current.step} {copy.of} {String(stages.length).padStart(2, '0')} — {current.title}
                  </p>

                  <p className="text-base sm:text-lg text-[#F6F3EC] leading-relaxed">
                    {current.detail}
                  </p>
                </div>

                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-6">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#B9B4AA] mb-2">
                    {copy.contract}
                  </p>

                  <code className="block font-mono text-xs text-[#E8E3D9] bg-[#242725] border border-white/10 px-3.5 py-3">
                    {current.payload}
                  </code>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
