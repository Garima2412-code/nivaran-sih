import React from 'react';
import { motion } from 'framer-motion';

const VARIANTS = {
  primary:
    'bg-[#713B3B] text-[#F6F3EC] border border-[#713B3B] hover:bg-[#5A2D2D] hover:border-[#5A2D2D]',
  secondary:
    'bg-[#242725] text-[#F6F3EC] border border-[#242725] hover:bg-[#3A3E3B] hover:border-[#3A3E3B]',
  terracotta:
    'bg-[#B56E55] text-[#FFFFFF] border border-[#B56E55] hover:bg-[#9C5A43] hover:border-[#9C5A43]',
  outline:
    'bg-transparent text-[#242725] border border-[#242725]/30 hover:border-[#242725] hover:bg-[#E8E3D9]/50',
  outlineLight:
    'bg-transparent text-[#F6F3EC] border border-[#F6F3EC]/35 hover:border-[#F6F3EC] hover:bg-white/10',
  ghost:
    'bg-transparent text-[#242725] border border-transparent hover:bg-[#E8E3D9]/70',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  ...props
}) {
  return (
    <motion.button
      type={type}
      whileTap={disabled || loading ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium tracking-tight rounded-[3px] transition-colors duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
