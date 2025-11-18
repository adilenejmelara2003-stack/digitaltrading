import { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";

interface BonusCountdownProps {
  resetAt: string | null;
  onReset?: () => void;
}

export const BonusCountdown = ({ resetAt, onReset }: BonusCountdownProps) => {
  const [timeRemaining, setTimeRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    if (!resetAt) return;

    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const resetTime = new Date(resetAt).getTime();
      const difference = resetTime - now;

      if (difference <= 0) {
        // Countdown has elapsed, reset it
        if (onReset) {
          onReset();
        }
        return null;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      return { days, hours, minutes, seconds };
    };

    // Calculate immediately
    setTimeRemaining(calculateTimeRemaining());

    // Update every second
    const interval = setInterval(() => {
      const remaining = calculateTimeRemaining();
      if (remaining) {
        setTimeRemaining(remaining);
      } else {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [resetAt, onReset]);

  if (!resetAt || !timeRemaining) {
    return null;
  }

  const TimeUnit = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center justify-center min-w-[60px]">
      <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
        {String(value).padStart(2, "0")}
      </div>
      <div className="text-xs md:text-sm text-muted-foreground uppercase tracking-wider mt-1">
        {label}
      </div>
    </div>
  );

  return (
    <Card className="glass border border-border/50 p-4 md:p-6 bg-gradient-to-br from-card/50 to-card/30">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
          <Clock className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">Bonus Countdown</h3>
          <p className="text-xs text-muted-foreground">Time remaining for bonus availability</p>
        </div>
      </div>
      
      <div className="flex items-center justify-center gap-3 md:gap-6 pt-4 border-t border-border/30">
        <TimeUnit value={timeRemaining.days} label="Days" />
        <div className="text-2xl font-bold text-muted-foreground">:</div>
        <TimeUnit value={timeRemaining.hours} label="Hours" />
        <div className="text-2xl font-bold text-muted-foreground">:</div>
        <TimeUnit value={timeRemaining.minutes} label="Minutes" />
        <div className="text-2xl font-bold text-muted-foreground">:</div>
        <TimeUnit value={timeRemaining.seconds} label="Seconds" />
      </div>

      <div className="mt-4 pt-4 border-t border-border/30">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Expires:</span>
          <span className="font-semibold text-foreground">
            {new Date(resetAt).toLocaleString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </div>
    </Card>
  );
};

