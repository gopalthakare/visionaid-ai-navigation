"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { CameraFeed } from "./camera-feed";
import { ControlPanel } from "./control-panel";
import { StatusPanel } from "./status-panel";
import { ActivityLog } from "./activity-log";
import { TrackedObjectsPanel } from "./tracked-objects-panel";
import type {
  Detection,
  TrackedObject,
  ActivityLogEntry,
  BackendResponse,
} from "@/lib/types";
import {
  OBSTACLE_LABELS,
  PRIORITY_SCORES,
  REFERENCE_HEIGHTS,
} from "@/lib/types";

const CONFIDENCE_THRESHOLD = 0.55;
const SPEECH_COOLDOWN_MS = 2200;
const DANGER_COOLDOWN_MS = 1800;
const CLEAR_PATH_COOLDOWN_MS = 8000;
const SMOOTHING_WINDOW = 5;
const TRACK_PERSIST_MS = 1200;
const TRACK_MATCH_IOU = 0.25;
const MIN_STABLE_FRAMES = 2;
const SIGNIFICANT_DIST_DELTA = 0.6;
const FRAME_INTERVAL_MS = 120;
const BACKEND_JPEG_QUALITY = 0.8;
const BACKEND_MAX_WIDTH = 480;

function estimateDistance(
  label: string,
  bboxHeight: number,
  frameH: number,
): number {
  const real = (REFERENCE_HEIGHTS[label] || 50) / 100;

  const focalPx = 700;
  const base = (real * focalPx) / Math.max(bboxHeight, 1);

  const occupancy = bboxHeight / frameH;
  const occFactor = 1 - Math.min(0.35, occupancy * 0.4);

  return Math.max(0.2, base * occFactor);
}

function getDirection(cx: number, w: number): "left" | "center" | "right" {
  const r = cx / w;

  if (r < 0.38) return "left";
  if (r > 0.62) return "right";

  return "center";
}

function getDangerLevel(d: number): "low" | "medium" | "high" {
  if (d < 1.5) return "high";
  if (d < 3.0) return "medium";
  return "low";
}

function iou(
  a: [number, number, number, number],
  b: [number, number, number, number],
) {
  const [ax, ay, aw, ah] = a;
  const [bx, by, bw, bh] = b;

  const x1 = Math.max(ax, bx);
  const y1 = Math.max(ay, by);
  const x2 = Math.min(ax + aw, bx + bw);
  const y2 = Math.min(ay + ah, by + bh);

  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);

  const uni = aw * ah + bw * bh - inter;

  return uni > 0 ? inter / uni : 0;
}

function smoothedDistance(d: number[]) {
  if (d.length === 0) return 0;

  let total = 0;
  let weight = 0;

  d.forEach((v, i) => {
    const w = i + 1;
    total += v * w;
    weight += w;
  });

  return total / weight;
}

type InternalTrack = {
  id: number;
  label: string;
  bbox: [number, number, number, number];
  distances: number[];
  dir: "left" | "center" | "right";
  score: number;
  level: "low" | "medium" | "high";
  framesSeen: number;
  lastSeen: number;
  priority: number;
};

