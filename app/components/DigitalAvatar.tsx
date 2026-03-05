import { useState, useEffect, useCallback } from 'react';

export type AvatarState = 'idle' | 'speaking' | 'listening' | 'thinking';

interface DigitalAvatarProps {
  state: AvatarState;
  size?: 'sm' | 'md' | 'lg';
}

export default function DigitalAvatar({ state, size = 'md' }: DigitalAvatarProps) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [, setSpeakingPhase] = useState(0);

  // Size configurations
  const sizeClasses = {
    sm: 'w-24 h-24',
    md: 'w-40 h-40',
    lg: 'w-56 h-56',
  };

  // Blink animation
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 150);
    }, 3000 + Math.random() * 2000);

    return () => clearInterval(blinkInterval);
  }, []);

  // Speaking mouth animation
  useEffect(() => {
    if (state === 'speaking') {
      const interval = setInterval(() => {
        setSpeakingPhase((prev) => (prev + 1) % 4);
        setMouthOpen(0.3 + Math.random() * 0.5);
      }, 150);
      return () => clearInterval(interval);
    } else {
      setMouthOpen(state === 'listening' ? 0.1 : 0.05);
    }
  }, [state]);

  // Get avatar expression based on state
  const getExpression = useCallback(() => {
    switch (state) {
      case 'speaking':
        return {
          eyebrowY: 0,
          eyeScaleY: isBlinking ? 0.1 : 1,
          mouthRadius: 15 + mouthOpen * 15,
          cheekOpacity: 0.3,
        };
      case 'listening':
        return {
          eyebrowY: -2,
          eyeScaleY: isBlinking ? 0.1 : 1.1,
          mouthRadius: 8,
          cheekOpacity: 0.2,
        };
      case 'thinking':
        return {
          eyebrowY: -3,
          eyeScaleY: isBlinking ? 0.1 : 0.9,
          mouthRadius: 5,
          cheekOpacity: 0.1,
        };
      default:
        return {
          eyebrowY: 0,
          eyeScaleY: isBlinking ? 0.1 : 1,
          mouthRadius: 10,
          cheekOpacity: 0.2,
        };
    }
  }, [state, isBlinking, mouthOpen]);

  const expression = getExpression();

  return (
    <div className={`relative ${sizeClasses[size]} flex items-center justify-center`}>
      {/* Background glow */}
      <div 
        className={`absolute inset-0 rounded-full blur-xl transition-colors duration-500 ${
          state === 'speaking' ? 'bg-blue-400/30' : 
          state === 'listening' ? 'bg-green-400/20' :
          state === 'thinking' ? 'bg-yellow-400/20' :
          'bg-purple-400/10'
        }`}
      />

      {/* Avatar SVG */}
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full relative z-10"
      >
        {/* Face base */}
        <ellipse
          cx="100"
          cy="100"
          rx="70"
          ry="80"
          fill="#FDBA74"
          className="transition-all duration-300"
        />

        {/* Ears */}
        <ellipse cx="30" cy="100" rx="12" ry="20" fill="#FDBA74" />
        <ellipse cx="170" cy="100" rx="12" ry="20" fill="#FDBA74" />

        {/* Hair */}
        <path
          d="M 40 70 Q 100 20 160 70 Q 150 50 130 45 Q 100 35 70 45 Q 50 50 40 70"
          fill="#4B5563"
        />

        {/* Eyebrows */}
        <ellipse
          cx="70"
          cy={75 + expression.eyebrowY}
          rx="15"
          ry="4"
          fill="#4B5563"
        />
        <ellipse
          cx="130"
          cy={75 + expression.eyebrowY}
          rx="15"
          ry="4"
          fill="#4B5563"
        />

        {/* Eyes */}
        <ellipse
          cx="70"
          cy="95"
          rx="12"
          ry={12 * expression.eyeScaleY}
          fill="white"
        />
        <ellipse
          cx="130"
          cy="95"
          rx="12"
          ry={12 * expression.eyeScaleY}
          fill="white"
        />

        {/* Pupils */}
        {!isBlinking && (
          <>
            <circle cx="70" cy="95" r="6" fill="#1F2937" />
            <circle cx="130" cy="95" r="6" fill="#1F2937" />
            <circle cx="72" cy="93" r="2" fill="white" />
            <circle cx="132" cy="93" r="2" fill="white" />
          </>
        )}

        {/* Glasses (thinking state) */}
        {state === 'thinking' && (
          <>
            <rect x="50" y="85" width="40" height="25" rx="5" fill="none" stroke="#374151" strokeWidth="2" />
            <rect x="110" y="85" width="40" height="25" rx="5" fill="none" stroke="#374151" strokeWidth="2" />
            <line x1="90" y1="97" x2="110" y2="97" stroke="#374151" strokeWidth="2" />
          </>
        )}

        {/* Nose */}
        <ellipse cx="100" cy="115" rx="6" ry="4" fill="#FB923C" opacity="0.6" />

        {/* Mouth */}
        <ellipse
          cx="100"
          cy="140"
          rx={expression.mouthRadius}
          ry={expression.mouthRadius * 0.6}
          fill="#DC2626"
          className="transition-all duration-150"
        />

        {/* Cheeks */}
        <ellipse cx="50" cy="125" rx="12" ry="8" fill="#F87171" opacity={expression.cheekOpacity} />
        <ellipse cx="150" cy="125" rx="12" ry="8" fill="#F87171" opacity={expression.cheekOpacity} />

        {/* Headphones (listening state) */}
        {state === 'listening' && (
          <>
            <path
              d="M 15 90 Q 15 40 100 35 Q 185 40 185 90"
              fill="none"
              stroke="#374151"
              strokeWidth="6"
            />
            <rect x="5" y="85" width="20" height="35" rx="5" fill="#1F2937" />
            <rect x="175" y="85" width="20" height="35" rx="5" fill="#1F2937" />
            {/* Sound waves */}
            <path d="M 195 100 Q 205 90 205 100 Q 205 110 195 100" fill="none" stroke="#10B981" strokeWidth="2">
              <animate attributeName="opacity" values="0;1;0" dur="1s" repeatCount="indefinite" />
            </path>
            <path d="M 200 95 Q 215 85 215 100 Q 215 115 200 105" fill="none" stroke="#10B981" strokeWidth="2">
              <animate attributeName="opacity" values="0;1;0" dur="1s" begin="0.3s" repeatCount="indefinite" />
            </path>
          </>
        )}

        {/* Speaking indicator */}
        {state === 'speaking' && (
          <g>
            <circle cx="160" cy="60" r="8" fill="#3B82F6">
              <animate attributeName="r" values="6;10;6" dur="0.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0.5;1" dur="0.8s" repeatCount="indefinite" />
            </circle>
            <text x="175" y="65" fontSize="10" fill="#3B82F6" fontWeight="bold">说</text>
          </g>
        )}
      </svg>

      {/* State label */}
      <div className={`absolute -bottom-2 px-3 py-1 rounded-full text-xs font-medium transition-colors duration-300 ${
        state === 'speaking' ? 'bg-blue-500 text-white' :
        state === 'listening' ? 'bg-green-500 text-white' :
        state === 'thinking' ? 'bg-yellow-500 text-white' :
        'bg-gray-200 text-gray-700'
      }`}>
        {state === 'speaking' && '正在提问'}
        {state === 'listening' && '聆听中'}
        {state === 'thinking' && '思考中'}
        {state === 'idle' && '等待中'}
      </div>
    </div>
  );
}
