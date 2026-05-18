'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';

import {
  Play,
  Square,
  RefreshCw,
  Server,
  SlidersHorizontal,
  Mic,
  MicOff,
} from 'lucide-react';

interface ControlPanelProps {
  isRunning: boolean;
  voiceEnabled: boolean;
  backendUrl: string;
  backendConnected: boolean;
  backendTesting: boolean;
  minConfidence: number;
  onToggleDetection: () => void;
  onToggleVoice: () => void;
  onBackendUrlChange: (url: string) => void;
  onTestBackend: () => void;
  onMinConfidenceChange: (value: number) => void;
}

export function ControlPanel({
  isRunning,
  voiceEnabled,
  backendUrl,
  backendConnected,
  backendTesting,
  minConfidence,
  onToggleDetection,
  onToggleVoice,
  onBackendUrlChange,
  onTestBackend,
  onMinConfidenceChange,
}: ControlPanelProps) {
  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Start / Stop */}
        <Button
          onClick={onToggleDetection}
          className={`h-12 px-6 rounded-xl font-medium transition-all ${
            isRunning
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20'
              : 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20'
          }`}
        >
          {isRunning ? (
            <>
              <Square className="w-4 h-4 mr-2" />
              Stop Detection
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Start Detection
            </>
          )}
        </Button>

        {/* Voice Toggle */}
        <Button
          variant="outline"
          onClick={onToggleVoice}
          className={`h-12 px-5 rounded-xl border-border/50 bg-secondary/30 backdrop-blur-md ${
            voiceEnabled
              ? 'border-primary/40 text-primary shadow-lg shadow-primary/10'
              : ''
          }`}
        >
          {voiceEnabled ? (
            <>
              <Mic className="w-4 h-4 mr-2" />
              Voice On
            </>
          ) : (
            <>
              <MicOff className="w-4 h-4 mr-2" />
              Voice Off
            </>
          )}
        </Button>

        {/* Backend URL */}
        <div className="flex items-center gap-2 px-4 h-12 rounded-xl border border-border/50 bg-secondary/30 backdrop-blur-md min-w-[260px]">
          <Server className="w-4 h-4 text-muted-foreground" />

          <Input
            type="url"
            value={backendUrl}
            onChange={(e) =>
              onBackendUrlChange(e.target.value)
            }
            placeholder="http://localhost:8000"
            className="border-0 bg-transparent h-auto px-0 focus-visible:ring-0"
          />
        </div>

        {/* Backend Test */}
        <Button
          variant="outline"
          onClick={onTestBackend}
          disabled={backendTesting}
          className="h-12 px-5 rounded-xl border-border/50 bg-secondary/30 backdrop-blur-md"
        >
          {backendTesting ? (
            <RefreshCw className="w-4 h-4 animate-spin mr-2" />
          ) : null}

          Test

          <div
            className={`ml-3 w-2.5 h-2.5 rounded-full ${
              backendConnected
                ? 'bg-emerald-400 animate-pulse'
                : 'bg-red-400'
            }`}
          />
        </Button>
      </div>

      {/* Confidence Slider */}
      <div className="rounded-2xl border border-border/40 bg-secondary/20 p-3">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wider">
            <SlidersHorizontal className="w-4 h-4" />
            Detection Sensitivity
          </div>

          <span className="text-lg font-semibold text-primary">
            {Math.round(minConfidence * 100)}%
          </span>
        </div>

        <Slider
          value={[minConfidence * 100]}
          onValueChange={([value]) =>
            onMinConfidenceChange(value / 100)
          }
          min={25}
          max={90}
          step={5}
        />
      </div>
    </div>
  );
}