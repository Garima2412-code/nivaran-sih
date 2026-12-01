import React from 'react';

export default function BrandMark({ inverted = false, subtitle = null, compact = false }) {
  const strokeColor = inverted ? '#F6F3EC' : '#242725';
  const accentColor = inverted ? '#E8E3D9' : '#713B3B';
  const textColor = inverted ? 'text-[#F6F3EC]' : 'text-[#242725]';
  const subColor = inverted ? 'text-[#B9B4AA]' : 'text-[#585751]';

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="33" height="33" stroke={strokeColor} strokeWidth="1.5" />
        <line x1="1.5" y1="12" x2="34.5" y2="12" stroke="#A68B59" strokeWidth="1" />
        <path
          d="M11 26V15.5H19.5C22.2614 15.5 24.5 17.7386 24.5 20.5C24.5 23.2614 22.2614 25.5 19.5 25.5H15.5"
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="square"
        />
        <rect x="24" y="24" width="3.5" height="3.5" fill="#B56E55" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-heading font-semibold tracking-tight ${compact ? 'text-base' : 'text-lg'} ${textColor}`}>
          JanSahay<span className={inverted ? 'text-[#E3A98F]' : 'text-[#713B3B]'}>AI</span>
        </span>
        {subtitle && (
          <span className={`text-[10px] uppercase tracking-[0.14em] mt-1 font-medium ${subColor}`}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
