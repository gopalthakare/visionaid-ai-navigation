"use client";

import { useState, useCallback, useRef } from "react";
import type { Detection, TrackedObject } from "@/lib/types";

const TRACKING_THRESHOLD = 50; // pixels
const SMOOTHING_FACTOR = 0.3;
const MAX_FRAMES_MISSING = 18;

export function useObjectTracking() {
  const [trackedObjects, setTrackedObjects] = useState<
    Map<string, TrackedObject>
  >(new Map());
  const frameCountRef = useRef(0);

  const calculateIoU = (
    bbox1: [number, number, number, number],
    bbox2: [number, number, number, number],
  ): number => {
    const [x1, y1, w1, h1] = bbox1;
    const [x2, y2, w2, h2] = bbox2;

    const xA = Math.max(x1, x2);
    const yA = Math.max(y1, y2);
    const xB = Math.min(x1 + w1, x2 + w2);
    const yB = Math.min(y1 + h1, y2 + h2);

    const interArea = Math.max(0, xB - xA) * Math.max(0, yB - yA);
    const boxAArea = w1 * h1;
    const boxBArea = w2 * h2;

    return interArea / (boxAArea + boxBArea - interArea);
  };

  const smoothBbox = (
    current: [number, number, number, number],
    previous: [number, number, number, number],
  ): [number, number, number, number] => {
    return current.map(
      (val, i) => val * SMOOTHING_FACTOR + previous[i] * (1 - SMOOTHING_FACTOR),
    ) as [number, number, number, number];
  };

  const updateTracking = useCallback((detections: Detection[]) => {
    frameCountRef.current += 1;
    const currentFrame = frameCountRef.current;

    setTrackedObjects((prev) => {
      const newTracked = new Map<string, TrackedObject>();
      const usedDetections = new Set<string>();

      // Match existing tracked objects with new detections
      prev.forEach((tracked, id) => {
        let bestMatch: Detection | null = null;
        let bestIoU = 0;

        detections.forEach((detection) => {
          if (usedDetections.has(detection.id)) return;
          if (detection.label !== tracked.label) return;

          const iou = calculateIoU(detection.bbox, tracked.smoothedBbox);
          if (iou > bestIoU && iou > 0.3) {
            bestIoU = iou;
            bestMatch = detection;
          }
        });

        if (bestMatch) {
          const matchedDetection = bestMatch as Detection;

          usedDetections.add(matchedDetection.id);

          const distanceHistory = [
            ...tracked.distanceHistory,
            matchedDetection.distance,
          ].slice(-5);

          const confidenceHistory = [
            ...tracked.confidenceHistory,
            matchedDetection.confidence,
          ].slice(-5);

          const stableDistance =
            distanceHistory.reduce((a, b) => a + b, 0) / distanceHistory.length;

          const stableConfidence =
            confidenceHistory.reduce((a, b) => a + b, 0) /
            confidenceHistory.length;

          newTracked.set(id, {
            ...matchedDetection,
            id,
            framesSeen: tracked.framesSeen + 1,
            lastSeen: currentFrame,

            smoothedBbox: smoothBbox(
              matchedDetection.bbox,
              tracked.smoothedBbox,
            ),

            distanceHistory,
            confidenceHistory,

            stableDistance,
            stableConfidence,
          });
        } else if (currentFrame - tracked.lastSeen < MAX_FRAMES_MISSING) {
          // Keep object even if not detected this frame
          newTracked.set(id, {
            ...tracked,
            lastSeen: tracked.lastSeen,
          });
        }
      });

      // Add new detections
      detections.forEach((detection) => {
        if (usedDetections.has(detection.id)) return;

        const newId = `obj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        newTracked.set(newId, {
          ...detection,
          id: newId,
          framesSeen: 1,
          lastSeen: currentFrame,
          smoothedBbox: detection.bbox,

          distanceHistory: [detection.distance],
          confidenceHistory: [detection.confidence],

          stableDistance: detection.distance,
          stableConfidence: detection.confidence,
        });
      });

      return newTracked;
    });
  }, []);

  const getStableObjects = useCallback((): TrackedObject[] => {
    const stable: TrackedObject[] = [];
    const currentFrame = frameCountRef.current;

    trackedObjects.forEach((obj) => {
      // Only return objects seen recently and stable
      if (currentFrame - obj.lastSeen < 5 && obj.framesSeen >= 2) {
        stable.push(obj);
      }
    });

    return stable.sort((a, b) => b.priorityScore - a.priorityScore);
  }, [trackedObjects]);

  const clearTracking = useCallback(() => {
    setTrackedObjects(new Map());
    frameCountRef.current = 0;
  }, []);

  return {
    trackedObjects,
    updateTracking,
    getStableObjects,
    clearTracking,
    objectCount: trackedObjects.size,
  };
}
