import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, RotateCcw, Play, Pause, Volume2 } from 'lucide-react';

interface VoiceInputProps {
  value: string;
  onChange: (value: string) => void;
  onInputEvent?: () => void;
  placeholder?: string;
  disabled?: boolean;
}

// 检查浏览器是否支持语音识别
const isSpeechRecognitionSupported = () => {
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
};

// 获取 SpeechRecognition 构造函数
const getSpeechRecognition = () => {
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
};

export default function VoiceInput({
  value,
  onChange,
  onInputEvent,
  placeholder = '点击麦克风开始录音...',
  disabled = false,
}: VoiceInputProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // 检查支持情况
  useEffect(() => {
    setIsSupported(isSpeechRecognitionSupported());
  }, []);

  // 清理资源
  const cleanup = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
      mediaRecorderRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  // 音频可视化
  const startAudioVisualization = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;
      
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateAudioLevel = () => {
        if (!isRecording || isPaused) return;
        
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(average / 255);
        
        requestAnimationFrame(updateAudioLevel);
      };
      
      updateAudioLevel();
    } catch (err) {
      console.error('音频可视化错误:', err);
    }
  };

  // 开始录音
  const startRecording = async () => {
    setError(null);
    
    if (!isSpeechRecognitionSupported()) {
      setError('您的浏览器不支持语音识别功能，请使用 Chrome、Edge 或 Safari 浏览器');
      return;
    }

    try {
      // 请求麦克风权限
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const SpeechRecognition = getSpeechRecognition();
      const recognition = new SpeechRecognition();
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'zh-CN';
      
      recognition.onstart = () => {
        setIsRecording(true);
        setIsPaused(false);
        setRecordingTime(0);
        
        // 开始计时
        timerRef.current = setInterval(() => {
          setRecordingTime(prev => prev + 1);
        }, 1000);
        
        // 开始音频可视化
        startAudioVisualization();
      };
      
      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        
        if (finalTranscript) {
          onChange(value + (value ? ' ' : '') + finalTranscript);
          onInputEvent?.();
        }
        
        setInterimText(interimTranscript);
        
        if (interimTranscript || finalTranscript) {
          onInputEvent?.();
        }
      };
      
      recognition.onerror = (event: any) => {
        console.error('语音识别错误:', event.error);
        if (event.error === 'not-allowed') {
          setError('麦克风权限被拒绝，请在浏览器设置中允许访问麦克风');
        } else if (event.error === 'no-speech') {
          setError('未检测到语音，请尝试大声说话或检查麦克风');
        } else {
          setError(`语音识别错误: ${event.error}`);
        }
        stopRecording();
      };
      
      recognition.onend = () => {
        // 如果不是手动停止，自动重启
        if (isRecording && !isPaused) {
          try {
            recognition.start();
          } catch (e) {}
        }
      };
      
      recognitionRef.current = recognition;
      recognition.start();
      
    } catch (err) {
      console.error('启动录音失败:', err);
      setError('无法访问麦克风，请检查设备权限设置');
    }
  };

  // 停止录音
  const stopRecording = () => {
    cleanup();
    setIsRecording(false);
    setIsPaused(false);
    setInterimText('');
    setAudioLevel(0);
  };

  // 暂停/继续录音
  const togglePause = () => {
    if (isPaused) {
      // 继续
      setIsPaused(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {}
      }
    } else {
      // 暂停
      setIsPaused(true);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    }
  };

  // 重置
  const handleReset = () => {
    if (isRecording) {
      stopRecording();
    }
    onChange('');
    setInterimText('');
  };

  // 格式化时间
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 文本编辑
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    onInputEvent?.();
  };

  if (!isSupported) {
    return (
      <div className="w-full">
        <textarea
          value={value}
          onChange={handleTextChange}
          disabled={disabled}
          placeholder="您的浏览器不支持语音输入，请直接输入文字..."
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[200px] resize-y"
        />
        <p className="text-xs text-amber-600 mt-1">
          提示：使用 Chrome、Edge 或 Safari 浏览器可获得语音输入体验
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* 语音控制面板 */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-100">
        <div className="flex items-center justify-between">
          {/* 录音状态显示 */}
          <div className="flex items-center gap-4">
            {isRecording ? (
              <>
                {/* 音频波形动画 */}
                <div className="flex items-center gap-1 h-8">
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-1 bg-blue-500 rounded-full transition-all duration-150 ${
                        isPaused ? 'h-2' : ''
                      }`}
                      style={{
                        height: isPaused 
                          ? '8px' 
                          : `${Math.max(8, Math.min(32, audioLevel * 32 + Math.random() * 16))}px`,
                        animationDelay: `${i * 0.05}s`,
                      }}
                    />
                  ))}
                </div>
                
                {/* 录音时间 */}
                <div className={`text-lg font-mono font-semibold ${
                  isPaused ? 'text-amber-500' : 'text-red-500'
                }`}>
                  {isPaused && <Pause className="inline w-4 h-4 mr-1" />}
                  {formatTime(recordingTime)}
                </div>
                
                <span className={`text-sm ${isPaused ? 'text-amber-600' : 'text-red-600'}`}>
                  {isPaused ? '已暂停' : '正在录音...'}
                </span>
              </>
            ) : (
              <div className="flex items-center gap-2 text-gray-500">
                <Volume2 className="w-5 h-5" />
                <span className="text-sm">点击麦克风开始语音输入</span>
              </div>
            )}
          </div>
          
          {/* 控制按钮 */}
          <div className="flex items-center gap-2">
            {isRecording ? (
              <>
                {/* 暂停/继续 */}
                <button
                  onClick={togglePause}
                  className={`p-3 rounded-full transition-colors ${
                    isPaused 
                      ? 'bg-green-100 text-green-600 hover:bg-green-200' 
                      : 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                  }`}
                  title={isPaused ? '继续录音' : '暂停录音'}
                >
                  {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                </button>
                
                {/* 停止 */}
                <button
                  onClick={stopRecording}
                  className="p-3 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                  title="停止录音"
                >
                  <Square className="w-5 h-5 fill-current" />
                </button>
              </>
            ) : (
              /* 开始录音 */
              <button
                onClick={startRecording}
                disabled={disabled}
                className="p-4 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all transform hover:scale-105 shadow-lg"
                title="开始录音"
              >
                <Mic className="w-6 h-6" />
              </button>
            )}
            
            {/* 重置 */}
            {(value || interimText) && (
              <button
                onClick={handleReset}
                className="p-3 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                title="清空内容"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
        
        {/* 错误提示 */}
        {error && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}
      </div>
      
      {/* 文本显示/编辑区 */}
      <div className="relative">
        <textarea
          value={value + (interimText ? (value ? ' ' : '') + interimText : '')}
          onChange={handleTextChange}
          disabled={disabled || isRecording}
          placeholder={isRecording ? '正在听写...' : placeholder}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[200px] resize-y transition-colors ${
            isRecording 
              ? 'bg-blue-50/50 border-blue-200' 
              : 'bg-white border-gray-300'
          } ${interimText ? 'text-gray-600' : 'text-gray-900'}`}
        />
        
        {/* 录音中遮罩提示 */}
        {isRecording && (
          <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            录音中
          </div>
        )}
      </div>
      
      {/* 提示信息 */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>
          {isRecording 
            ? '语音实时转文字中，可直接编辑文本' 
            : '支持实时语音转文字，录音后可编辑'
          }
        </span>
        <span>已输入 {value.length} 字</span>
      </div>
    </div>
  );
}
