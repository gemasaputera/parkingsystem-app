import { useEffect, useMemo, useState } from 'react';
import { AppState, Text, type StyleProp, type TextStyle } from 'react-native';

/**
 * Live Jakarta (WIB) clock — "Selasa, 08 Desember 2026 17:18:12 WIB".
 *
 * Performance: the ticking state lives here, in a leaf component, so only
 * this element re-renders each second — not the screen that hosts it.
 * The Intl.DateTimeFormat is a module-level singleton (constructing one per
 * tick would dominate the tick cost) and ticks are aligned to the second
 * boundary so the displayed seconds never skip or double.
 */

const partsFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  // hour12: false alone can yield "24" at midnight in some runtimes
  hourCycle: 'h23',
});

function jakartaClockParts(date: Date) {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(date).map((p) => [p.type, p.value]),
  ) as Record<string, string>;
  return {
    weekday: parts.weekday,
    date: `${parts.day} ${parts.month} ${parts.year}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
  };
}

type LiveJakartaClockProps = {
  /** 'inline' — one Text with the full string; 'stacked' — weekday line above, date+time below. */
  layout?: 'inline' | 'stacked';
  style?: StyleProp<TextStyle>;
  /** 'stacked' only: styles for the two lines. */
  weekdayStyle?: StyleProp<TextStyle>;
  timeStyle?: StyleProp<TextStyle>;
};

export function LiveJakartaClock({
  layout = 'inline',
  style,
  weekdayStyle,
  timeStyle,
}: LiveJakartaClockProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    // Align the first tick to the next second boundary (idempotent display,
    // no skipped/doubled seconds), then keep a steady 1s cadence.
    const timeout = setTimeout(() => {
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, []);

  // JS timers pause while backgrounded; resync immediately on foreground
  // so the clock doesn't resume from a stale time.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription.remove();
  }, []);

  const { weekday, date, time } = useMemo(() => jakartaClockParts(now), [now]);

  if (layout === 'stacked') {
    return (
      <>
        <Text style={weekdayStyle}>{weekday},</Text>
        <Text style={timeStyle}>{`${date} ${time} WIB`}</Text>
      </>
    );
  }
  return <Text style={style}>{`${weekday}, ${date} ${time} WIB`}</Text>;
}
