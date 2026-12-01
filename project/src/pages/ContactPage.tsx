import { useState, type FormEvent } from 'react';

export function ContactPage() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // اینجا بعداً می‌توانی ارسال واقعی به ایمیل یا Supabase اضافه کنی
    setSent(true);
    setSubject('');
    setMessage('');
  }

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>تماس با ما</h1>
        <p>اگر سوال یا مشکلی داری، پیام بفرست.</p>
      </div>

      {sent && (
        <div className="alert alert-success" role="alert">
          پیام شما ارسال شد. به زودی پاسخ می‌دهیم.
        </div>
      )}

      <form className="stack" onSubmit={handleSubmit} style={{ maxWidth: 500 }}>
        <div className="field">
          <label htmlFor="subject">موضوع</label>
          <input
            id="subject"
            className="input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="message">پیام</label>
          <textarea
            id="message"
            className="input"
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary">
          ارسال پیام
        </button>
      </form>

      <div style={{ marginTop: '2rem' }}>
        <p>یا مستقیم ایمیل بزن:</p>
        <a href="mailto:info@hamdeleman.com">info@hamdeleman.com</a>
      </div>
    </div>
  );
}