export function VisionAidDashboard() {
  const tracksRef = useRef<InternalTrack[]>([]);
  const nextIdRef = useRef(1);
  const lastInferRef = useRef(0);
  const processingRef = useRef(false);

  const lastSpokeRef = useRef<{
    key: string;
    t: number;
    dist: number;
  }>({
    key: "",
    t: 0,
    dist: 0,
  });

  const [isRunning, setIsRunning] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
 const [backendUrl, setBackendUrl] = useState(
  "https://visionaid-ai-navigation.onrender.com"
);
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendTesting, setBackendTesting] = useState(false);

  const [minConfidence, setMinConfidence] = useState(CONFIDENCE_THRESHOLD);

  const [trackedObjects, setTrackedObjects] = useState<TrackedObject[]>([]);

  const [primaryObstacle, setPrimaryObstacle] = useState<TrackedObject | null>(
    null,
  );

  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);

  const [latestFrame, setLatestFrame] = useState<string>("");

  const addLog = useCallback(
    (type: ActivityLogEntry["type"], message: string) => {
      setActivityLogs((prev) =>
        [
          {
            id: crypto.randomUUID(),
            timestamp: new Date(),
            type,
            message,
          },
          ...prev,
        ].slice(0, 30),
      );
    },
    [],
  );

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled) return;

      if (!("speechSynthesis" in window)) return;

      window.speechSynthesis.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1;
      utter.pitch = 1;
      utter.volume = 1;

      window.speechSynthesis.speak(utter);
    },
    [voiceEnabled],
  );

  const testBackend = useCallback(async () => {
    setBackendTesting(true);

    try {
      const r = await fetch(`${backendUrl}/status`);

      setBackendConnected(r.ok);

      addLog(
        r.ok ? "system" : "warning",
        r.ok ? "Backend connected" : "Backend unavailable",
      );
    } catch {
      setBackendConnected(false);

      addLog("warning", "Backend unavailable");
    }

    setBackendTesting(false);
  }, [backendUrl, addLog]);

  useEffect(() => {
    testBackend();
  }, [testBackend]);

  const captureCompressedFrame = useCallback(
    async (frame: string): Promise<Blob | null> => {
      return await new Promise((resolve) => {
        const img = new Image();

        img.onload = () => {
          const scale = Math.min(1, BACKEND_MAX_WIDTH / img.width);

          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;

          const ctx = canvas.getContext("2d");

          if (!ctx) {
            resolve(null);
            return;
          }

          ctx.drawImage(img, 0, 0, w, h);

          canvas.toBlob(
            (blob) => resolve(blob),
            "image/jpeg",
            BACKEND_JPEG_QUALITY,
          );
        };

        img.src = frame;
      });
    },
    [],
  );

  const processDetections = useCallback(
    async (frame: string) => {
      if (!backendConnected) return;

      const now = performance.now();

      if (now - lastInferRef.current < FRAME_INTERVAL_MS) {
        return;
      }

      lastInferRef.current = now;

      try {
        const blob = await captureCompressedFrame(frame);

        if (!blob) return;

        const formData = new FormData();
        formData.append("file", blob, "frame.jpg");

        const response = await fetch(`${backendUrl}/detect`, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) return;

        const data: BackendResponse = await response.json();

        const filtered = data.detections.filter(
          (d) =>
            d.confidence >= minConfidence &&
            OBSTACLE_LABELS.includes(d.label as never),
        );

        const tNow = performance.now();

        for (const p of filtered) {
          const bbox = p.bbox;

          const dist = estimateDistance(p.label, bbox[3], 480);

          const cx = bbox[0] + bbox[2] / 2;

          const dir = getDirection(cx, 640);

          let bestIdx = -1;
          let bestScore = TRACK_MATCH_IOU;

          tracksRef.current.forEach((tr, i) => {
            if (tr.label !== p.label) return;

            const score = iou(tr.bbox, bbox);

            if (score > bestScore) {
              bestScore = score;
              bestIdx = i;
            }
          });

          if (bestIdx >= 0) {
            const tr = tracksRef.current[bestIdx];

            tr.bbox = bbox;
            tr.distances = [...tr.distances, dist].slice(-SMOOTHING_WINDOW);

            tr.dir = dir;
            tr.score = p.confidence;
            tr.framesSeen += 1;
            tr.lastSeen = tNow;

            const sm = smoothedDistance(tr.distances);

            tr.level = getDangerLevel(sm);
          } else {
            tracksRef.current.push({
              id: nextIdRef.current++,
              label: p.label,
              bbox,
              distances: [dist],
              dir,
              score: p.confidence,
              level: getDangerLevel(dist),
              framesSeen: 1,
              lastSeen: tNow,
              priority: PRIORITY_SCORES[p.label] || 1,
            });
          }
        }

        tracksRef.current = tracksRef.current.filter(
          (t) => tNow - t.lastSeen < TRACK_PERSIST_MS,
        );

        const stable = tracksRef.current.filter(
          (t) => t.framesSeen >= MIN_STABLE_FRAMES,
        );

        const scored = stable.map((tr) => {
          const sm = smoothedDistance(tr.distances);

          const proximity = 1 / Math.max(sm, 0.3);

          const centerBonus = tr.dir === "center" ? 1.8 : 1;

          const levelBonus =
            tr.level === "high" ? 2.5 : tr.level === "medium" ? 1.4 : 1;

          const score =
            proximity * centerBonus * levelBonus * (tr.priority / 5);

          return {
            tr,
            sm,
            score,
          };
        });

        scored.sort((a, b) => b.score - a.score);

        const top = scored[0];

        const converted: TrackedObject[] = stable.map((t) => ({
          id: String(t.id),
          label: t.label,
          confidence: t.score,
          bbox: t.bbox,
          smoothedBbox: t.bbox,
          distance: smoothedDistance(t.distances),
          stableDistance: smoothedDistance(t.distances),
          stableConfidence: t.score,
          confidenceHistory: [t.score],
          distanceHistory: t.distances,
          direction: t.dir,
          dangerLevel: t.level,
          priorityScore: t.priority,
          framesSeen: t.framesSeen,
          lastSeen: t.lastSeen,
        }));

        setTrackedObjects(converted);

        if (top) {
          const obstacle: TrackedObject = {
            id: String(top.tr.id),
            label: top.tr.label,
            confidence: top.tr.score,
            bbox: top.tr.bbox,
            smoothedBbox: top.tr.bbox,
            distance: top.sm,
            stableDistance: top.sm,
            stableConfidence: top.tr.score,
            confidenceHistory: [top.tr.score],
            distanceHistory: top.tr.distances,
            direction: top.tr.dir,
            dangerLevel: top.tr.level,
            priorityScore: top.score,
            framesSeen: top.tr.framesSeen,
            lastSeen: top.tr.lastSeen,
          };

          setPrimaryObstacle(obstacle);

          const tSpoke = performance.now();

          const last = lastSpokeRef.current;

          const key = `${top.tr.label}|${top.tr.dir}|${top.tr.level}`;

          const cooldown =
            top.tr.level === "high" ? DANGER_COOLDOWN_MS : SPEECH_COOLDOWN_MS;

          const distChanged =
            Math.abs(top.sm - last.dist) >= SIGNIFICANT_DIST_DELTA;

          const keyChanged = key !== last.key;

          const cooledDown = tSpoke - last.t > cooldown;

          if ((keyChanged || distChanged) && cooledDown) {
            const phrase =
              top.tr.level === "high"
                ? `Warning. ${top.tr.label} ahead at ${top.sm.toFixed(1)} meters on your ${top.tr.dir}.`
                : `${top.tr.label} ${top.sm.toFixed(1)} meters on your ${top.tr.dir}.`;

            speak(phrase);

            addLog("detection", phrase);

            lastSpokeRef.current = {
              key,
              t: tSpoke,
              dist: top.sm,
            };
          }
        } else {
          setPrimaryObstacle(null);

          const tSpoke = performance.now();

          if (tSpoke - lastSpokeRef.current.t > CLEAR_PATH_COOLDOWN_MS) {
            speak("Path ahead is clear");

            addLog("clear", "Path ahead is clear");

            lastSpokeRef.current = {
              key: "clear",
              t: tSpoke,
              dist: 0,
            };
          }
        }
      } catch (e) {
        console.error(e);
      }
    },
    [
      backendConnected,
      backendUrl,
      minConfidence,
      captureCompressedFrame,
      speak,
      addLog,
    ],
  );

  useEffect(() => {
    if (!isRunning || !latestFrame) return;

    if (processingRef.current) return;

    processingRef.current = true;

    processDetections(latestFrame).finally(() => {
      processingRef.current = false;
    });
  }, [latestFrame, isRunning, processDetections]);

  const stableObjectCount = useMemo(
    () => trackedObjects.length,
    [trackedObjects],
  );

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-[1800px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-[0_0_30px_rgba(20,184,166,0.25)] overflow-hidden">
              {/* Glow Background */}
              <div className="absolute inset-0 bg-primary/5 animate-pulse" />

              {/* Logo Letter */}
              <span className="relative text-primary text-xl font-black tracking-tight">
                V
              </span>
            </div>

            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                VisionAid
              </h1>

              <p className="text-xs text-muted-foreground">
                AI Assistive Navigation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-full border border-border bg-secondary/40 text-xs text-muted-foreground">
              YOLOv8 Backend
            </div>

            <div className="px-3 py-1.5 rounded-full border border-border bg-secondary/40 flex items-center gap-2 text-xs">
              <div
                className={`w-2 h-2 rounded-full ${
                  backendConnected
                    ? "bg-emerald-400 animate-pulse"
                    : "bg-red-400"
                }`}
              />

              {backendConnected ? "LIVE" : "OFFLINE"}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1800px] mx-auto p-6">
        <div className="grid grid-cols-1 xl:xl: grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* LEFT SIDE */}
          <div className="space-y-5">
            {/* Camera Feed */}
            <div className="relative rounded-3xl overflow-hidden border border-border/60 bg-black shadow-2xl shadow-primary/5">
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-primary/5 via-transparent to-transparent z-10" />

              <div className="relative w-full h-[70vh]">
                <CameraFeed
                  isRunning={isRunning}
                  detections={trackedObjects}
                  onFrameCapture={setLatestFrame}
                />
              </div>
            </div>

            {/* Bottom Toolbar */}
            <div className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-xl p-4 shadow-lg">
              <ControlPanel
                isRunning={isRunning}
                voiceEnabled={voiceEnabled}
                backendUrl={backendUrl}
                backendConnected={backendConnected}
                backendTesting={backendTesting}
                minConfidence={minConfidence}
                onToggleDetection={() => setIsRunning((v) => !v)}
                onToggleVoice={() => setVoiceEnabled((v) => !v)}
                onBackendUrlChange={setBackendUrl}
                onTestBackend={testBackend}
                onMinConfidenceChange={setMinConfidence}
              />
            </div>
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="space-y-5 sticky top-24">
            <StatusPanel
              isRunning={isRunning}
              primaryObstacle={primaryObstacle}
              stableObjectCount={stableObjectCount}
            />

            <TrackedObjectsPanel trackedObjects={trackedObjects} />

            <ActivityLog logs={activityLogs} />
          </div>
        </div>
      </main>
    </div>
  );
}
