import { Link } from 'react-router-dom';

export function ContactPage() {
  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>تماس با ما</h1>
        <p>اگر سوال یا مشکلی داشتید، از طریق ایمیل با ما در ارتباط باشید.</p>
      </div>

      <div className="card" style={{ maxWidth: '480px', margin: '2rem auto', padding: '2rem', textAlign: 'center' }}>
        <h2>ایمیل پشتیبانی</h2>
        <p>برای هرگونه سوال، پیشنهاد یا گزارش مشکل، ایمیل بزنید.</p>

        <a
          href="mailto:Hamdelemann@gmail.com"
          className="btn btn-primary btn-block"
          style={{ margin: '1.5rem 0' }}
        >
          Hamdelemann@gmail.com
        </a>

        <Link to="/" className="meta">
          بازگشت به صفحه اصلی
        </Link>
      </div>
    </div>
  );
}