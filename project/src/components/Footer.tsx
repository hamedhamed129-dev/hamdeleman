import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer style={{
      marginTop: '3rem',
      padding: '2rem 1rem',
      textAlign: 'center',
      borderTop: '1px solid #e5e7eb',
      fontSize: '0.875rem',
      color: '#6b7280',
    }}>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <Link to="/contact" style={{ color: '#6b7280' }}>تماس با ما</Link>
        <Link to="/privacy" style={{ color: '#6b7280' }}>حریم خصوصی</Link>
        <Link to="/terms" style={{ color: '#6b7280' }}>قوانین</Link>
      </div>
      <p>© {new Date().getFullYear()} همدل من</p>
    </footer>
  );
}