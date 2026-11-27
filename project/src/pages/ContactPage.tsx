import { Link } from 'react-router-dom';

export function ContactPage() {
  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>تماس با ما</h1>
        <p>اگر سوال یا مشکلی داشتید، از طریق ایمیل با ما در ارتباط باشید.</p>
      </div>

      <div className="card stack" style={{ maxWidth: 480, margin: '0 auto' }}>
        <div className="field">
          <h3>ایمیل پشتیبانی</h3>
          <p>برای هرگونه سوال، پیشنهاد یا گزارش مشکل، ایمیل بزنید.</p>
          <a
            href="mailto:info@hamdeleman.com"
            className="btn btn-primary"
            style={{ display: 'inline-block', marginTop: 8 }}
          >
            info@hamdeleman.com
          </a>
        </div>

        <div style={{ marginTop: 24 }}>
          <Link to="/" className="btn btn-ghost">بازگشت به صفحه اصلی</Link>
        </div>
      </div>
    </div>
  );
}