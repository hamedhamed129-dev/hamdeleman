import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import { fetchProfile } from '../lib/profiles';
import { fetchThread, sendMessage, blockUser, reportUser, isBlocked, uploadChatFile, getChatFileUrl } from '../lib/messages';
import type { Message, Profile } from '../lib/types';

const REFRESH_INTERVAL_MS = 5000;
const MAX_MESSAGE_LENGTH = 2000;

type LoadState = 'loading' | 'ready' | 'missing' | 'error' | 'blocked';

export function ChatPage() {
  const { userId: otherId = '' } = useParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const me = session?.user.id ?? '';

  const [other, setOther] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!me) return;
    let active = true;

    const checkAndLoad = async () => {
      try {
        const blocked = await isBlocked(me, otherId);
        if (blocked) {
          if (active) setState('blocked');
          return;
        }

        const profile = await fetchProfile(otherId);
        if (!active) return;
        if (!profile) {
          setState('missing');
          return;
        }
        setOther(profile);

        const rows = await fetchThread(me, otherId);
        if (active) {
          setMessages(rows);
          setState('ready');
        }
      } catch (err) {
        console.error(err);
        if (active) setState('error');
      }
    };

    checkAndLoad();
    const interval = setInterval(() => {
      if (active && state === 'ready') {
        fetchThread(me, otherId).then((rows) => {
          if (active) setMessages(rows);
        });
      }
    }, REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [me, otherId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(event: FormEvent) {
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
      setSendError('ارسال پیام ناموفق بود.');
    } finally {
      setSending(false);
    }
  }

  async function handleBlock() {
    if (!confirm('آیا مطمئن هستید که می‌خواهید این کاربر را مسدود کنید؟')) return;
    try {
      await blockUser(me, otherId);
      alert('کاربر مسدود شد.');
      navigate('/messages');
    } catch {
      alert('خطا در مسدود کردن');
    }
  }

  async function handleReport() {
    const reason = prompt('دلیل گزارش را بنویسید:');
    if (!reason) return;
    try {
      await reportUser(me, otherId, reason);
      await blockUser(me, otherId);
      alert('گزارش ثبت شد و کاربر مسدود شد.');
      navigate('/messages');
    } catch {
      alert('خطا در ثبت گزارش');
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !me) return;
    setSending(true);
    try {
      const path = await uploadChatFile(me, file);
      const url = await getChatFileUrl(path);
      const type = file.type.startsWith('image') ? '📷 عکس' : '🎵 صوت';
      await sendMessage(me, otherId, `${type}: ${url}`);
      const rows = await fetchThread(me, otherId);
      setMessages(rows);
    } catch {
      setSendError('ارسال فایل ناموفق بود.');
    } finally {
      setSending(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], 'voice.webm', { type: 'audio/webm' });
        setSending(true);
        try {
          const path = await uploadChatFile(me, file);
          const url = await getChatFileUrl(path);
          await sendMessage(me, otherId, `🎤 پیام صوتی: ${url}`);
          const rows = await fetchThread(me, otherId);
          setMessages(rows);
        } catch {
          setSendError('ارسال صوت ناموفق بود.');
        } finally {
          setSending(false);
        }
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      alert('دسترسی به میکروفون داده نشد.');
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  if (state === 'loading') return <div className="page-loading">در حال بارگذاری...</div>;
  if (state === 'missing') return <div className="alert alert-error">کاربر پیدا نشد.</div>;
  if (state === 'blocked') return <div className="alert alert-error">این گفتگو مسدود شده است.</div>;
  if (state === 'error') return <div className="alert alert-error">گفتگو بارگذاری نشد.</div>;
  if (!other) return null;

  return (
    <div className="chat page-enter">
      <div className="chat-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/messages" className="btn btn-ghost">بازگشت</Link>
          <div>
            <h1>{other.display_name}</h1>
            <Link to={`/people/${other.id}`} className="meta">مشاهده پروفایل</Link>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button className="btn btn-ghost" onClick={() => setShowMenu(!showMenu)}>⋯</button>
          {showMenu && (
            <div style={{ position: 'absolute', right: 0, top: '100%', background: '#fff', border: '1px solid #ddd', borderRadius: '8px', padding: '8px', zIndex: 10, minWidth: '160px' }}>
              <button className="btn btn-ghost" style={{ width: '100%', textAlign: 'right' }} onClick={handleBlock}>مسدود کردن</button>
              <button className="btn btn-ghost" style={{ width: '100%', textAlign: 'right' }} onClick={handleReport}>مسدود و گزارش</button>
            </div>
          )}
        </div>
      </div>

      <div className="chat-thread">
        {messages.length === 0 && <p className="meta">هنوز پیامی رد و بدل نشده است.</p>}
        {messages.map((message) => {
          const mine = message.sender_id === me;
          const isMedia = message.body.includes('http');
          return (
            <div key={message.id} className={mine ? 'bubble bubble-mine' : 'bubble bubble-theirs'}>
              {isMedia ? (
                message.body.includes('📷') ? (
                  <img src={message.body.split(': ')[1]} alt="عکس" style={{ maxWidth: '100%', borderRadius: '8px' }} />
                ) : message.body.includes('🎤') || message.body.includes('🎵') ? (
                  <audio controls src={message.body.split(': ')[1]} style={{ maxWidth: '100%' }} />
                ) : (
                  message.body
                )
              ) : (
                message.body
              )}
              <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time>
            </div>
          );
        })}
        <div ref={threadEndRef} />
      </div>

      {sendError && <div className="alert alert-error" role="alert">{sendError}</div>}

      <form className="chat-form" onSubmit={handleSend} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          className="input"
          placeholder="پیام خود را بنویسید"
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          style={{ flex: 1 }}
        />
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*,audio/*"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <button type="button" className="btn btn-ghost" onClick={() => fileInputRef.current?.click()} disabled={sending}>
          📎
        </button>
        {recording ? (
          <button type="button" className="btn btn-primary" onClick={stopRecording}>⏹</button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={startRecording} disabled={sending}>🎤</button>
        )}
        <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()}>
          ارسال
        </button>
      </form>
    </div>
  );
}