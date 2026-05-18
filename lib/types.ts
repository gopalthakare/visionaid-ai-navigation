// Detection types for VisionAid
export interface Detection {
  id: string;
  label: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x, y, width, height]
  distance: number; // in meters
  direction: 'left' | 'center' | 'right';
  dangerLevel: 'low' | 'medium' | 'high';
  priorityScore: number;
}

export interface TrackedObject extends Detection {
  framesSeen: number;
  lastSeen: number;
  smoothedBbox: [number, number, number, number];

  distanceHistory: number[];
  confidenceHistory: number[];

  stableDistance: number;
  stableConfidence: number;
}

export interface BackendResponse {
  success: boolean;
  detections: Detection[];
  processingTime: number;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: Date;
  type: 'detection' | 'warning' | 'system' | 'clear';
  message: string;
}

export interface SystemStatus {
  isRunning: boolean;
  backendConnected: boolean;
  backendUrl: string;
  fps: number;
}

// Obstacle labels to detect
export const OBSTACLE_LABELS = [
  'person',

  'chair',
  'couch',
  'bed',
  'bench',
  'dining table',

  'door',

  'backpack',
  'handbag',
  'suitcase',

  'dog',
  'cat',

  'potted plant',

  'refrigerator',
  'microwave',
  'oven',

  'tv',

  'bottle',
] as const;

// Priority scores for different obstacle types
export const PRIORITY_SCORES: Record<string, number> = {
  person: 100,

  door: 80,

  dog: 80,
  cat: 50,

  chair: 65,
  couch: 60,
  bench: 60,
  bed: 55,
  'dining table': 55,

  backpack: 40,
  handbag: 35,
  suitcase: 40,

  refrigerator: 40,
  oven: 35,
  microwave: 25,

  tv: 20,

  bottle: 15,

  'potted plant': 20,
};

// Reference heights for distance estimation (in cm)
export const REFERENCE_HEIGHTS: Record<string, number> = {
  person: 170,

  dog: 50,
  cat: 25,

  chair: 90,
  couch: 80,
  bench: 85,
  bed: 60,
  'dining table': 75,

  backpack: 50,
  handbag: 35,
  suitcase: 65,

  refrigerator: 180,
  microwave: 35,
  oven: 90,

  door: 200,

  tv: 60,

  bottle: 25,

  'potted plant': 50,
};