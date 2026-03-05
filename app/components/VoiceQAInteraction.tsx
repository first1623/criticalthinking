import { useState, useEffect, useCallback, useRef } from 'react';
import DigitalAvatar, { type AvatarState } from './DigitalAvatar';
import VoiceRecorder, { type VoiceRecording } from './VoiceRecorder';
import { Volume2, VolumeX, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

export interface VoiceQAResponse {
  audioRecording: VoiceRecording;
  transcribedText?: string; // Optional: if using speech-to-text
}

interface VoiceQAInteractionProps {
  question: string;
  subtitle?: string; // For clue information
  roundNumber: number;
  totalRounds: number;
  onResponseComplete: (response: VoiceQAResponse) => void;
  onSkip?: () => void;
  autoPlayQuestion?: boolean;
  maxRecordingDuration?: number;
}

export default function VoiceQAInteraction({
  question,
  subtitle,
  roundNumber,
  totalRounds,
  onResponseComplete,
  onSkip,
  autoPlayQuestion = true,
  maxRecordingDuration = 300,
}: VoiceQAInteractionProps) {
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitle, setShowSubtitle] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [hasSpokenQuestion, setHasSpokenQuestion] = useState(false);

  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const hasAutoPlayed = useRef(false);

  // TTS - Text to Speech
  const speakQuestion = useCallback(() => {
    if (!('speechSynthesis' in window) || isMuted) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(question);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1;

    utterance.onstart = () => {
      setAvatarState('speaking');
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setAvatarState('listening');
      setIsSpeaking(false);
      setHasSpokenQuestion(true);
    };

    utterance.onerror = (event) => {
      console.error('TTS Error:', event);
      setAvatarState('listening');
      setIsSpeaking(false);
      setHasSpokenQuestion(true);
    };

    speechSynthesisRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [question, isMuted]);

  // Auto play question on mount
  useEffect(() => {
    if (autoPlayQuestion && !hasAutoPlayed.current) {
      hasAutoPlayed.current = true;
      // Small delay for better UX
      const timer = setTimeout(() => {
        speakQuestion();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [autoPlayQuestion, speakQuestion]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (speechSynthesisRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleRecordingStart = useCallback(() => {
    setAvatarState('listening');
  }, []);

  const handleRecordingComplete = useCallback(
    async (recording: VoiceRecording) => {
      setIsUploading(true);
      setAvatarState('thinking');

      // Simulate upload delay
      await new Promise((resolve) => setTimeout(resolve, 500));

      onResponseComplete({
        audioRecording: recording,
      });

      setIsUploading(false);
    },
    [onResponseComplete]
  );

  const toggleMute = () => {
    setIsMuted((prev) => {
      if (!prev) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      return !prev;
    });
  };

  const progress = (roundNumber / totalRounds) * 100;

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>进度: {roundNumber} / {totalRounds}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Left: Digital Avatar */}
        <div className="flex flex-col items-center">
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-6 shadow-inner">
            <DigitalAvatar state={avatarState} size="lg" />
          </div>

          {/* Audio controls */}
          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={toggleMute}
              className={`p-2 rounded-full transition-colors ${
                isMuted ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
              }`}
              title={isMuted ? '取消静音' : '静音'}
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            {!hasSpokenQuestion && !isSpeaking && (
              <button
                onClick={speakQuestion}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full text-sm font-medium transition-colors"
              >
                播放问题
              </button>
            )}

            {isSpeaking && (
              <span className="flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                播报中...
              </span>
            )}
          </div>
        </div>

        {/* Right: Question and Recording */}
        <div className="space-y-4">
          {/* Question card */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
                问题 {roundNumber}
              </span>
              {subtitle && (
                <button
                  onClick={() => setShowSubtitle(!showSubtitle)}
                  className="text-gray-400 hover:text-gray-600 flex items-center gap-1 text-sm"
                >
                  背景
                  {showSubtitle ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              )}
            </div>

            <h3 className="text-lg font-medium text-gray-900 leading-relaxed">
              {question}
            </h3>

            {/* Subtitle/Clue */}
            {subtitle && showSubtitle && (
              <div className="mt-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg">
                <p className="text-sm text-gray-700">{subtitle}</p>
              </div>
            )}
          </div>

          {/* Recording section */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h4 className="text-sm font-medium text-gray-700 mb-4 text-center">
              {avatarState === 'listening'
                ? '正在聆听，请说出您的回答...'
                : avatarState === 'speaking'
                ? '请听题...'
                : '点击下方按钮开始录音'}
            </h4>

            {isUploading ? (
              <div className="flex flex-col items-center py-8">
                <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                <p className="text-gray-600">正在保存录音...</p>
              </div>
            ) : (
              <VoiceRecorder
                onRecordingComplete={handleRecordingComplete}
                onRecordingStart={handleRecordingStart}
                maxDuration={maxRecordingDuration}
                questionText={question}
              />
            )}
          </div>

          {/* Skip button (optional) */}
          {onSkip && !isUploading && (
            <div className="text-center">
              <button
                onClick={onSkip}
                className="text-sm text-gray-500 hover:text-gray-700 underline"
              >
                跳过此题
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tips */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-700 text-center">
          💡 提示：请清晰、完整地表达您的观点和理由，录音最长 {Math.floor(maxRecordingDuration / 60)} 分钟
        </p>
      </div>
    </div>
  );
}
