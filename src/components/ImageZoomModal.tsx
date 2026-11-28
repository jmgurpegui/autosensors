import { useEffect, useRef, useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import { SensorImage } from './SensorImage';

interface ImageZoomModalProps {
  src: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function ImageZoomModal({ src, title, subtitle, onClose }: ImageZoomModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [magnified, setMagnified] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const dialog = dialogRef.current;
    const stage = viewportRef.current;
    if (!dialog || !stage) return;

    dialog.showModal();
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setViewport({ width, height });
    });
    observer.observe(stage);

    return () => {
      observer.disconnect();
      dialog.close();
    };
  }, []);

  const fittedWidth = imageSize.width && viewport.width && viewport.height
    ? Math.min(viewport.width, viewport.height * imageSize.width / imageSize.height)
    : undefined;
  const width = fittedWidth === undefined ? undefined : fittedWidth * (magnified ? 2 : 1);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto h-[92dvh] max-h-none w-[calc(100%-1rem)] max-w-5xl rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-slate-950/90"
    >
      <div className="flex h-full flex-col">
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0 flex-[1_1_14rem]">
            <h3 className="text-sm font-bold text-slate-950">{title}</h3>
            {subtitle && <p className="mt-1 text-xs text-slate-600">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!fittedWidth}
              onClick={() => {
                viewportRef.current?.scrollTo(0, 0);
                setMagnified(!magnified);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-800 disabled:opacity-50"
            >
              {magnified ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}
              {magnified ? 'Ajustar' : 'Ampliar 2×'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor"
              className="flex size-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>
        <div
          ref={viewportRef}
          tabIndex={0}
          role="region"
          aria-label="Imagen ampliable y desplazable"
          className="photo-stage min-h-0 flex-1 overflow-auto overscroll-contain"
        >
          <div
            className="mx-auto flex min-h-full items-center justify-center"
            style={{ width }}
          >
            <SensorImage
              src={src}
              alt={title}
              priority
              onLoad={({ currentTarget }) => setImageSize({
                width: currentTarget.naturalWidth,
                height: currentTarget.naturalHeight,
              })}
              containerClassName="w-full"
              className="block h-auto w-full"
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
