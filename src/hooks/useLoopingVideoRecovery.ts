import { useEffect, type RefObject } from "react";

const CHECK_INTERVAL_MS = 1000;
const STALL_MS = 4500;
const RECOVERY_COOLDOWN_MS = 8000;
const HEALTHY_RESET_MS = 10000;
const MAX_RECOVERY_ATTEMPTS = 3;

/** 仅为可见的自动循环装饰视频兜底，不接管离屏播放或正常网络等待。 */
export function useLoopingVideoRecovery(
  videoRef: RefObject<HTMLVideoElement | null>,
  { src, enabled }: { src: string; enabled: boolean }
) {
  useEffect(() => {
    const video = videoRef.current;
    if (!enabled || !video) return;

    let disposed = false;
    let pageHidden = false;
    let active = false;
    let playBlocked = false;
    let recoveryAttempts = 0;
    let lastRecoveryAt = -Infinity;
    let healthySince: number | null = null;
    let lastTime = video.currentTime;
    let lastTimeProgressAt = performance.now();
    let lastFrameAt = lastTimeProgressAt;
    let lastFrameMediaTime: number | null = null;
    let frameCallbackId: number | null = null;
    const supportsFrameCallback =
      typeof video.requestVideoFrameCallback === "function" &&
      typeof video.cancelVideoFrameCallback === "function";

    const isVisible = () => {
      if (disposed || pageHidden || document.visibilityState !== "visible" || !video.isConnected) return false;
      const rect = video.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 &&
        rect.top < window.innerHeight && rect.left < window.innerWidth;
    };

    const resetClock = (now = performance.now()) => {
      lastTime = video.currentTime;
      lastTimeProgressAt = now;
      lastFrameAt = now;
      lastFrameMediaTime = null;
      healthySince = null;
    };

    const cancelFrameWatch = () => {
      if (frameCallbackId !== null) {
        video.cancelVideoFrameCallback(frameCallbackId);
        frameCallbackId = null;
      }
    };

    const watchFrame = () => {
      if (!supportsFrameCallback || frameCallbackId !== null || !active || disposed) return;
      frameCallbackId = video.requestVideoFrameCallback((_now, metadata) => {
        frameCallbackId = null;
        if (!active || !isVisible()) return;
        const now = performance.now();
        lastFrameAt = now;
        // 短循环可能与 1 秒采样同相位，实际帧时间也用于判断进展。
        if (lastFrameMediaTime === null || Math.abs(metadata.mediaTime - lastFrameMediaTime) > 0.0001) {
          lastTimeProgressAt = now;
        }
        lastFrameMediaTime = metadata.mediaTime;
        watchFrame();
      });
    };

    const tryPlay = () => {
      if (playBlocked || !isVisible()) return;
      try {
        void video.play().catch((error: unknown) => {
          if (disposed) return;
          if (error instanceof DOMException &&
              (error.name === "NotAllowedError" || error.name === "NotSupportedError")) {
            // 尊重浏览器播放策略；同一资源不再重试被明确拒绝的播放。
            playBlocked = true;
          }
        });
      } catch {
        playBlocked = true;
      }
    };

    const syncActivity = (reset = false) => {
      const nextActive = isVisible();
      if (nextActive === active && !reset) return;
      active = nextActive;
      resetClock();
      cancelFrameWatch();
      if (active) {
        watchFrame();
        if (recoveryAttempts < MAX_RECOVERY_ATTEMPTS) tryPlay();
      }
    };

    const hasPlayableData = () => {
      if (video.error) return false;
      const time = video.currentTime;
      const nearEnd = Number.isFinite(video.duration) && video.duration - time < 0.35;
      for (let i = 0; i < video.buffered.length; i += 1) {
        const start = video.buffered.start(i);
        const end = video.buffered.end(i);
        if (start <= time + 0.05 && end - time > 0.35) return true;
        // 原生 loop 卡在结尾时，需要确认开头已缓冲，才能回寻。
        if (nearEnd && start <= 0.05 && end > 0.35) return true;
      }
      return video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
    };

    const checkProgress = () => {
      syncActivity();
      if (!active || playBlocked) return;
      watchFrame();
      const now = performance.now();
      const time = video.currentTime;
      if (Math.abs(time - lastTime) > 0.01) lastTimeProgressAt = now;
      lastTime = time;

      if (!hasPlayableData()) {
        // 缓冲不足时给浏览器自行继续下载，恢复数据后重新等待停滞阈值。
        resetClock(now);
        return;
      }

      const clockStalled = now - lastTimeProgressAt >= STALL_MS;
      const framesStalled = supportsFrameCallback && now - lastFrameAt >= STALL_MS;
      if (!clockStalled && !framesStalled) {
        if (now - lastTimeProgressAt < CHECK_INTERVAL_MS * 2 &&
            (!supportsFrameCallback || now - lastFrameAt < CHECK_INTERVAL_MS * 2)) {
          healthySince ??= now;
          if (now - healthySince >= HEALTHY_RESET_MS) recoveryAttempts = 0;
        } else {
          healthySince = null;
        }
        return;
      }

      healthySince = null;
      if (recoveryAttempts >= MAX_RECOVERY_ATTEMPTS || now - lastRecoveryAt < RECOVERY_COOLDOWN_MS) return;
      recoveryAttempts += 1;
      lastRecoveryAt = now;
      resetClock(now);
      try {
        video.currentTime = 0;
        tryPlay();
      } catch {
        // 不调用 load() 反复下载；最多连续尝试三次，实际正常播放后才恢复预算。
      }
    };

    const handleVisibility = () => syncActivity(true);
    const handlePageHide = () => {
      pageHidden = true;
      syncActivity(true);
    };
    const handlePageShow = () => {
      pageHidden = false;
      syncActivity(true);
    };
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(() => syncActivity(), { threshold: 0 })
      : null;
    observer?.observe(video);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    syncActivity();
    const timer = window.setInterval(checkProgress, CHECK_INTERVAL_MS);

    return () => {
      disposed = true;
      active = false;
      window.clearInterval(timer);
      observer?.disconnect();
      cancelFrameWatch();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [videoRef, src, enabled]);
}
