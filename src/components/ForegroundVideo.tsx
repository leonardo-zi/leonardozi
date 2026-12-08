import { useCallback, useEffect, useRef } from "react";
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

  const handleReady = (video: HTMLVideoElement) => {
    applyPlaybackRate(video);
    onMediaLoaded(foreground.src);
  };

  return (
    <video
      ref={videoRef}
      src={src}
      className="block h-auto w-full object-contain"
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
      onError={() => onMediaLoaded(foreground.src)}
    />
  );
}
