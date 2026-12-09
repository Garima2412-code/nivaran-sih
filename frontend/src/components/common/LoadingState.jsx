import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

export function LoadingState({ label, rows = 4 }) {
  const { t, copy } = useLanguage();

  const displayLabel =
    label ??
    copy?.common?.loadingRecords ??
    copy?.common?.loading ??
    t('common.loadingRecords');

  return (
    <div className="space-y-4 py-6" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm text-[#585751]">
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
          className="inline-block w-4 h-4 border-2 border-[#D6CFC2] border-t-[#713B3B] rounded-full"
        />
        <span>{displayLabel}</span>
      </div>

      <div className="border-t border-[#D6CFC2] divide-y divide-[#E8E3D9]">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="py-4 flex items-center justify-between gap-4 animate-pulse"
          >
            <div className="space-y-2 flex-1">
              <div className="h-3.5 bg-[#E8E3D9] w-1/3" />
              <div className="h-3 bg-[#E8E3D9]/70 w-2/3" />
            </div>
            <div className="h-5 bg-[#E8E3D9] w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
