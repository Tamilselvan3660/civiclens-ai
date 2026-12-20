import React, { useRef, useState } from 'react';
import { Mic, Square, Trash2, Play, Pause } from 'lucide-react';

/**
 * Quick Voice Message recorder matching Reference #5 ("Road Maintenance" screen)
 * Uses native MediaRecorder API to produce an optional audio file uploaded alongside the complaint.
 */
export function VoiceRecorder({ audioFile, onChange }) {
  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const file = new File([blob], `voice-note-${Date.now()}.webm`, { type: blob.type });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        onChange?.(file);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      setError('Microphone permission denied or unavailable on this device.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const clearAudio = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setPlaying(false);
    onChange?.(null);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  };

  return (
    <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 text-center">
      <p className="text-xs text-slate-500 mb-3">
        {recording ? 'Recording voice message... tap stop when finished.' : 'Tap to record audio to explain the current situation.'}
      </p>

      {audioFile && previewUrl && (
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="flex items-center gap-0.5 h-8 px-3 rounded-lg bg-white border border-slate-200">
            {[4, 10, 6, 18, 22, 12, 26, 16, 20, 8, 14, 24, 10, 6, 14, 18, 8].map((h, idx) => (
              <span
                key={idx}
                className="w-0.5 rounded-full bg-slate-500"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
          <audio
            ref={audioRef}
            src={previewUrl}
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
          <button
            type="button"
            onClick={togglePlay}
            className="p-2 rounded-full text-[#0E6AC7] hover:bg-blue-50 transition"
            aria-label={playing ? 'Pause recording' : 'Play recording'}
          >
            {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          </button>
          <button
            type="button"
            onClick={clearAudio}
            className="p-2 rounded-full text-rose-500 hover:bg-rose-50 transition"
            aria-label="Delete recording"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={recording ? stopRecording : startRecording}
        className={`w-14 h-14 mx-auto rounded-full border-2 flex items-center justify-center transition ${
          recording
            ? 'border-rose-500 bg-rose-50 text-rose-600 animate-pulse'
            : 'border-[#0E6AC7] bg-white text-[#0E6AC7] hover:bg-blue-50'
        }`}
        aria-label={recording ? 'Stop recording' : 'Start recording'}
      >
        {recording ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-6 h-6" />}
      </button>

      <p className="text-xs font-semibold text-[#0E6AC7] mt-2">
        {recording ? 'Tap to stop recording' : audioFile ? 'Tap to rerecord audio' : 'Tap to record voice note (optional)'}
      </p>
      {error && <p className="text-xs text-rose-500 mt-2">{error}</p>}
    </div>
  );
}

