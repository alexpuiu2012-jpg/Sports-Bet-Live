import type { Sport } from "@shared/schema";

interface SportIconProps {
  sport: Sport;
  className?: string;
}

export function SportIcon({ sport, className = "h-5 w-5" }: SportIconProps) {
  switch (sport) {
    case "nfl":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.89 4.47c-.89-1.35-2.24-2.06-3.67-2.35-2.14-.43-4.53.02-6.6.99-2.22 1.04-4.07 2.72-5.34 4.64C4 9.4 3.21 11.34 3.12 13.22c-.09 2.02.48 4.01 1.99 5.36 1.35.89 2.24 2.06 3.67 2.35 2.14.43 4.53-.02 6.6-.99 2.22-1.04 4.07-2.72 5.34-4.64 1.28-1.65 2.07-3.59 2.16-5.47.09-2.02-.48-4.01-1.99-5.36zm-8.82 11.49l-1.3-1.3 1.3-1.3 1.3 1.3-1.3 1.3zm-.65-4.89l-2.6-2.6 1.3-1.3 2.6 2.6-1.3 1.3zm2.6 7.48l-2.6-2.6 1.3-1.3 2.6 2.6-1.3 1.3zm1.94-3.89l-1.3-1.3 1.3-1.3 1.3 1.3-1.3 1.3zm.65-4.89l-2.6-2.6 1.3-1.3 2.6 2.6-1.3 1.3z"/>
        </svg>
      );
    case "nba":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13v2h2V7h-2zm0 4v6h2v-6h-2z"/>
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M12 4v4M12 16v4M4 12h4M16 12h4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
        </svg>
      );
    case "mlb":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2"/>
          <path d="M6 12c0-3.31 2.69-6 6-6M18 12c0 3.31-2.69 6-6 6" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <path d="M8 8l1 1M15 15l1 1M8 16l1-1M15 8l1-1" stroke="currentColor" strokeWidth="1"/>
        </svg>
      );
    case "soccer":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2"/>
          <polygon points="12,7 15,10 14,14 10,14 9,10" fill="currentColor"/>
          <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.64 5.64l2.83 2.83M15.54 15.54l2.83 2.83M5.64 18.36l2.83-2.83M15.54 8.46l2.83-2.83" stroke="currentColor" strokeWidth="1" fill="none"/>
        </svg>
      );
    default:
      return null;
  }
}
