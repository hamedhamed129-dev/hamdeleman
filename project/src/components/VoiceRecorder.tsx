import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { MAX_VOICE_BYTES, MAX_VOICE_SECONDS, pickRecordingMimeType } from '../lib/voice';

interface VoiceRecorderProps {
  previewUrl: string | null;
  onRecorded: (blob: Blob) => void;
  onRemove: () => void;
}

function formatSeconds(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function VoiceRecorder({ previewUrl, onRecorded, onRemove }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  function releaseMicrophone() {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      releaseMicrophone();
    };
  }, []);

  useEffect(() => {
    if (recording && seconds >= MAX_VOICE_SECONDS) stopRecording();
  }, [recording, seconds]);

  async function startRecording() {
    setError(null);
    const mimeType = pickRecordingMimeType();
    if (!mimeType || !navigator.mediaDevices?.getUserMedia) {
      setError('مرورگر شما ضبط صدا را پشتیبانی نمی‌کند.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        releaseMicrophone();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size > MAX_VOICE_BYTES) {
          setError('ضبط خیلی طولانی شد. کوتاه‌تر ضبط کنید.');
          return;
        }
        if (blob.size === 0) {
          setError('صدایی ضبط نشد. دوباره تلاش کنید.');
          return;
        }
        onRecorded(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setSeconds((current) => current + 1), 1000);
    } catch (cause) {
      console.error('microphone access failed', cause);
      releaseMicrophone();
      setError('دسترسی به میکروفون داده نشد. اجازه دسترسی را در مرورگر فعال کنید.');
    }
  }

  function stopRecording() {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setRecording(false);
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }

  return (
    <div className="voice-recorder">
      {recording ? (
        <div className="voice-live">
          <span className="voice-pulse" aria-hidden="true" />
          <span className="voice-timer">در حال ضبط {formatSeconds(seconds)}</span>
          <button type="button" className="btn btn-primary" onClick={stopRecording}>
            <Icon name="stop" size={14} />
            پایان ضبط
          </button>
        </div>
      ) : (
        <div className="row">
          <button type="button" className="btn btn-accent" onClick={startRecording}>
            <Icon name="mic" size={18} />
            {previewUrl ? 'ضبط دوباره' : 'ضبط معرفی صوتی'}
          </button>
          {previewUrl && (
            <button type="button" className="btn btn-outline" onClick={onRemove}>
              <Icon name="trash" size={16} />
              حذف صدا
            </button>
          )}
        </div>
      )}

      {previewUrl && !recording && <audio className="voice-audio" controls src={previewUrl} />}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <span className="meta">حداکثر {MAX_VOICE_SECONDS} ثانیه. فقط برای کسانی که پروفایل شما را باز می‌کنند پخش می‌شود.</span>
    </div>
  );
}
