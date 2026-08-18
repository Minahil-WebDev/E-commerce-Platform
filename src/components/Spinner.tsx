import { cn } from '@/lib/utils';

interface SpinnerProps {
  className?: string;
  size?: number;
}

export function Spinner({ className, size = 20 }: SpinnerProps) {
  return (
    <div
      className={cn('animate-spin rounded-full border-2 border-ink-200 border-t-primary-600', className)}
      style={{ width: size, height: size }}
    />
  );
}
