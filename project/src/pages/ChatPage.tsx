import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import { fetchProfile } from '../lib/profiles';
import { fetchThread, sendMessage } from '../lib/messages';
import type { Message, Profile } from '../lib/types';

const REFRESH_INTERVAL_MS = 5000;
const MAX_MESSAGE_LENGTH = 2000;

const EMAILJS_SERVICE_ID = 'service_qmiakha';
const EMAILJS_TEMPLATE_ID = 'template_yui9sk9';
const EMAILJS_PUBLIC_KEY = 'tVOqKL-An5pzeEsmn';

type LoadState = 'loading' | 'ready' | 'missing' | 'error';

export function ChatPage() {
  const { userId: otherId = '' } = useParams();
  const { session } = useAuth();
  const me = session?.user.id ?? '';

  const [other, setOther] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportText, setReportText] = useState('');
  const [sendingReport, setSendingReport] = useState(false);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;

    const refresh = async () => {
      try {
        const rows = await fetchThread(me, otherId);
        if (active) setMessages(rows);
      } catch (e) {
        console.error(e);
      }
    };

    (async () => {
      setState('loading');
      try {
        const profile = await fetchProfile(otherId);
        if (!active) return;
        if (!profile) {
          setState('missing');
          return;
        }
        setOther(profile);
        await refresh();
        if (active) setState('ready');
      } catch (e) {
        console.error(e);
        if (active) setState('error');
      }
    })();

    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [me, otherId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setSendError(null);
    try {
      await sendMessage(me, otherId, text);
      setDraft('');
      const rows = await fetchThread(me, otherId);
      setMessages(rows);
    } catch (e) {
      console.error(e);
      setSendError('ارسال پیام انجام نشد.');
    } finally {
      setSending(false);
    }
  }

  async function sendReport() {
    if (!other || sendingReport) return;
    setSendingReport(true);

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          reported_user: other.display_name,
          reported_user_id: other.id,
          reporter_id: me,
          message: reportText.trim() || 'بدون توضیح',
        },
        EMAILJS_PUBLIC_KEY
      );
      alert('گزارش ارسال شد.');
      setShowReport(false);
      setReportText('');
    } catch (e) {
      console.error(e);
      alert('ارسال گزارش انجام نشد.');
    } finally {
      setSendingReport(false);
    }
  }

  if (state === 'loading') return <div className="page-loading">در حال بارگذاری...</div>;
  if (state === 'missing') return <div className="alert alert-error">کاربر پیدا نشد.</div>;
  if (state === 'error' || !other) return <div className="alert alert-error">خطا در بارگذاری گفتگو.</div>;

  return (
    <div className="chat page-enter">
      <div className="chat-header" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Link to="/messages" className="btn btn-ghost">بازگشت</Link>
        <div style={{ flex: 1 }}>
          <h1>{other.display_name}</h1>
          <Link to={`/people/${other.id}`} className="meta">مشاهده پروفایل</Link>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setShowReport(true)}
          style={{ color: '#c0392b', fontWeight: 600 }}
        >
          گزارش
        </button>
      </div>

      {showReport && (
        <div style={{
          margin: '12px 0',
          padding: '16px',
          background: '#fff5f5',
          border: '1px solid #f5c2c2',
          borderRadius: '8px'
        }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>
            دلیل گزارش:
          </label>
          <textarea
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="مثلاً: پیام‌های نامناسب، اسپم و ..."
            rows={3}
            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd', marginBottom: '12px' }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={sendReport}
              disabled={sendingReport}
            >
              {sendingReport ? 'در حال ارسال...' : 'ارسال گزارش'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setShowReport(false);
                setReportText('');
              }}
              disabled={sendingReport}
            >
              انصراف
            </button>
          </div>
        </div>
      )}

      <div className="chat-thread">
        {messages.length === 0 && <p className="meta">هنوز پیامی رد و بدل نشده است.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={mine ? 'bubble bubble-mine' : 'bubble bubble-theirs'}>
              {m.body}
              <time dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
            </div>
          );
        })}
        <div ref={threadEndRef} />
      </div>

      {sendError && <div className="alert alert-error">{sendError}</div>}

      <form className="chat-form" onSubmit={handleSend}>
        <input
          className="input"
          placeholder="پیام خود را بنویسید"
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()}>
          ارسال
        </button>
      </form>
    </div>
  );
}