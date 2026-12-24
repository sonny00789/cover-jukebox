import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { UiStrings } from '../i18n';

interface ObsModalProps {
  labels: UiStrings['obsModal'];
  onClose: () => void;
  onOpenWindow: () => boolean;
}

const SOURCE_WIDTH = 1200;
const SOURCE_HEIGHT = 700;

export function ObsModal({ labels, onClose, onOpenWindow }: ObsModalProps) {
  const url = location.origin + location.pathname + '?obs';
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [popupBlocked, setPopupBlocked] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    closeButtonRef.current?.focus();
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040912]/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="obs-modal-title"
    >
      <div
        className="cnc-faceplate w-full max-w-[640px] max-h-[90svh] !rounded-[12px] overflow-y-auto jb-scroll shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_0_2px_rgba(12,20,34,0.95)]"
        onClick={(event) => event.stopPropagation()}
      >
        <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />

        <div className="px-4 py-2.5 flex items-center justify-between gap-2">
          <h2 id="obs-modal-title" className="flex items-center gap-2 text-sm sm:text-base font-black text-[#0f1b2d]">
            <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#27c7ff] border border-slate-900 shadow-[0_0_6px_#27c7ff] shrink-0" />
            {labels.title}
          </h2>
          <div className="hw-key-slot shrink-0">
            <button ref={closeButtonRef} type="button" onClick={onClose} aria-label={labels.close} className="hw-key p-1 rounded-[4px] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="cnc-groove" />

        <div className="p-3.5 sm:p-4 space-y-3 text-[12.5px] font-bold text-[#1e293b] leading-relaxed">
          <section className="ticket-paper-surface rounded-[10px] border-2 border-[#314056] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_rgba(0,0,0,0.35)] p-3.5 space-y-2">
            <h3 className="text-[#0f2342] font-black text-sm">{labels.browserHeading}</h3>
            <p>{labels.browserSource(SOURCE_WIDTH, SOURCE_HEIGHT)}</p>
            <div className="flex items-stretch gap-2">
              <input
                aria-label={labels.url}
                readOnly
                value={url}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-[6px] border border-slate-700 bg-[#0b1322] px-2.5 font-mono text-sky-100 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]"
              />
              <div className="hw-key-slot shrink-0">
                <button type="button" onClick={copyUrl} className="hw-key px-2.5 py-1 rounded-[5px] font-black cursor-pointer">
                  {copyStatus === 'copied' ? labels.copied : labels.copy}
                </button>
              </div>
            </div>
            <div role="status" className="text-rose-800">
              {copyStatus === 'failed' && labels.copyFailed}
            </div>
            <p>{labels.interact}</p>
            <p>{labels.audio}</p>
          </section>

          <section className="ticket-paper-surface rounded-[10px] border-2 border-[#314056] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_rgba(0,0,0,0.35)] p-3.5 space-y-2">
            <h3 className="text-[#0f2342] font-black text-sm">{labels.windowHeading}</h3>
            <p>{labels.windowCapture}</p>
            <div className="hw-key-slot inline-flex">
              <button type="button" onClick={() => setPopupBlocked(!onOpenWindow())} className="hw-key px-2.5 py-1 rounded-[5px] font-black cursor-pointer">
                {labels.openWindow}
              </button>
            </div>
            <div role="status" className="text-rose-800">
              {popupBlocked && labels.popupBlocked}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
