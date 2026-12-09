import React from 'react';
import { motion } from 'framer-motion';
import { Check, Clock } from 'lucide-react';
import {
  getLifecycleStages,
  formatDateTime,
} from '../../utils/grievanceHelpers';
import { useLanguage } from '../../context/LanguageContext';
import { EDITORIAL_EASE } from '../../utils/motion';

export default function Timeline({
  currentStatus = 'SUBMITTED',
  statusHistory = [],
  orientation = 'vertical',
}) {
  const { language, t, copy } = useLanguage();

  const stages = getLifecycleStages(language);

  const currentIdx = Math.max(
    0,
    stages.findIndex((stage) => stage.key === currentStatus)
  );

  const historyMap = new Map();

  if (Array.isArray(statusHistory)) {
    statusHistory.forEach((item) => {
      historyMap.set(item.status, item.changedAt);
    });
  }

  const currentStageLabel =
    copy?.detail?.currentStage ??
    copy?.common?.currentStage ??
    t('common.currentStage');

  if (orientation === 'horizontal') {
    return (
      <div className="w-full overflow-x-auto pb-2">
        <div className="min-w-[640px] relative pt-2">
          <div className="h-[2px] bg-[#E8E3D9] w-full relative mb-5">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${(currentIdx / (stages.length - 1)) * 100}%`,
              }}
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              className="h-full bg-[#713B3B]"
            />
          </div>

          <div className="grid grid-cols-5 gap-4">
            {stages.map((stage, idx) => {
              const isCompleted = idx < currentIdx;
              const isCurrent = idx === currentIdx;
              const timestamp = historyMap.get(stage.key);

              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 flex items-center justify-center text-xs font-mono border transition-colors ${
                        isCurrent
                          ? 'bg-[#713B3B] border-[#713B3B] text-[#F6F3EC]'
                          : isCompleted
                            ? 'bg-[#242725] border-[#242725] text-[#F6F3EC]'
                            : 'bg-[#FAF8F4] border-[#C9C1B2] text-[#77766F]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        `0${idx + 1}`
                      )}
                    </span>

                    <span
                      className={`text-xs font-semibold uppercase tracking-[0.06em] ${
                        isCurrent
                          ? 'text-[#713B3B]'
                          : isCompleted
                            ? 'text-[#242725]'
                            : 'text-[#77766F]'
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>

                  <p className="text-xs text-[#585751] leading-relaxed">
                    {stage.plainExplanation ?? stage.explanation}
                  </p>

                  {timestamp && (
                    <p className="text-[11px] font-mono text-[#77766F]">
                      {formatDateTime(timestamp, language)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ol className="relative space-y-0">
      {stages.map((stage, idx) => {
        const isCompleted = idx < currentIdx;
        const isCurrent = idx === currentIdx;
        const timestamp = historyMap.get(stage.key);
        const isLast = idx === stages.length - 1;

        return (
          <motion.li
            key={stage.key}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.35,
              delay: idx * 0.06,
              ease: EDITORIAL_EASE,
            }}
            className={`relative pl-10 ${isLast ? 'pb-0' : 'pb-7'}`}
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className={`absolute left-[13px] top-7 bottom-0 w-[1.5px] ${
                  isCompleted ? 'bg-[#242725]' : 'bg-[#D6CFC2]'
                }`}
              />
            )}

            <span
              aria-hidden="true"
              className={`absolute left-0 top-0.5 w-7 h-7 flex items-center justify-center text-xs font-mono border ${
                isCurrent
                  ? 'bg-[#713B3B] border-[#713B3B] text-[#F6F3EC]'
                  : isCompleted
                    ? 'bg-[#242725] border-[#242725] text-[#F6F3EC]'
                    : 'bg-[#FAF8F4] border-[#C9C1B2] text-[#77766F]'
              }`}
            >
              {isCompleted ? (
                <Check className="w-3.5 h-3.5" />
              ) : isCurrent ? (
                <Clock className="w-3.5 h-3.5" />
              ) : (
                `0${idx + 1}`
              )}
            </span>

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h4
                  className={`text-sm font-semibold tracking-tight ${
                    isCurrent
                      ? 'text-[#713B3B]'
                      : isCompleted
                        ? 'text-[#242725]'
                        : 'text-[#77766F]'
                  }`}
                >
                  {stage.label}
                </h4>

                {isCurrent && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 bg-[#713B3B]/10 text-[#713B3B] border border-[#713B3B]/25">
                    {currentStageLabel}
                  </span>
                )}
              </div>

              {timestamp && (
                <span className="text-xs font-mono text-[#585751] tabular-nums">
                  {formatDateTime(timestamp, language)}
                </span>
              )}
            </div>

            <p
              className={`text-xs mt-1 leading-relaxed ${
                isCurrent || isCompleted
                  ? 'text-[#585751]'
                  : 'text-[#77766F]'
              }`}
            >
              {stage.plainExplanation ?? stage.explanation}
            </p>
          </motion.li>
        );
      })}
    </ol>
  );
}
