import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import { fetchProfile } from '../lib/profiles';
import { fetchThread, sendMessage } from '../lib/messages';
import type { Message, Profile } from '../lib/types';

const REFRESH_INTERVAL_MS = 5000;

export function ChatPage() {
  const { userId: otherId = '' } = useParams();
  const { session } = useAuth();
  const me = session?.user.id ?? '';

  const [other, setOther] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportText, setReportText] = useState('');
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;

    const load = async () => {
      try {
        const profile = await fetchProfile(otherId);
        const msgs = await fetchThread(me, otherId);
        if (!active) return;
        setOther(profile);
        setMessages(msgs);
      } catch (e) {
        console.error(e);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    const timer = setInterval(load, REFRESH_INTERVAL_MS);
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
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      await sendMessage(me, otherId, draft.trim());
      setDraft('');
      const msgs = await fetchThread(me, otherId);
      setMessages(msgs);
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  }

  async function sendReport() {
    if (!other) return;
    try {
      await emailjs.send(
        'service_qmiakha',
        'template_yui9sk9',
        {
          reported_user: other.display_name,
          reported_user_id: other.id,
          reporter_id: me,
          message: reportText.trim() || 'بدون توضیح',
        },
        'tVOqKL-An5pzeEsmn'
      );
      alert('گزارش ارسال شد');
      setShowReport(false);
      setReportText('');
    } catch (e) {
      alert('خطا در ارسال گزارش');
    }
  }

  if (loading) return <div>در حال بارگذاری...</div>;
  if (!other) return <div>کاربر پیدا نشد</div>;

  return (
    <div className="chat">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderBottom: '1px solid #eee' }}>
        <Link to="/messages">بازگشت</Link>
        <h2 style={{ margin: 0, flex: 1 }}>{other.display_name}</h2>
        <button
          onClick={() => setShowReport(!showReport)}
          style={{ background: '#e74c3c', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}
        >
          گزارش
        </button>
      </div>

      {showReport && (
        <div style={{ padding: '16px', background: '#fff3f3', margin: '12px', borderRadius: '8px' }}>
          <textarea
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="دلیل گزارش را بنویسید"
            rows={3}
            style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
          />
          <button onClick={sendReport} style={{ marginRight: '8px' }}>ارسال گزارش</button>
          <button onClick={() => setShowReport(false)}>انصراف</button>
        </div>
      )}

      <div style={{ padding: '12px', minHeight: '300px' }}>
        {messages.map((m) => (
          <div key={m.id} style={{ margin: '8px 0', textAlign: m.sender_id === me ? 'left' : 'right' }}>
            <div style={{ display: 'inline-block', background: m.sender_id === me ? '#dcf8c6' : '#eee', padding: '8px 12px', borderRadius: '8px' }}>
              {m.body}
            </div>
            <div style={{ fontSize: '12px', color: '#888' }}>{formatDateTime(m.created_at)}</div>
          </div>
        ))}
        <div ref={threadEndRef} />
      </div>

      <form onSubmit={handleSend} style={{ display: 'flex', padding: '12px', gap: '8px' }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="پیام..."
          style={{ flex: 1, padding: '8px' }}
        />
        <button type="submit" disabled={sending}>ارسال</button>
      </form>
    </div>
  );
}