import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import Button from '../common/Button';
import { transcribeGrievanceAudio } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';

function formatDuration(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function VoiceRecorder({ onTranscript }) {
  const isSupported =
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const [status, setStatus] = useState('idle'); // 'idle' | 'recording' | 'recorded' | 'transcribing'
  const [duration, setDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const cancelledRef = useRef(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      stopStream();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleStart = async () => {
    setError('');
    setSuccessMsg('');
    if (!isSupported) {
      setError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      cancelledRef.current = false;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        clearTimer();
        stopStream();
        if (cancelledRef.current) {
          chunksRef.current = [];
          setStatus('idle');
          setDuration(0);
          return;
        }
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        if (blob.size === 0) {
          setError('Recorded audio was empty. Please try again.');
          setStatus('idle');
          return;
        }
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        setStatus('recorded');
      };

      recorder.onerror = () => {
        clearTimer();
        stopStream();
        setError('Recording failed due to an audio device error.');
        setStatus('idle');
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setDuration(0);
      setStatus('recording');

      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      stopStream();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setError('Microphone permission was denied. Please allow microphone access to record.');
      } else if (err?.name === 'NotFoundError') {
        setError('No microphone device was detected.');
      } else {
        setError('Unable to start microphone recording.');
      }
      setStatus('idle');
    }
  };

  const handleStop = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      clearTimer();
      stopStream();
      setStatus('idle');
      setDuration(0);
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl('');
    }
    setAudioBlob(null);
    setError('');
    setSuccessMsg('');
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    setError('');
    setSuccessMsg('');
    setStatus('transcribing');
    try {
      const ext = audioBlob.type.includes('mp4')
        ? 'm4a'
        : audioBlob.type.includes('ogg')
        ? 'ogg'
        : 'webm';
      const result = await transcribeGrievanceAudio(audioBlob, `grievance-voice.${ext}`);
      const transcript = (result?.transcript || '').trim();
      if (!transcript) {
        setError('Transcription returned empty text. Please speak clearly and try again.');
        setStatus('recorded');
        return;
      }
      onTranscript?.(transcript, result);
      setSuccessMsg(
        result?.language_name
          ? `Transcribed (${result.language_name}) into description. You can edit it below.`
          : 'Transcribed into description. You can edit it below.'
      );
      setStatus('recorded');
    } catch (err) {
      setError(extractApiError(err, 'Failed to transcribe recording.'));
      setStatus('recorded');
    }
  };

  return (
    <div className="border border-[#D6CFC2] bg-[#FFFFFF] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <Mic className="w-3.5 h-3.5 text-[#713B3B]" />
          <span className="font-semibold uppercase tracking-[0.08em] text-[#242725]">
            Voice Input
          </span>
          {status === 'recording' && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[#713B3B] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#713B3B] animate-pulse" />
              Recording {formatDuration(duration)}
            </span>
          )}
          {status === 'recorded' && (
            <span className="font-mono text-[#585751]">
              Captured ({formatDuration(duration)})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === 'idle' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleStart}
              disabled={!isSupported}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Record Voice</span>
            </Button>
          )}

          {status === 'recording' && (
            <>
              <Button type="button" variant="primary" size="sm" onClick={handleStop}>
                <Square className="w-3.5 h-3.5" />
                <span>Stop</span>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleCancel}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </Button>
            </>
          )}

          {(status === 'recorded' || status === 'transcribing') && (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={status === 'transcribing'}
                onClick={handleTranscribe}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{status === 'transcribing' ? 'Transcribing...' : 'Transcribe'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={status === 'transcribing'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Discard</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {!isSupported && (
        <p className="text-xs text-[#77766F]">
          Audio recording is unavailable in this browser. You can type your grievance directly.
        </p>
      )}

      {audioUrl && (status === 'recorded' || status === 'transcribing') && (
        <audio controls src={audioUrl} className="w-full h-9" />
      )}

      {error && (
        <div
          role="alert"
          className="text-xs text-[#713B3B] bg-[#713B3B]/8 border border-[#713B3B]/30 px-2.5 py-2 flex items-start gap-2"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="text-xs text-[#2B533F] bg-[#E2ECE5]/60 border border-[#B6D0BF] px-2.5 py-2 flex items-start gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}
