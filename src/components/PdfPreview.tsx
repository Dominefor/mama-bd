import {useEffect, useRef, useState} from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfPreviewProps {
  source: string | Uint8Array;
  className?: string;
  maxScale?: number;
}

export function PdfPreview({
  source,
  className = '',
  maxScale = 2.2,
}: PdfPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pageDataUrls, setPageDataUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);

    const renderPdf = async () => {
      try {
        const loadingTask =
          typeof source === 'string'
            ? pdfjsLib.getDocument({url: source})
            : pdfjsLib.getDocument({data: source.slice()});

        const pdf = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }

        const urls: string[] = [];
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({scale: 1});
          const targetWidth = Math.max(
            320,
            containerRef.current?.clientWidth || 360
          );
          const scale = Math.min(
            maxScale,
            (targetWidth * dpr) / baseViewport.width
          );
          const viewport = page.getViewport({scale});

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise;

          if (!cancelled) {
            urls.push(canvas.toDataURL('image/png'));
          }
        }

        void pdf.cleanup();
        void loadingTask.destroy();
        if (!cancelled) {
          setPageDataUrls(urls);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };

    void renderPdf();

    return () => {
      cancelled = true;
    };
  }, [source, maxScale]);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {loading && (
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-[#C9A86A]/35 bg-[#0F1625] p-6 text-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#C9A86A]/25 border-t-[#C9A86A]" />
          <p className="mt-3 text-xs text-[#F3EDE2]/75">
            Открываем сертификат...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-[#C9A86A]/40 bg-[#121A2C] p-4 text-center text-xs text-[#F3EDE2]/80">
          Не удалось отобразить PDF-страницу внутри окна — воспользуйтесь
          кнопкой скачивания ниже.
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-2.5">
          {pageDataUrls.map((url, idx) => (
            <img
              key={idx}
              src={url}
              alt={`Подарочный сертификат в Мариинский театр (стр. ${idx + 1})`}
              className="block h-auto w-full rounded-xl bg-white shadow-md"
            />
          ))}
        </div>
      )}
    </div>
  );
}
