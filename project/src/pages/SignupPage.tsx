import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

export function SignupPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);

  if (!loading && session) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!agreed) {
      setError('برای ثبت‌نام باید قوانین و سیاست حریم خصوصی را بپذیرید.');
      return;
    }
    if (password.length < 6) {
      setError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (signUpError) {
      console.error('sign up failed', signUpError);
      setError('ثبت‌نام انجام نشد. ایمیل و رمز عبور را بررسی کنید و دوباره تلاش کنید.');
      return;
    }
    if (!data.session) {
      setError('ثبت‌نام انجام شد. لطفاً با همین ایمیل و رمز عبور وارد شوید.');
      return;
    }
    navigate('/profile/edit', { replace: true });
  }

  return (
    <AuthLayout
      title="ساخت حساب کاربری"
      subtitle="در مرحله بعد پروفایل خود را کامل می‌کنید."
      footer={
        <>
          قبلاً ثبت‌نام کرده‌اید؟ <Link to="/login">وارد شوید</Link>
        </>
      }
    >
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form className="stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="signup-email">ایمیل</label>
          <input
            id="signup-email"
            className="input"
            type="email"
            autoComplete="email"
            required
            dir="ltr"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="signup-password">رمز عبور (حداقل ۶ کاراکتر)</label>
          <div style={{ position: 'relative' }}>
            <input
              id="signup-password"
              className="input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              dir="ltr"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              style={{ paddingRight: '40px' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1.1rem',
              }}
              aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>
        </div>
        <label className="age-confirm">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => {
              setAgreed(event.target.checked);
              setError(null);
            }}
          />
          <span>
            تأیید می‌کنم که{' '}
            <Link to="/terms">قوانین</Link> و{' '}
            <Link to="/privacy">سیاست حریم خصوصی</Link> را مطالعه کرده و می‌پذیرم.
          </span>
        </label>
        <button type="submit" className="btn btn-accent btn-block" disabled={submitting || !agreed}>
          {submitting ? 'در حال ثبت‌نام...' : 'ادامه'}
        </button>
      </form>
    </AuthLayout>
  );
}
