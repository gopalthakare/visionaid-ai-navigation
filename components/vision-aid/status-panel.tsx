'use client';

import {
  Card,
  CardContent,
} from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';

import {
  AlertTriangle,
  CheckCircle2,
  Navigation,
} from 'lucide-react';

import type { TrackedObject } from '@/lib/types';

interface StatusPanelProps {
  isRunning: boolean;
  primaryObstacle: TrackedObject | null;
  stableObjectCount: number;
}

export function StatusPanel({
  isRunning,
  primaryObstacle,
  stableObjectCount,
}: StatusPanelProps) {
  const getGuidance = () => {
    if (!primaryObstacle)
      return 'Path ahead is clear';

    if (
      primaryObstacle.direction ===
      'left'
    ) {
      return 'Move slightly right';
    }

    if (
      primaryObstacle.direction ===
      'right'
    ) {
      return 'Move slightly left';
    }

    return 'Obstacle directly ahead';
  };

  const isDanger =
    primaryObstacle?.dangerLevel ===
    'high';

  return (
    <Card
      className={`border overflow-hidden transition-all duration-300 ${
        isDanger
          ? 'border-red-500/40 shadow-[0_0_40px_rgba(239,68,68,0.15)]'
          : 'border-border/50 shadow-[0_0_40px_rgba(20,184,166,0.08)]'
      }`}
    >
      <CardContent className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isDanger
                  ? 'bg-red-500/15'
                  : 'bg-primary/10'
              }`}
            >
              {primaryObstacle ? (
                <AlertTriangle
                  className={`w-6 h-6 ${
                    isDanger
                      ? 'text-red-400'
                      : 'text-primary'
                  }`}
                />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Live Navigation
              </p>

              <h2 className="text-xl font-semibold">
                {!isRunning
                  ? 'Idle'
                  : primaryObstacle
                    ? primaryObstacle.label
                    : 'Path Clear'}
              </h2>
            </div>
          </div>

          {primaryObstacle && (
            <Badge
              className={`px-3 py-1 ${
                isDanger
                  ? 'bg-red-500 text-white'
                  : 'bg-primary text-primary-foreground'
              }`}
            >
              {primaryObstacle.dangerLevel.toUpperCase()}
            </Badge>
          )}
        </div>

        {/* Main Guidance */}
        <div className="rounded-2xl border border-border/50 bg-secondary/20 p-5">
          <div className="flex items-center gap-3 mb-3">
            <Navigation className="w-5 h-5 text-primary" />

            <span className="text-sm uppercase tracking-widest text-muted-foreground">
              Guidance
            </span>
          </div>

          <p className="text-2xl font-semibold leading-tight">
            {getGuidance()}
          </p>

          {primaryObstacle && (
            <p className="text-sm text-muted-foreground mt-2">
              {primaryObstacle.distance.toFixed(
                1
              )}
              m •{' '}
              {primaryObstacle.direction}
            </p>
          )}
        </div>

        {/* Bottom Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-border/40 bg-secondary/20 p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Distance
            </p>

            <p className="text-lg font-semibold">
              {primaryObstacle
                ? `${primaryObstacle.distance.toFixed(
                    1
                  )}m`
                : '—'}
            </p>
          </div>

          <div className="rounded-xl border border-border/40 bg-secondary/20 p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Confidence
            </p>

            <p className="text-lg font-semibold">
              {primaryObstacle
                ? `${(
                    primaryObstacle.confidence *
                    100
                  ).toFixed(0)}%`
                : '—'}
            </p>
          </div>

          <div className="rounded-xl border border-border/40 bg-secondary/20 p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Tracking
            </p>

            <p className="text-lg font-semibold">
              {stableObjectCount}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}