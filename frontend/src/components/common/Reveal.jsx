import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { EDITORIAL_EASE } from '../../utils/motion';

export function Reveal({ children, delay = 0, className = '', y = 18 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.55, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedStat({ value, suffix = '', prefix = '', label, detail }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    const duration = 700;
    const start = performance.now();
    let rafId;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(numeric * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value]);

  return (
    <div ref={ref} className="border-t border-[#D6CFC2] pt-4">
      <p className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] tabular-nums tracking-tight">
        {prefix}
        {typeof value === 'number' ? displayValue : value}
        {suffix}
      </p>
      <p className="text-sm font-medium text-[#242725] mt-1">{label}</p>
      {detail && <p className="text-xs text-[#585751] mt-0.5">{detail}</p>}
    </div>
  );
}
