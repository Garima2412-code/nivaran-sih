import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

export default function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  className = '',
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#242725]"
        >
          {label}
          {required && <span className="text-[#713B3B] ml-1" aria-hidden="true">*</span>}
        </label>
        {hint && <span className="text-xs text-[#585751]">{hint}</span>}
      </div>

      {children}

      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            role="alert"
            className="flex items-center gap-1.5 text-xs text-[#713B3B] font-medium pt-0.5"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export const inputBaseClass =
  'w-full bg-[#FFFFFF] border border-[#C9C1B2] text-[#242725] placeholder-[#77766F] text-sm px-3.5 py-2.5 rounded-[3px] transition-colors duration-150 focus:border-[#713B3B] focus:outline-none disabled:bg-[#E8E3D9]/50 disabled:text-[#585751]';
