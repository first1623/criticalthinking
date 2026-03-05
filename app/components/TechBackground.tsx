import { useEffect, useState } from 'react';

interface Star {
  id: number;
  left: string;
  top: string;
  opacity: number;
  delay: string;
  duration: string;
  size: string;
}

interface TechBackgroundProps {
  /** 是否显示科技网格 */
  showGrid?: boolean;
  /** 是否显示星空粒子 */
  showStars?: boolean;
  /** 是否显示流动光效 */
  showFlow?: boolean;
  /** 网格透明度 */
  gridOpacity?: number;
  /** 自定义渐变颜色 */
  gradientColors?: [string, string, string];
  /** 子元素 */
  children?: React.ReactNode;
  /** 额外样式类 */
  className?: string;
}

/**
 * 科技感背景组件
 * 提供深色空间感背景、科技网格、星空粒子等视觉效果
 * 
 * @example
 * // 作为页面背景
 * <TechBackground>
 *   <YourPageContent />
 * </TechBackground>
 * 
 * // 作为固定背景层
 * <TechBackground showGrid={true} showStars={true} />
 */
export function TechBackground({
  showGrid = true,
  showStars = true,
  showFlow = true,
  gridOpacity = 0.1,
  gradientColors = ['#0B0F1A', '#111827', '#1A1F2F'],
  children,
  className = '',
}: TechBackgroundProps) {
  const [stars, setStars] = useState<Star[]>([]);

  useEffect(() => {
    // 生成随机星星，避免 hydration 不匹配
    const newStars: Star[] = [...Array(50)].map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      opacity: Math.random() * 0.5 + 0.2,
      delay: `${Math.random() * 3}s`,
      duration: `${2 + Math.random() * 3}s`,
      size: Math.random() > 0.8 ? '3px' : '2px',
    }));
    setStars(newStars);
  }, []);

  return (
    <div className={`relative min-h-screen ${className}`}>
      {/* 背景层 - 固定定位 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* 渐变背景 */}
        <div 
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, ${gradientColors[0]} 0%, ${gradientColors[1]} 50%, ${gradientColors[2]} 100%)`,
          }}
        />
        
        {/* 科技网格 */}
        {showGrid && (
          <div 
            className="absolute inset-0"
            style={{
              opacity: gridOpacity,
              backgroundImage: `
                linear-gradient(rgba(59, 130, 246, 0.3) 1px, transparent 1px),
                linear-gradient(90deg, rgba(59, 130, 246, 0.3) 1px, transparent 1px)
              `,
              backgroundSize: '60px 60px',
              transform: 'perspective(500px) rotateX(60deg) translateY(-100px)',
              transformOrigin: 'center top',
            }}
          />
        )}
        
        {/* 星空粒子 */}
        {showStars && stars.map((star) => (
          <div
            key={star.id}
            className="absolute bg-white rounded-full animate-pulse"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
          />
        ))}
        
        {/* 流动光效 - 水平光带 */}
        {showFlow && (
          <>
            <div 
              className="absolute h-px w-full animate-pulse"
              style={{
                top: '30%',
                background: 'linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.3), transparent)',
                animation: 'flowLine 8s linear infinite',
              }}
            />
            <div 
              className="absolute h-px w-full animate-pulse"
              style={{
                top: '70%',
                background: 'linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.2), transparent)',
                animation: 'flowLine 12s linear infinite reverse',
              }}
            />
          </>
        )}
        
        {/* 边缘光晕 */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 30%, rgba(11, 15, 26, 0.6) 100%)',
          }}
        />
        
        {/* 角落光效 */}
        <div 
          className="absolute top-0 left-0 w-96 h-96 opacity-20"
          style={{
            background: 'radial-gradient(circle at top left, rgba(59, 130, 246, 0.4), transparent 70%)',
          }}
        />
        <div 
          className="absolute bottom-0 right-0 w-96 h-96 opacity-20"
          style={{
            background: 'radial-gradient(circle at bottom right, rgba(139, 92, 246, 0.3), transparent 70%)',
          }}
        />
      </div>

      {/* 内容层 */}
      <div className="relative z-10">
        {children}
      </div>

      {/* 全局动画样式 */}
      <style>{`
        @keyframes flowLine {
          0% { transform: translateX(-100%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/**
 * 玻璃态卡片组件
 * 提供统一的毛玻璃效果卡片样式
 */
export function GlassCard({
  children,
  className = '',
  hover = true,
  glow = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
}) {
  return (
    <div
      className={`
        backdrop-blur-xl 
        bg-white/5 
        border border-white/10 
        rounded-3xl
        ${hover ? 'hover:bg-white/10 hover:border-white/20 hover:-translate-y-1 hover:shadow-2xl' : ''}
        ${glow ? 'shadow-[0_0_40px_rgba(59,130,246,0.1)]' : ''}
        transition-all duration-500
        ${className}
      `}
    >
      {children}
    </div>
  );
}

/**
 * 悬浮稿件卡片组件
 * 用于显示背景中的稿件内容
 */
export function FloatingDocument({
  title,
  content,
  icon: Icon,
  className = '',
}: {
  title: string;
  content: string;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <div
      className={`
        absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/4
        w-[80%] max-w-4xl
        backdrop-blur-2xl
        bg-white/5
        border border-white/10
        rounded-[32px]
        shadow-[0_8px_60px_rgba(0,0,0,0.5),0_0_40px_rgba(59,130,246,0.1)]
        p-8
        z-0
        pointer-events-none
        ${className}
      `}
    >
      {/* 标题 */}
      <div className="flex items-center gap-3 mb-4">
        {Icon && <Icon className="w-5 h-5 text-blue-400" />}
        <h3 className="text-lg font-semibold text-white/90">{title}</h3>
      </div>
      
      {/* 内容 */}
      <p className="text-white/60 text-base leading-relaxed line-clamp-4">
        {content}
      </p>
      
      {/* 底部光效线 */}
      <div className="mt-6 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />
    </div>
  );
}

/**
 * 发光按钮组件
 */
export function GlowButton({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
}) {
  const variantStyles = {
    primary: 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_20px_rgba(59,130,246,0.5)]',
    secondary: 'bg-white/10 hover:bg-white/20 text-white border border-white/20',
    danger: 'bg-red-600 hover:bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)]',
    ghost: 'bg-transparent hover:bg-white/10 text-white/80',
  };

  const sizeStyles = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        rounded-xl font-medium
        transition-all duration-300
        hover:scale-105 active:scale-95
        disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
    >
      {children}
    </button>
  );
}

export default TechBackground;
