import React, { useId } from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function LanguageSelector({
  value,
  onChange,
  variant = 'light',
  showLabel = false,
  id,
  className = '',
}) {
  const { language, changeLanguage, languages, t } = useLanguage();
  const generatedId = useId();
  const selectId = id || `lang-select-${generatedId}`;

  const activeValue = value ?? language;
  const handleSelect = onChange ?? changeLanguage;

  const isDark = variant === 'dark';

  const containerClasses = isDark
    ? 'border border-white/20 bg-[#2B2F2C] text-[#F6F3EC]'
    : 'border border-[#D6CFC2] bg-[#FAF8F4] text-[#242725]';

  const iconClasses = isDark ? 'text-[#B9B4AA]' : 'text-[#585751]';
  const selectClasses = isDark
    ? 'bg-[#2B2F2C] text-[#F6F3EC]'
    : 'bg-transparent text-[#242725]';

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {showLabel && (
        <label
          htmlFor={selectId}
          className={`text-xs uppercase tracking-[0.08em] font-medium ${
            isDark ? 'text-[#B9B4AA]' : 'text-[#585751]'
          }`}
        >
          {t('common.languageLabel')}
        </label>
      )}
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] ${containerClasses}`}
      >
        <Globe className={`w-3.5 h-3.5 shrink-0 ${iconClasses}`} aria-hidden="true" />
        {!showLabel && (
          <label htmlFor={selectId} className="sr-only">
            {t('common.selectLanguage')}
          </label>
        )}
        <select
          id={selectId}
          value={activeValue}
          onChange={(e) => handleSelect(e.target.value)}
          aria-label={t('common.selectLanguage')}
          className={`text-xs font-medium focus:outline-none cursor-pointer ${selectClasses}`}
        >
          {languages.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              className={isDark ? 'bg-[#242725] text-[#F6F3EC]' : 'bg-[#FAF8F4] text-[#242725]'}
            >
              {lang.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
