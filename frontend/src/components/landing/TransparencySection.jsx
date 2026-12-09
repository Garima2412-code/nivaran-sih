import React, { useEffect, useState } from 'react';
import { Reveal } from '../common/Reveal';
import Timeline from '../common/Timeline';
import { GRIEVANCE_LIFECYCLE } from '../../utils/grievanceHelpers';
import { getDepartments } from '../../services/departmentService';
import { useLanguage } from '../../context/LanguageContext';

export default function TransparencySection() {
  const { t, copy } = useLanguage();
  const transparency = copy?.transparency || copy?.landing?.transparency || {};
  const common = copy?.common || {};

  const text = (localKey, remoteKey = localKey) =>
    transparency[localKey] ?? transparency[remoteKey] ?? '';

  const [previewStatus, setPreviewStatus] = useState('IN_PROGRESS');
  const [departments, setDepartments] = useState([]);
  const [deptLoading, setDeptLoading] = useState(true);
  const [deptUnavailable, setDeptUnavailable] = useState(false);

  useEffect(() => {
    let active = true;

    getDepartments()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setDepartments(list);
          setDeptUnavailable(false);
        }
      })
      .catch(() => {
        if (active) setDeptUnavailable(true);
      })
      .finally(() => {
        if (active) setDeptLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-[#E8E3D9]/55 border-b border-[#D6CFC2] py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                {text('eyebrow')}
              </p>

              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] mt-2 leading-tight">
                {text('heading')}
              </h2>

              <p className="text-sm sm:text-base text-[#585751] leading-relaxed mt-3">
                {text('intro')}
              </p>

              <div className="pt-4 space-y-2">
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#585751]">
                  {text('simulateStage', 'simulateLabel')}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {GRIEVANCE_LIFECYCLE.map((stage) => (
                    <button
                      key={stage.key}
                      type="button"
                      onClick={() => setPreviewStatus(stage.key)}
                      className={`px-2.5 py-1 text-[11px] font-mono border transition-colors cursor-pointer ${
                        previewStatus === stage.key
                          ? 'bg-[#713B3B] text-[#F6F3EC] border-[#713B3B]'
                          : 'bg-[#FAF8F4] text-[#242725] border-[#C9C1B2] hover:border-[#242725]'
                      }`}
                    >
                      {common.statuses?.[stage.key] ||
                        common.status?.[stage.key] ||
                        t(`common.status.${stage.key}`) ||
                        stage.key}
                    </button>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-7 bg-[#FAF8F4] border border-[#D6CFC2] p-6 sm:p-8">
            <Timeline currentStatus={previewStatus} orientation="vertical" />
          </div>
        </div>

        <Reveal delay={0.08}>
          <div className="border-t border-[#D6CFC2] pt-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
                  {text('registryEyebrow')}
                </p>

                <h3 className="font-heading text-2xl font-semibold text-[#242725] mt-1">
                  {text('registryHeading')}
                </h3>
              </div>

              <p className="text-xs font-mono text-[#585751]">
                {text('registrySource')}
              </p>
            </div>

            {deptLoading ? (
              <p className="text-sm text-[#585751] py-4">
                {text('loadingDepts')}
              </p>
            ) : deptUnavailable ? (
              <div className="border border-[#D6CFC2] bg-[#FAF8F4] px-5 py-4 text-sm text-[#585751]">
                {text('deptsUnavailable', 'unavailableDepts')}
              </div>
            ) : departments.length === 0 ? (
              <div className="border border-[#D6CFC2] bg-[#FAF8F4] px-5 py-4 text-sm text-[#585751]">
                {text('noDepts', 'emptyDepts')}
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                      <th className="py-3 px-4 font-semibold">
                        {text('colDepartment')}
                      </th>
                      <th className="py-3 px-4 font-semibold">
                        {text('colCategory')}
                      </th>
                      <th className="py-3 px-4 font-semibold">
                        {text('colTargetSla', 'colSla')}
                      </th>
                      <th className="py-3 px-4 font-semibold">
                        {text('colContactDesk', 'colContact')}
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E8E3D9]">
                    {departments.map((dept) => (
                      <tr
                        key={dept._id}
                        className="hover:bg-[#F6F3EC] transition-colors"
                      >
                        <td className="py-3.5 px-4 font-medium text-[#242725]">
                          {dept.name}
                        </td>

                        <td className="py-3.5 px-4 text-[#585751]">
                          {dept.category}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] tabular-nums">
                          {dept.slaHours || 72}{' '}
                          {common.hours || common.hoursUnit || 'hours'}
                        </td>

                        <td className="py-3.5 px-4 text-xs font-mono text-[#585751]">
                          {dept.contactEmail || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
