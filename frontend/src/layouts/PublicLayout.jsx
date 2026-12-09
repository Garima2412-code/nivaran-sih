import { useLanguage } from '../context/LanguageContext';
import { Outlet } from 'react-router-dom';
import PublicNavbar from '../components/landing/PublicNavbar';
import PublicFooter from '../components/landing/PublicFooter';

export default function PublicLayout() {
  const { language, changeLanguage } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EC] text-[#242725]">
      <PublicNavbar lang={language} onChangeLang={changeLanguage} />
      <main className="flex-1">
        <Outlet context={{ lang: language, setLang: changeLanguage }} />
      </main>
      <PublicFooter />
    </div>
  );
}
