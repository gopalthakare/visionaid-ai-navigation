'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';

import { ScrollArea } from '@/components/ui/scroll-area';

import type { TrackedObject } from '@/lib/types';

interface TrackedObjectsPanelProps {
  trackedObjects: TrackedObject[];
}

export function TrackedObjectsPanel({
  trackedObjects,
}: TrackedObjectsPanelProps) {
  const getDangerStyles = (
    danger: string
  ) => {
    switch (danger) {
      case 'high':
        return 'border-red-500/30 bg-red-500/10 text-red-300';

      case 'medium':
        return 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300';

      default:
        return 'border-primary/20 bg-primary/5 text-primary';
    }
  };

  return (
    <Card className="border-border/50 bg-card/40 backdrop-blur-xl overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
            Tracked Objects
          </CardTitle>

          <Badge
            variant="secondary"
            className="rounded-full"
          >
            {trackedObjects.length} Active
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {trackedObjects.length === 0 ? (
          <div className="rounded-2xl border border-border/40 bg-secondary/20 p-5 text-center text-sm text-muted-foreground">
            Environment clear.
          </div>
        ) : (
          <ScrollArea className="h-[180px] pr-2">
            <div className="space-y-3">
              {trackedObjects
                .slice(0, 6)
                .map((obj) => (
                  <div
                    key={obj.id}
                    className={`rounded-2xl border p-4 transition-all ${getDangerStyles(
                      obj.dangerLevel
                    )}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold capitalize text-base">
                          {obj.label}
                        </h3>

                        <p className="text-xs opacity-70 mt-1">
                          {(obj.confidence * 100).toFixed(0)}%
                          confidence
                        </p>
                      </div>

                      <Badge className="rounded-full bg-black/20 text-white border border-white/10">
                        {obj.direction}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-sm opacity-90">
                      <span>
                        Distance
                      </span>

                      <span className="font-semibold">
                        {obj.distance.toFixed(1)}m
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}