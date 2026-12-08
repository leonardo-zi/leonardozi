import { useEffect, useRef, useState } from "react";
import type { AlbumItem } from "../../../data/albumCatalog";
import SmartImage from "../../../components/SmartImage";
import { useLoopingVideoRecovery } from "../../../hooks/useLoopingVideoRecovery";

// 与 MusicPage 列数及 SiteLayout 桌面端 360px 侧栏保持一致。
const COVER_SIZES = [
  "(min-width: 1360px) calc((100vw - 440px) / 4)",
  "(min-width: 960px) calc((100vw - 424px) / 3)",
  "(min-width: 801px) calc((100vw - 408px) / 2)",
  "(min-width: 560px) calc((100vw - 48px) / 2)",
  "calc(100vw - 32px)",
].join(", ");

export default function AlbumCard({ item, index }: { item: AlbumItem; index: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [attachedVideo, setAttachedVideo] = useState<string | null>(null);
  const [readyVideo, setReadyVideo] = useState<string | null>(null);
  const attachVideo = item.mediaType === "video" && attachedVideo === item.image;

  useEffect(() => {
    if (item.mediaType !== "video") return;
    const container = containerRef.current;
    if (!container) return;
    if (typeof IntersectionObserver !== "function") {
      setAttachedVideo(item.image);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setAttachedVideo(item.image);
      observer.disconnect();
    }, { rootMargin: "300px 0px", threshold: 0 });
    observer.observe(container);
    return () => observer.disconnect();
  }, [item.image, item.mediaType]);

  useLoopingVideoRecovery(videoRef, { src: item.image, enabled: attachVideo });

  return (
    <article className="min-w-0">
      <div ref={containerRef} className="aspect-square w-full border-[0.8px] border-[#E6E6E6] bg-[rgba(162,157,150,0.12)] contain-layout">
        <div className="relative h-full w-full overflow-hidden">
          {item.mediaType === "video" ? (
            <>
              {item.poster && (
                <SmartImage
                  src={item.poster}
                  alt=""
                  aria-hidden
                  loading={index < 8 ? "eager" : "lazy"}
                  decoding="async"
                  containerClassName="h-full w-full"
                  className="block h-full w-full object-cover"
                />
              )}
              {attachVideo && (
                <video
                  ref={videoRef}
                  src={item.image}
                  poster={item.poster}
                  className="pointer-events-none absolute inset-0 block h-full w-full object-cover"
                  style={{ opacity: readyVideo === item.image ? 1 : 0, transition: "opacity 180ms ease-out" }}
                  autoPlay muted playsInline loop preload="auto"
                  aria-label={item.album}
                  onLoadedData={() => setReadyVideo(item.image)}
                  onContextMenu={(event) => event.preventDefault()}
                />
              )}
            </>
          ) : (
            <SmartImage
              src={item.image}
              srcSet={item.srcSet}
              sizes={item.srcSet ? COVER_SIZES : undefined}
              alt={item.album}
              loading={index < 8 ? "eager" : "lazy"}
              fetchPriority={index < 4 ? "high" : "auto"}
              containerClassName="h-full w-full"
              className="block h-full w-full object-cover"
              decoding="async"
            />
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-col gap-0.5 leading-[16px]">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 truncate text-[12px] font-normal text-[#000000]">{item.album}</h3>
          <div className="shrink-0 text-[12px] text-[#000000] tabular-nums">{item.year}</div>
        </div>
        <div className="text-[11px] text-[#888888] truncate">{item.artist}</div>
      </div>
    </article>
  );
}
