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
const CHAT_BUCKET = 'chat-media';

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
  const [blocked, setBlocked] = useState(false);
  const [reported, setReported] = useState(false);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;

    const refreshThread = async () => {
      try {
        const rows = await fetchThread(me, otherId);
        if (active) setMessages(rows);
      } catch (err) {
        console.error(err);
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
        await refreshThread();
        setState('ready');
      } catch (err) {
        console.error(err);
        if (active) setState('error');
      }
    })();

    const interval = setInterval(refreshThread, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [me, otherId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function uploadFile(file: File): Promise<string> {
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${me}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(CHAT_BUCKET).upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;
    const { data } = supabase.storage.from(CHAT_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !me) return;
    setSending(true);
    setSendError(null);
    try {
      await sendMessage(me, otherId, draft.trim());
      setDraft('');
      const rows = await fetchThread(me, otherId);
      setMessages(rows);
    } catch (err) {
      console.error(err);
      setSendError('ارسال پیام ناموفق بود.');
    } finally {
      setSending(false);
    }
  }

  async function handlePhotoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !me) return;
    setSending(true);
    try {
      const url = await uploadFile(file);
      await sendMessage(me, otherId, `[عکس]${url}`);
      const rows = await fetchThread(me, otherId);
      setMessages(rows);
    } catch (err) {
      console.error(err);
      setSendError('آپلود عکس ناموفق بود.');
    } finally {
      setSending(false);
      event.target.value = '';
    }
  }

  async function handleVoiceRecord() {
    // ساده: از input file برای ویس استفاده می‌کنیم (یا بعداً MediaRecorder اضافه شود)
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !me) return;
      setSending(true);
      try {
        const url = await uploadFile(file);
        await sendMessage(me, otherId, `[ویس]${url}`);
        const rows = await fetchThread(me, otherId);
        setMessages(rows);
      } catch (err) {
        console.error(err);
        setSendError('آپلود ویس ناموفق بود.');
      } finally {
        setSending(false);
      }
    };
    input.click();
  }

  function handleBlock() {
    setBlocked(true);
    alert('کاربر بلاک شد.');
  }

  function handleReport() {
    setReported(true);
    alert('گزارش ثبت شد.');
  }

  if (state === 'loading') return <div className="page-loading">در حال بارگذاری گفتگو...</div>;
  if (state === 'missing') return <div className="alert alert-error">پروفایل پیدا نشد.</div>;
  if (state === 'error') return <div className="alert alert-error">گفتگو بارگذاری نشد.</div>;
  if (!other) return null;

  return (
    <div className="chat page-enter">
      <div className="chat-header">
        <Link to="/messages" className="btn btn-ghost">بازگشت</Link>
        <div>
          <h1>{other.display_name}</h1>
          <Link to={`/people/${other.id}`} className="meta">مشاهده پروفایل</Link>
        </div>
        <div style={{ marginInlineStart: 'auto', display: 'flex', gap: '8px' }}>
          <button className="btn btn-ghost" onClick={handleReport} disabled={reported}>
            {reported ? 'گزارش شد' : 'گزارش'}
          </button>
          <button className="btn btn-ghost" onClick={handleBlock} disabled={blocked}>
            {blocked ? 'بلاک شد' : 'بلاک'}
          </button>
        </div>
      </div>

      <div className="chat-thread">
        {messages.length === 0 && <p className="meta">هنوز پیامی رد و بدل نشده است.</p>}
        {messages.map((message) => {
          const mine = message.sender_id === me;
          const isImage = message.body.startsWith('[عکس]');
          const isVoice = message.body.startsWith('[ویس]');
          const mediaUrl = isImage || isVoice ? message.body.replace(/^\[(عکس|ویس)\]/, '') : null;

          return (
            <div key={message.id} className={mine ? 'bubble bubble-mine' : 'bubble bubble-theirs'}>
              {isImage && mediaUrl ? (
                <img src={mediaUrl} alt="عکس" style={{ maxWidth: '100%', borderRadius: 8 }} />
              ) : isVoice && mediaUrl ? (
                <audio controls src={mediaUrl} />
              ) : (
                message.body
              )}
              <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time>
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
          disabled={blocked}
        />
        <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
          عکس
          <input type="file" accept="image/*" hidden onChange={handlePhotoSelect} disabled={blocked || sending} />
        </label>
        <button type="button" className="btn btn-ghost" onClick={handleVoiceRecord} disabled={blocked || sending}>
          ویس
        </button>
        <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim() || blocked}>
          ارسال
        </button>
      </form>
    </div>
  );
}