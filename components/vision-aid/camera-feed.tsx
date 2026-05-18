'use client';

import {
  useRef,
  useEffect,
  useCallback,
} from 'react';

import { Eye } from 'lucide-react';

import type { TrackedObject } from '@/lib/types';

interface CameraFeedProps {
  isRunning: boolean;
  detections: TrackedObject[];
  onFrameCapture: (frame: string) => void;
}

const CAPTURE_INTERVAL_MS = 90;

export function CameraFeed({
  isRunning,
  detections,
  onFrameCapture,
}: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const overlayRef =
    useRef<HTMLCanvasElement>(null);

  const animationRef = useRef<number | null>(null);

  const lastCaptureRef = useRef(0);

  const streamRef = useRef<MediaStream | null>(
    null
  );

  const getColorForDanger = (
    dangerLevel: string
  ): string => {
    switch (dangerLevel) {
      case 'high':
        return '#ef4444';

      case 'medium':
        return '#f59e0b';

      default:
        return '#10b981';
    }
  };

  const startCamera = useCallback(async () => {
    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            width: {
              ideal: 640,
            },
            height: {
              ideal: 480,
            },
            facingMode: 'environment',
          },
          audio: false,
        });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        await videoRef.current.play();
      }
    } catch (err) {
      console.error(
        'Failed to access webcam',
        err
      );
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) =>
      t.stop()
    );

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (isRunning) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isRunning, startCamera, stopCamera]);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    if (
      !video.videoWidth ||
      !video.videoHeight
    ) {
      return;
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    ctx.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const frame = canvas.toDataURL(
      'image/jpeg',
      0.8
    );

    onFrameCapture(frame);
  }, [onFrameCapture]);

  const drawDetections = useCallback(() => {
    const overlay = overlayRef.current;
    const video = videoRef.current;

    if (!overlay || !video) return;

    const ctx = overlay.getContext('2d');

    if (!ctx) return;

    overlay.width = video.videoWidth || 640;
    overlay.height = video.videoHeight || 480;

    ctx.clearRect(
      0,
      0,
      overlay.width,
      overlay.height
    );

    ctx.setLineDash([8, 8]);

    ctx.strokeStyle =
      'rgba(20,184,166,0.35)';

    ctx.lineWidth = 2;

    const third = overlay.width / 3;

    ctx.beginPath();
    ctx.moveTo(third, 0);
    ctx.lineTo(third, overlay.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(third * 2, 0);
    ctx.lineTo(
      third * 2,
      overlay.height
    );
    ctx.stroke();

    ctx.setLineDash([]);

    detections.forEach((obj) => {
      const [x, y, w, h] =
        obj.smoothedBbox;

      const color = getColorForDanger(
        obj.dangerLevel
      );

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;

      ctx.strokeRect(x, y, w, h);

      const title = `${obj.label}`;

      const subtitle = `${obj.distance.toFixed(
        1
      )}m • ${(
        obj.confidence * 100
      ).toFixed(0)}%`;

      ctx.font =
        'bold 14px Arial';

      const titleW =
        ctx.measureText(title).width;

      const subW =
        ctx.measureText(subtitle).width;

      const labelWidth =
        Math.max(titleW, subW) + 18;

      ctx.fillStyle = color;

      ctx.fillRect(
        x,
        Math.max(0, y - 48),
        labelWidth,
        42
      );

      ctx.fillStyle = '#fff';

      ctx.fillText(
        title,
        x + 8,
        Math.max(14, y - 30)
      );

      ctx.fillText(
        subtitle,
        x + 8,
        Math.max(30, y - 12)
      );

      const corner = 14;

      ctx.lineWidth = 4;

      ctx.beginPath();
      ctx.moveTo(x, y + corner);
      ctx.lineTo(x, y);
      ctx.lineTo(x + corner, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x + w - corner, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + corner);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, y + h - corner);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + corner, y + h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x + w - corner, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(
        x + w,
        y + h - corner
      );
      ctx.stroke();
    });
  }, [detections]);

  useEffect(() => {
    const loop = () => {
      drawDetections();

      const now = performance.now();

      if (
        now - lastCaptureRef.current >
        CAPTURE_INTERVAL_MS
      ) {
        lastCaptureRef.current = now;

        if (isRunning) {
          captureFrame();
        }
      }

      animationRef.current =
        requestAnimationFrame(loop);
    };

    if (isRunning) {
      loop();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(
          animationRef.current
        );
      }
    };
  }, [
    isRunning,
    captureFrame,
    drawDetections,
  ]);

  return (
    <div className="relative w-full aspect-video overflow-hidden rounded-2xl bg-[#020617] border border-border">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-contain"
        autoPlay
        muted
        playsInline
      />

      <canvas
        ref={overlayRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      <canvas
        ref={canvasRef}
        className="hidden"
      />

      {!isRunning && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 backdrop-blur-sm">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
            <Eye className="w-10 h-10 text-primary" />
          </div>

          <p className="text-muted-foreground text-base text-center max-w-sm">
            Press Start Detection to begin
            realtime obstacle tracking.
          </p>
        </div>
      )}

      {isRunning && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-around pointer-events-none">
          <span className="text-xs font-semibold text-primary/60 uppercase tracking-wider">
            Left
          </span>

          <span className="text-xs font-semibold text-primary/60 uppercase tracking-wider">
            Center
          </span>

          <span className="text-xs font-semibold text-primary/60 uppercase tracking-wider">
            Right
          </span>
        </div>
      )}
    </div>
  );
}