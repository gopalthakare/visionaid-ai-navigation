'use client';

import {
  useEffect,
  useRef,
} from 'react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';

import { ScrollArea } from '@/components/ui/scroll-area';

import type { ActivityLogEntry } from '@/lib/types';

interface ActivityLogProps {
  logs: ActivityLogEntry[];
}

export function ActivityLog({
  logs,
}: ActivityLogProps) {
  const scrollRef =
    useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrollRef.current) return;

    scrollRef.current.scrollTop =
      scrollRef.current.scrollHeight;
  }, [logs]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString(
      'en-US',
      {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }
    );
  };

  const getTypeStyles = (
    type: string
  ) => {
    switch (type) {
      case 'warning':
        return 'border-red-500/20 bg-red-500/5 text-red-300';

      case 'clear':
        return 'border-emerald-500/20 bg-emerald-500/5 text-emerald-300';

      case 'system':
        return 'border-yellow-500/20 bg-yellow-500/5 text-yellow-300';

      default:
        return 'border-primary/20 bg-primary/5 text-primary';
    }
  };

  return (
    <Card className="border-border/50 bg-card/40 backdrop-blur-xl overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
            Activity Feed
          </CardTitle>

          <Badge
            variant="secondary"
            className="rounded-full"
          >
            Live
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <ScrollArea
          className="h-[170px] pr-2"
          ref={scrollRef}
        >
          <div className="space-y-2">
            {logs.length === 0 ? (
              <div className="rounded-2xl border border-border/40 bg-secondary/20 p-5 text-center text-sm text-muted-foreground">
                Monitoring surroundings...
              </div>
            ) : (
              logs
                .slice(0, 40)
                .map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-xl border px-3 py-2 text-xs font-mono ${getTypeStyles(
                      entry.type
                    )}`}
                  >
                    <span className="opacity-60 mr-2">
                      {formatTime(
                        entry.timestamp
                      )}
                    </span>

                    {entry.message}
                  </div>
                ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}