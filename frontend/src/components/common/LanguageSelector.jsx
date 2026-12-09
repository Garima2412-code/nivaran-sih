import React, { useId } from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function LanguageSelector({
  id,
  value,
  onChange,
  variant = 'light',
  className = '',
  label,
  showLabel = false,
}) {
  const {
    language,
    changeLanguage,
    languages,
    t,
  } = useLanguage();

  const generatedId = useId();
  const selectId = id || `language-select-${generatedId}`;

  const activeValue = value ?? language;
  const handleSelect = onChange ?? changeLanguage;

  const labelText =
    label || t('common.selectLanguage') || 'Select Language';

  const isDark = variant === 'dark';

  const wrapperStyles = isDark
    ? 'border-white/20 bg-[#2B2F2C] text-[#F6F3EC]'
    : 'border-[#D6CFC2] bg-[#FAF8F4] text-[#242725]';

  const iconColor = isDark
    ? 'text-[#A68B59]'
    : 'text-[#585751]';

  const selectColor = isDark
    ? 'text-[#F6F3EC] [&>option]:bg-[#242725] [&>option]:text-[#F6F3EC]'
    : 'text-[#242725]';

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {showLabel && (
        <label
          htmlFor={selectId}
          className={`text-xs uppercase tracking-[0.08em] font-medium ${
            isDark ? 'text-[#B9B4AA]' : 'text-[#585751]'
          }`}
        >
          {t('common.languageLabel') || 'Language'}
        </label>
      )}

      <div
        className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 rounded-[2px] ${wrapperStyles}`}
      >
        <Globe
          className={`w-3.5 h-3.5 shrink-0 ${iconColor}`}
          aria-hidden="true"
        />

        <label htmlFor={selectId} className="sr-only">
          {labelText}
        </label>

        <select
          id={selectId}
          value={activeValue}
          onChange={(e) => handleSelect(e.target.value)}
          aria-label={labelText}
          className={`bg-transparent text-xs font-medium focus:outline-none cursor-pointer ${selectColor}`}
        >
          {languages.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              className={
                isDark
                  ? 'bg-[#242725] text-[#F6F3EC]'
                  : 'bg-[#FAF8F4] text-[#242725]'
              }
            >
              {lang.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
