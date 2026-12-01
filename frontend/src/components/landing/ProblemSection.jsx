import React from 'react';
import { Reveal } from '../common/Reveal';

const FRICTION_POINTS = [
  {
    code: '01',
    title: 'Unclear Department Responsibilities',
    summary:
      'Municipal authority is fragmented across sanitation, water supply, roads, and electrical boards. Citizens rarely know which administrative unit owns a boundary-line civic issue.',
    consequence: 'Misrouted complaints bounce between desks for days before inspection even begins.',
  },
  {
    code: '02',
    title: 'Complicated Complaint Procedures',
    summary:
      'Conventional portals enforce rigid technical dropdowns and bureaucratic terminology before a citizen can describe a straightforward neighbourhood problem.',
    consequence: 'High abandonment rates among non-technical residents and regional-language speakers.',
  },
  {
    code: '03',
    title: 'Lack of Transparent Tracking',
    summary:
      'Once submitted, complaints often disappear behind cryptic internal status codes with no clear indication of ownership, next action, or departmental timeline.',
    consequence: 'Citizens file duplicate follow-ups because they cannot verify whether action is underway.',
  },
  {
    code: '04',
    title: 'Delayed Grievance Resolution',
    summary:
      'Without automated duplicate clustering and proactive SLA risk scoring, urgent civic failures sit alongside routine tickets until service deadlines have already elapsed.',
    consequence: 'Avoidable escalation, eroded public trust, and reactive crisis handling.',
  },
];

export default function ProblemSection() {
  return (
    <section id="about" className="bg-[#FAF8F4] border-b border-[#D6CFC2] py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Editorial Statement */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                The Structural Gap
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] mt-2 leading-tight">
                Why reporting a local civic failure still feels harder than it should.
              </h2>
              <p className="text-sm sm:text-base text-[#585751] leading-relaxed mt-4">
                Built as a 5th Semester Computer Science Engineering Mini Project, JanSahayAI addresses the operational bottlenecks between everyday citizens and municipal resolution teams.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="border-l-2 border-[#713B3B] pl-4 py-1 mt-6">
                <p className="font-editorial text-xl text-[#242725] leading-snug">
                  “The burden of understanding municipal org charts should belong to software, not to the citizen standing beside a broken water main.”
                </p>
              </div>
            </Reveal>
          </div>

          {/* Right Structured Horizontal Rows (Not repetitive cards) */}
          <div className="lg:col-span-7 border-t border-[#D6CFC2] divide-y divide-[#D6CFC2]">
            {FRICTION_POINTS.map((point, idx) => (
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
                      Impact: {point.consequence}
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
