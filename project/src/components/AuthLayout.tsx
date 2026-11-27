import type { ReactNode } from 'react';
import { Icon } from './Icon';

const HERO_IMAGE = 'https://images.pexels.com/photos/8628344/pexels-photo-8628344.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <div className="page-enter">
      <div className="auth-shell">
        <aside className="auth-hero" aria-hidden="true">
          <img src={HERO_IMAGE} alt="" />
          <div className="auth-hero-overlay" />
          <Icon name="heart" className="float-heart heart-1 heart-light" size={34} />
          <Icon name="heart" className="float-heart heart-2" size={22} />
          <Icon name="heart" className="float-heart heart-3 heart-light" size={16} />
          <div className="auth-hero-copy">
            <p className="auth-hero-kicker">همدل من، جایی برای پیدا کردن همراه</p>
            <h2>عشق واقعی از یک آشنایی ساده شروع می‌شود</h2>
          </div>
        </aside>
        <section className="auth-panel">
          <div className="card stack">
            <div>
              <h1>{title}</h1>
              <p className="meta">{subtitle}</p>
            </div>
            {children}
          </div>
          <div className="auth-footer">{footer}</div>
        </section>
      </div>
    </div>
  );
}
