import { useState } from 'react';
import { Link } from 'react-router-dom';

export function LandingPage() {
  const [lang, setLang] = useState<'fa' | 'en'>('fa');

  const texts = {
    fa: {
      title: 'همدل من',
      subtitle: 'یه جوری آشنا شو که بعداً داستانش رو برای بقیه تعریف کنی ;)',
      email: 'ورود با ایمیل',
      footer: 'با کلیک بر روی ورود شما با',
      terms: 'قوانین',
      privacy: 'سیاست حریم خصوصی',
      agree: 'موافقت می‌کنید.',
    },
    en: {
      title: 'Hamdel Man',
      subtitle: 'Meet someone in a way you’ll actually want to tell people about ;)',
      email: 'Continue with Email',
      footer: 'By continuing you agree to our',
      terms: 'Terms',
      privacy: 'Privacy Policy',
      agree: '',
    },
  };

  const t = texts[lang];

  return (
    <div className="landing-page" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
      <div className="landing-overlay">
        {/* لوگو */}
        <div className="landing-logo">
          <div className="logo-circle">❤️</div>
        </div>

        {/* نام و شعار */}
        <h1 className="landing-title">{t.title}</h1>
        <p className="landing-subtitle">{t.subtitle}</p>

        {/* انتخاب زبان */}
        <div className="language-switch">
          <button
            className={`lang-btn ${lang === 'fa' ? 'active' : ''}`}
            onClick={() => setLang('fa')}
          >
            🇮🇷 فارسی
          </button>
          <button
            className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            🇺🇸 English
          </button>
        </div>

        {/* دکمه ورود فقط با ایمیل */}
        <div className="auth-buttons">
          <Link to="/signup" className="auth-btn">
            <span>{t.email}</span>
            <span>✉️</span>
          </Link>
        </div>

        {/* متن پایین */}
        <p className="landing-footer">
          {t.footer}{' '}
          <Link to="/terms">{t.terms}</Link>{' '}
          {lang === 'fa' ? 'و' : 'and'}{' '}
          <Link to="/privacy">{t.privacy}</Link>{' '}
          {t.agree}
        </p>
      </div>
    </div>
  );
}