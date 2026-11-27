import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import { fetchProfile } from '../lib/profiles';
import { fetchThread, sendMessage } from '../lib/messages';
import { supabase } from '../lib/supabase';
import type { Message, Profile } from '../lib/types';

const REFRESH_INTERVAL_MS = 5000;
const MAX_MESSAGE_LENGTH = 2000;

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
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;

    const markAsRead = async () => {
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('recipient_id', me)
        .eq('sender_id', otherId)
        .eq('is_read', false);
    };

    const refreshThread = async () => {
      const rows = await fetchThread(me, otherId);
      if (active) setMessages(rows);
      await markAsRead();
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
        await refreshThread();
        if (active) setState('ready');
      } catch (cause) {
        console.error('chat load failed', cause);
        if (active) setState('error');
      }
    })();

    const timer = window.setInterval(() => {
      refreshThread().catch((cause) => console.error('chat refresh failed', cause));
    }, REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [me, otherId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setSendError(null);
    try {
      await sendMessage(otherId, body);
      setDraft('');
      setMessages(await fetchThread(me, otherId));
    } catch (cause) {
      console.error('send message failed', cause);
      setSendError('پیام ارسال نشد. دوباره تلاش کنید.');
    } finally {
      setSending(false);
    }
  }

  if (state === 'loading') return <div className="page-loading">در حال بارگذاری گفتگو...</div>;
  if (state === 'missing') return <div className="empty-state">این کاربر پیدا نشد.</div>;
  if (state === 'error' || !other) {
    return <div className="alert alert-error" role="alert">گفتگو بارگذاری نشد. صفحه را دوباره باز کنید.</div>;
  }

  return (
    <div className="chat page-enter">
      <div className="chat-header">
        <Link to="/messages" className="btn btn-ghost">بازگشت</Link>
        <div>
          <h1>{other.display_name}</h1>
          <Link to={`/people/${other.id}`} className="meta">مشاهده پروفایل</Link>
        </div>
      </div>

      <div className="chat-thread">
        {messages.length === 0 && <p className="meta">هنوز پیامی رد و بدل نشده است. اولین پیام را بفرستید.</p>}
        {messages.map((message) => {
          const mine = message.sender_id === me;
          return (
            <div key={message.id} className={mine ? 'bubble bubble-mine' : 'bubble bubble-theirs'}>
              {message.body}
              <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time>
            </div>
          );
        })}
        <div ref={threadEndRef} />
      </div>

      {sendError && <div className="alert alert-error" role="alert">{sendError}</div>}
      <form className="chat-form" onSubmit={handleSend}>
        <input
          className="input"
          placeholder="پیام خود را بنویسید"
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || draft.trim() === ''}>
          ارسال
        </button>
      </form>
    </div>
  );
}