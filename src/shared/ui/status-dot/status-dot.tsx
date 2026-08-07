export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface StatusDotProps {
  tone: StatusTone;
  label: string;
  /** Adds a pulsing ring, for states that are actively changing (e.g. "connecting"). */
  pulse?: boolean;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-zinc-400 dark:bg-zinc-500",
  info: "bg-blue-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

/** A small colored dot + accessible label, used for meeting and connection status. */
export function StatusDot({ tone, label, pulse = false }: StatusDotProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="relative flex size-2">
        {pulse ? (
          <span
            aria-hidden="true"
            className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 ${TONE_CLASSES[tone]}`}
          />
        ) : null}
        <span
          aria-hidden="true"
          className={`relative inline-flex size-2 rounded-full ${TONE_CLASSES[tone]}`}
        />
      </span>
      <span className="text-xs text-zinc-600 dark:text-zinc-400">{label}</span>
    </span>
  );
}
