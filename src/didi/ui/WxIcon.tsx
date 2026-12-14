import { CloudMoon, Moon } from 'lucide-react';
import { WeatherGlyph } from '@/d3/screens/home/Weather';

/** The weather condition icon, with a moon for clear and partly cloudy nights. */
export function WxIcon({ code, isDay, className }: { code: number; isDay: boolean; className?: string }) {
  if (!isDay && code <= 1) return <Moon className={className} aria-hidden />;
  if (!isDay && code === 2) return <CloudMoon className={className} aria-hidden />;
  return <WeatherGlyph code={code} className={className} />;
}
