import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

export function LoginPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (signInError) {
      console.error('sign in failed', signInError);
      setError('ایمیل یا رمز عبور اشتباه است.');
      return;
    }
    navigate('/', { replace: true });
  }

  return (
    <AuthLayout
      title="خوش آمدید"
      subtitle="برای ادامه وارد حساب خود شوید"
      footer={
        <>
          حساب ندارید؟ <Link to="/signup">ثبت‌نام کنید</Link>
        </>
      }
    >
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form className="stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="login-email">ایمیل</label>
          <input
            id="login-email"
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
          <label htmlFor="login-password">رمز عبور</label>
          <input
            id="login-password"
            className="input"
            type="password"
            autoComplete="current-password"
            required
            dir="ltr"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'در حال ورود...' : 'ورود'}
        </button>
      </form>
    </AuthLayout>
  );
}