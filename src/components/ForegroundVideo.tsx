import { useCallback, useEffect, useRef, useState } from "react";
import type { WorkCardCoverForeground } from "../works/types";
import { useLoopingVideoRecovery } from "../hooks/useLoopingVideoRecovery";
import { publicAssetUrl } from "../utils/publicAssetUrl";

type VideoForeground = Extract<WorkCardCoverForeground, { type: "video" }>;

interface ForegroundVideoProps {
  foreground: VideoForeground;
  onMediaLoaded: (src: string) => void;
}

export default function ForegroundVideo({ foreground, onMediaLoaded }: ForegroundVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const src = publicAssetUrl(foreground.src);
  const autoPlay = foreground.autoPlay ?? true;
  const muted = foreground.muted ?? true;
  const loop = foreground.loop ?? true;
  const controls = foreground.controls ?? false;
  const playbackRate = foreground.playbackRate ?? 1;
  const [revealedSrc, setRevealedSrc] = useState<string | null>(null);
  const readyToDisplay = !autoPlay || controls || revealedSrc === src;

  const applyPlaybackRate = useCallback((video: HTMLVideoElement | null) => {
    if (!video || !Number.isFinite(playbackRate) || playbackRate <= 0) return;
    if (video.defaultPlaybackRate !== playbackRate) video.defaultPlaybackRate = playbackRate;
    if (video.playbackRate !== playbackRate) video.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    applyPlaybackRate(videoRef.current);
  }, [src, applyPlaybackRate]);

  useLoopingVideoRecovery(videoRef, {
    src,
    enabled: autoPlay && muted && loop && !controls,
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!autoPlay || controls || !video) return;
    let lastObservedTime = video.currentTime;
    let lastProgressAt: number | null = null;
    let finished = false;
    let pausedSince: number | null = null;
    let frameId: number | null = null;
    let timer: number | null = null;
    const events = ["playing", "timeupdate", "progress", "canplay"] as const;

    const stopWatching = () => {
      if (timer !== null) window.clearInterval(timer);
      if (frameId !== null) video.cancelVideoFrameCallback?.(frameId);
      frameId = null;
      events.forEach((event) => video.removeEventListener(event, checkPlayback));
    };
    const reveal = () => {
      finished = true;
      stopWatching();
      setRevealedSrc(src);
    };
    const checkPlayback = () => {
      if (finished) return;
      if (video.error) {
        reveal();
        return;
      }
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      const now = performance.now();
      if (video.currentTime - lastObservedTime > 0.005) lastProgressAt = now;
      lastObservedTime = video.currentTime;
      if (video.paused) {
        const rect = video.getBoundingClientRect();
        const visible = document.visibilityState === "visible" && rect.width > 0 && rect.height > 0 &&
          rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
        pausedSince = visible ? pausedSince ?? performance.now() : null;
        // 自动播放被浏览器禁止时保留静态封面，不让图标永久消失。
        if (pausedSince !== null && performance.now() - pausedSince >= 3000) reveal();
        return;
      }
      pausedSince = null;
      if (video.seeking || video.currentTime < 0.05 || lastProgressAt === null || now - lastProgressAt > 250) return;
      if (video.buffered.length === 0 && video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        reveal();
        return;
      }
      for (let i = 0; i < video.buffered.length; i += 1) {
        const start = video.buffered.start(i);
        const end = video.buffered.end(i);
        const fullyBuffered = start <= 0.05 && Number.isFinite(video.duration) && end >= video.duration - 0.05;
        // 元数据或单个首帧不代表已经开播：有实际进度及启动缓冲后才淡入。
        if (fullyBuffered || (start <= video.currentTime && end - video.currentTime >= 1.5)) {
          reveal();
          return;
        }
      }
    };
    const watchFrame = () => {
      if (finished || typeof video.requestVideoFrameCallback !== "function") return;
      frameId = video.requestVideoFrameCallback(() => {
        frameId = null;
        checkPlayback();
        watchFrame();
      });
    };
    events.forEach((event) => video.addEventListener(event, checkPlayback));
    timer = window.setInterval(checkPlayback, 100);
    watchFrame();
    checkPlayback();
    return () => {
      finished = true;
      stopWatching();
    };
  }, [src, autoPlay, controls]);

  const handleReady = (video: HTMLVideoElement) => {
    applyPlaybackRate(video);
    onMediaLoaded(foreground.src);
  };

  return (
    <video
      ref={videoRef}
      src={src}
      className="block h-auto w-full object-contain"
      style={{ opacity: readyToDisplay ? 1 : 0, transition: "opacity 180ms ease-out" }}
      autoPlay={autoPlay}
      muted={muted}
      playsInline={foreground.playsInline ?? true}
      loop={loop}
      controls={controls}
      preload={foreground.preload ?? "metadata"}
      onContextMenu={(event) => event.preventDefault()}
      onLoadedMetadata={(event) => handleReady(event.currentTarget)}
      onCanPlay={(event) => handleReady(event.currentTarget)}
      onPlay={(event) => applyPlaybackRate(event.currentTarget)}
      onError={() => {
        setRevealedSrc(src);
        onMediaLoaded(foreground.src);
      }}
    />
  );
}
