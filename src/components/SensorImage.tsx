import { useEffect, useState, type SyntheticEvent } from 'react';
import { Cpu } from 'lucide-react';

interface SensorImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallbackLabel?: string;
  trimEdge?: boolean;
  priority?: boolean;
  onClick?: () => void;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
}

export function SensorImage({
  src,
  alt,
  className = 'w-full h-full object-contain',
  containerClassName = '',
  fallbackLabel,
  trimEdge = false,
  priority = false,
  onClick,
  onLoad,
}: SensorImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-4 text-center ${containerClassName}`}
      >
        <Cpu className="w-8 h-8 mb-2 text-slate-400" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2">
          {fallbackLabel ?? alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${containerClassName}`} onClick={onClick}>
      <img
        src={src.startsWith('/') && !src.startsWith('//')
          ? import.meta.env.BASE_URL + src.slice(1)
          : src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={onLoad}
        onError={() => setFailed(true)}
        className={`${className} ${trimEdge ? 'photo-trim' : ''}`}
      />
    </div>
  );
}
