'use client';

import { Eye, Circle, Terminal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  isRunning: boolean;
  backendConnected: boolean;
}

export function Header({ isRunning, backendConnected }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-border/50">
      {/* Logo and title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center glow-primary">
          <Eye className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-foreground">VisionAid</h1>
          <p className="text-xs text-muted-foreground">AI Assistive Navigation</p>
        </div>
      </div>

      {/* Status indicators */}
      <div className="flex items-center gap-3">
        <Badge
          variant="outline"
          className={`gap-2 ${isRunning ? 'border-success text-success' : 'border-muted-foreground text-muted-foreground'}`}
        >
          <Circle className={`w-2 h-2 ${isRunning ? 'fill-success' : 'fill-muted-foreground'}`} />
          {isRunning ? 'Active' : 'Idle'}
        </Badge>
        <Badge
          variant="outline"
          className={`gap-2 ${backendConnected ? 'border-primary text-primary' : 'border-muted-foreground text-muted-foreground'}`}
        >
          <Terminal className="w-3 h-3" />
          YOLOv8 backend
        </Badge>
      </div>
    </header>
  );
}
