import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { LANGUAGES } from '../../utils/i18n';

export default function LanguageSelector({
  id = 'language-select',
  variant = 'light',
  className = '',
  label = 'Select Language',
}) {
  const { language, changeLanguage } = useLanguage();

  const wrapperStyles =
    variant === 'dark'
      ? 'border-white/20 bg-white/5 text-[#F6F3EC]'
      : 'border-[#D6CFC2] bg-[#FAF8F4] text-[#242725]';

  const iconColor = variant === 'dark' ? 'text-[#A68B59]' : 'text-[#585751]';
  const selectColor =
    variant === 'dark'
      ? 'text-[#F6F3EC] [&>option]:bg-[#242725] [&>option]:text-[#F6F3EC]'
      : 'text-[#242725]';

  return (
    <div
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 rounded-[2px] ${wrapperStyles} ${className}`}
    >
      <Globe className={`w-3.5 h-3.5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={language}
        onChange={(e) => changeLanguage(e.target.value)}
        aria-label={label}
        className={`bg-transparent text-xs font-medium focus:outline-none cursor-pointer ${selectColor}`}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </div>
  );
}
