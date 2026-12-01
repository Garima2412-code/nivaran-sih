import React from 'react';

export default function EmptyState({ title, description, action = null }) {
  return (
    <div className="border border-[#D6CFC2] bg-[#FAF8F4] px-6 py-12 text-center">
      <p className="font-heading text-base font-semibold text-[#242725]">{title}</p>
      <p className="text-sm text-[#585751] mt-1.5 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
