import type { Detection } from './types';
import { PRIORITY_SCORES, REFERENCE_HEIGHTS, OBSTACLE_LABELS } from './types';

// Generate simulated detections for demo/testing
export function generateMockDetections(
  minConfidence: number,
  frameWidth: number = 640,
  frameHeight: number = 480
): Detection[] {
  const detections: Detection[] = [];
  
  // Random chance to generate detections
  if (Math.random() > 0.7) {
    return []; // Sometimes return empty (clear path)
  }

  // Generate 1-3 random detections
  const count = Math.floor(Math.random() * 3) + 1;
  
  for (let i = 0; i < count; i++) {
    const labels = Object.keys(REFERENCE_HEIGHTS);
    const label = labels[Math.floor(Math.random() * labels.length)];
    
    // Generate random bbox
    const width = Math.random() * 150 + 50;
    const height = Math.random() * 200 + 80;
    const x = Math.random() * (frameWidth - width);
    const y = Math.random() * (frameHeight - height - 50) + 50;
    
    // Calculate direction
    const centerX = x + width / 2;
    const relativeX = centerX / frameWidth;
    const direction: 'left' | 'center' | 'right' = 
      relativeX < 0.33 ? 'left' : relativeX > 0.67 ? 'right' : 'center';
    
    // Calculate distance
    const refHeight = REFERENCE_HEIGHTS[label] || 100;
    const focalLength = 615;
    const distanceCm = (refHeight * focalLength) / height;
    const distance = Math.max(0.5, Math.min(distanceCm / 100, 10));
    
    // Generate confidence
    const confidence = Math.random() * 0.4 + 0.55;
    
    if (confidence < minConfidence) continue;
    
    // Determine danger level
    const directionFactor = direction === 'center' ? 1.0 : 0.7;
    const labelFactor = ['person', 'car', 'bus', 'truck'].includes(label) ? 1.3 : 1.0;
    const effectiveDistance = distance / (directionFactor * labelFactor);
    const dangerLevel: 'low' | 'medium' | 'high' = 
      effectiveDistance < 1.5 ? 'high' : effectiveDistance < 3.0 ? 'medium' : 'low';
    
    // Calculate priority
    const basePriority = PRIORITY_SCORES[label] || 50;
    const priorityScore = basePriority * (1 / Math.max(distance, 0.5)) * directionFactor * confidence;
    
    detections.push({
      id: `mock_${Date.now()}_${i}`,
      label,
      confidence: Math.round(confidence * 100) / 100,
      bbox: [Math.round(x), Math.round(y), Math.round(width), Math.round(height)],
      distance: Math.round(distance * 10) / 10,
      direction,
      dangerLevel,
      priorityScore: Math.round(priorityScore * 100) / 100,
    });
  }
  
  return detections.sort((a, b) => b.priorityScore - a.priorityScore);
}

// Test the backend connection
export async function testBackendConnection(url: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Send detection request to backend
export async function detectObjects(
  url: string,
  imageData: string,
  minConfidence: number
): Promise<Detection[]> {
  const response = await fetch(`${url}/detect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: imageData, min_confidence: minConfidence }),
  });

  if (!response.ok) {
    throw new Error(`Backend error: ${response.status}`);
  }

  const data = await response.json();
  
  if (data.detections && Array.isArray(data.detections)) {
    return data.detections.map((d: Detection, i: number) => ({
      ...d,
      id: `det_${Date.now()}_${i}`,
      priorityScore: (PRIORITY_SCORES[d.label] || 50) * (1 / Math.max(d.distance, 0.5)),
    }));
  }
  
  return [];
}
