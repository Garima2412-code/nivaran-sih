import React from 'react';
import { Reveal } from '../common/Reveal';
import { useTranslation } from '../../utils/i18n';

export default function ProblemSection() {
  const { t } = useTranslation();

  return (
    <section id="about" className="bg-[#FAF8F4] border-b border-[#D6CFC2] py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Editorial Statement */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                {t.problem.eyebrow}
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] mt-2 leading-tight">
                {t.problem.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#585751] leading-relaxed mt-4">
                {t.problem.intro}
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="border-l-2 border-[#713B3B] pl-4 py-1 mt-6">
                <p className="font-editorial text-xl text-[#242725] leading-snug">
                  {t.problem.quote}
                </p>
              </div>
            </Reveal>
          </div>

          {/* Right Structured Horizontal Rows */}
          <div className="lg:col-span-7 border-t border-[#D6CFC2] divide-y divide-[#D6CFC2]">
            {t.problem.points.map((point, idx) => (
              <Reveal key={point.code} delay={idx * 0.06}>
                <article className="py-7 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-baseline">
                  <div className="sm:col-span-2">
                    <span className="font-mono text-sm font-semibold text-[#713B3B]">
                      /{point.code}
                    </span>
                  </div>
                  <div className="sm:col-span-10 space-y-2">
                    <h3 className="font-heading text-xl font-semibold text-[#242725]">
                      {point.title}
                    </h3>
                    <p className="text-sm text-[#585751] leading-relaxed">
                      {point.summary}
                    </p>
                    <p className="text-xs font-medium text-[#713B3B] pt-1">
                      {t.problem.impactLabel} {point.consequence}
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
