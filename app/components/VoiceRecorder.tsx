import { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, Square, RotateCcw, Play, Check } from 'lucide-react';
import AudioVisualizer from './AudioVisualizer';

export interface VoiceRecording {
  blob: Blob;
  url: string;
  duration: number; // seconds
  timestamp: string;
}

interface VoiceRecorderProps {
  onRecordingComplete: (recording: VoiceRecording) => void;
  onRecordingStart?: () => void;
  maxDuration?: number; // seconds, default 300 (5 minutes)
  questionText?: string; // For future TTS feature
}

export default function VoiceRecorder({
  onRecordingComplete,
  onRecordingStart,
  maxDuration = 300,
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Check microphone permission on mount
  useEffect(() => {
    const checkPermission = async () => {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
          setPermissionState(result.state as 'prompt' | 'granted' | 'denied');
          result.addEventListener('change', () => {
            setPermissionState(result.state as 'prompt' | 'granted' | 'denied');
          });
        }
      } catch {
        // Some browsers don't support querying microphone permission
      }
    };
    checkPermission();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
      });

      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm',
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioBlob(audioBlob);
        setAudioUrl(url);

        onRecordingComplete({
          blob: audioBlob,
          url,
          duration: recordingTime,
          timestamp: new Date().toISOString(),
        });

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      mediaRecorder.start(1000); // Collect data every second
      setIsRecording(true);
      setRecordingTime(0);
      onRecordingStart?.();

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= maxDuration) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error('Recording error:', err);
      setError('无法访问麦克风，请检查权限设置');
      setPermissionState('denied');
    }
  }, [maxDuration, onRecordingComplete, onRecordingStart, recordingTime]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, [isRecording]);

  const resetRecording = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    setIsPlaying(false);
  }, [audioUrl]);

  const playRecording = useCallback(() => {
    if (!audioUrl) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlaying(false);
    }

    if (isPlaying) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  }, [audioUrl, isPlaying]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Request permission UI
  if (permissionState === 'denied') {
    return (
      <div className="p-6 bg-red-50 rounded-xl text-center">
        <div className="text-red-500 mb-2">
          <Mic className="w-12 h-12 mx-auto" />
        </div>
        <p className="text-red-700 font-medium">麦克风权限被拒绝</p>
        <p className="text-red-600 text-sm mt-1">
          请在浏览器设置中允许使用麦克风，然后刷新页面
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Error display */}
      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Audio Visualizer */}
      {isRecording && (
        <AudioVisualizer isRecording={isRecording} audioStream={streamRef.current} />
      )}

      {/* Recording Controls */}
      <div className="flex flex-col items-center gap-4">
        {!isRecording && !audioBlob && (
          <button
            onClick={startRecording}
            className="group relative w-24 h-24 rounded-full bg-gradient-to-br from-red-500 to-red-600 
                       hover:from-red-600 hover:to-red-700 shadow-lg hover:shadow-xl 
                       transition-all duration-300 flex items-center justify-center"
          >
            <Mic className="w-10 h-10 text-white" />
            <span className="absolute -bottom-8 text-sm text-gray-600 font-medium">
              点击录音
            </span>
            {/* Pulse animation */}
            <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-0 group-hover:opacity-20" />
          </button>
        )}

        {isRecording && (
          <div className="flex flex-col items-center gap-3">
            {/* Timer */}
            <div className="text-3xl font-mono font-bold text-red-600">
              {formatTime(recordingTime)}
            </div>
            <div className="text-sm text-gray-500">
              最长 {formatTime(maxDuration)}
            </div>

            {/* Stop button */}
            <button
              onClick={stopRecording}
              className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 
                         shadow-lg transition-all duration-200 flex items-center justify-center
                         animate-pulse"
            >
              <Square className="w-8 h-8 text-white fill-white" />
            </button>
            <span className="text-sm text-red-600 font-medium">点击停止</span>
          </div>
        )}

        {!isRecording && audioBlob && (
          <div className="flex flex-col items-center gap-4 w-full">
            {/* Playback and controls */}
            <div className="flex items-center gap-4">
              {/* Play/Preview button */}
              <button
                onClick={playRecording}
                className="w-16 h-16 rounded-full bg-blue-500 hover:bg-blue-600 
                           shadow-lg transition-all duration-200 flex items-center justify-center"
              >
                {isPlaying ? (
                  <Square className="w-6 h-6 text-white fill-white" />
                ) : (
                  <Play className="w-6 h-6 text-white ml-1" />
                )}
              </button>

              {/* Duration display */}
              <div className="text-lg font-medium text-gray-700">
                录音时长: {formatTime(recordingTime)}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-3">
              <button
                onClick={resetRecording}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 
                           text-gray-700 rounded-lg transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                重录
              </button>
              <button
                onClick={() => {
                  onRecordingComplete({
                    blob: audioBlob,
                    url: audioUrl!,
                    duration: recordingTime,
                    timestamp: new Date().toISOString(),
                  });
                }}
                className="flex items-center gap-2 px-6 py-2 bg-green-500 hover:bg-green-600 
                           text-white rounded-lg transition-colors font-medium"
              >
                <Check className="w-4 h-4" />
                确认并继续
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hidden audio element for playback */}
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} className="hidden" />
      )}
    </div>
  );
}
