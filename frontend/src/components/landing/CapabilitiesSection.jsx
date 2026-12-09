import React, { useState } from 'react';
import { Reveal } from '../common/Reveal';
import {
  STATUS_META,
  getPlainStatusExplanation,
} from '../../utils/grievanceHelpers';
import { useLanguage } from '../../context/LanguageContext';
import { getCopy, normalizeLanguage } from '../../utils/i18n';

export default function CapabilitiesSection({ lang }) {
  const { language, t } = useLanguage();
  const activeLang = normalizeLanguage(lang ?? language);
  const localeCopy = getCopy(activeLang);

  const copy =
    localeCopy.capabilities ||
    localeCopy.landing?.capabilities ||
    {};

  const samples = copy.translatorSamples || [];
  const [sampleIdx, setSampleIdx] = useState(1);

  const activeSample = samples[sampleIdx] || samples[0] || {
    status: 'SUBMITTED',
    department: '',
    note: '',
  };

  const statusMeta =
    STATUS_META[activeSample.status] || STATUS_META.SUBMITTED;

  const statusLabel =
    t(`common.status.${activeSample.status}`) || statusMeta.label;

  return (
    <section id="features" className="bg-[#F6F3EC] border-b border-[#D6CFC2] py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal>
          <div className="max-w-3xl pb-12 border-b border-[#D6CFC2]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
              {copy.eyebrow}
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] mt-2 leading-tight">
              {copy.heading}
            </h2>
          </div>
        </Reveal>

        <div className="divide-y divide-[#D6CFC2]">
          {(copy.bands || []).map((band, idx) => {
            const isEven = idx % 2 === 1;

            return (
              <Reveal key={band.code} delay={0.04}>
                <div className="py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                  <div className={`lg:col-span-5 ${isEven ? 'lg:order-2' : ''}`}>
                    <div className="flex items-center gap-3 text-xs font-mono text-[#713B3B] mb-2">
                      <span>{band.code}</span>
                      <span className="h-[1px] w-8 bg-[#A68B59]" aria-hidden="true" />
                      <span className="uppercase tracking-[0.12em] font-sans font-semibold text-[#585751]">
                        {band.eyebrow}
                      </span>
                    </div>
                    <h3 className="font-heading text-2xl font-semibold text-[#242725] leading-snug">
                      {band.title}
                    </h3>
                  </div>

                  <div className={`lg:col-span-7 space-y-5 ${isEven ? 'lg:order-1' : ''}`}>
                    <p className="text-base text-[#585751] leading-relaxed">
                      {band.description}
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#E8E3D9] pt-4">
                      {(band.highlights || []).map((item) => (
                        <li key={item} className="text-xs font-medium text-[#242725] leading-relaxed">
                          <span className="inline-block w-1.5 h-1.5 bg-[#B56E55] mr-2 align-middle" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.08}>
          <div className="mt-8 border border-[#D6CFC2] bg-[#FAF8F4] p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                  {copy.translatorEyebrow}
                </p>
                <h3 className="font-heading text-xl font-semibold text-[#242725]">
                  {copy.translatorHeading}
                </h3>

                <div className="flex flex-wrap gap-2 pt-2">
                  {samples.map((sample, idx) => (
                    <button
                      key={sample.status}
                      type="button"
                      onClick={() => setSampleIdx(idx)}
                      className={`px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer ${
                        idx === sampleIdx
                          ? 'bg-[#242725] text-[#F6F3EC] border-[#242725]'
                          : 'bg-[#FFFFFF] text-[#242725] border-[#C9C1B2] hover:border-[#242725]'
                      }`}
                    >
                      {t(`common.status.${sample.status}`) || sample.status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 border-t lg:border-t-0 lg:border-l border-[#D6CFC2] pt-6 lg:pt-0 lg:pl-8 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] border ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
                  >
                    {statusLabel}
                  </span>
                  <span className="text-xs font-mono text-[#585751]">
                    {activeSample.department}
                  </span>
                </div>

                <p className="font-editorial text-xl text-[#242725] leading-relaxed">
                  {getPlainStatusExplanation(
                    activeSample.status,
                    activeSample.department,
                    activeSample.note,
                    activeLang
                  )}
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
