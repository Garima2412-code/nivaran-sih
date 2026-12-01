import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import PublicNavbar from '../components/landing/PublicNavbar';
import PublicFooter from '../components/landing/PublicFooter';

export default function PublicLayout() {
  const [lang, setLang] = useState('en');

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EC] text-[#242725]">
      <PublicNavbar lang={lang} onChangeLang={setLang} />
      <main className="flex-1">
        <Outlet context={{ lang, setLang }} />
      </main>
      <PublicFooter />
    </div>
  );
}
