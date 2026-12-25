import { cn } from "@/lib/utils";

export function BrandMark({
  inverted = false,
  compact = false,
  className,
}: {
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border",
          inverted
            ? "bg-[#2563EB] border-[#3b82f6] text-white"
            : "bg-[#0B1220] border-[#162235] text-white dark:bg-[#2563EB] dark:border-[#3b82f6]"
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17V7l4.5 5L13 7v10"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="16.2"
            y="7"
            width="3.8"
            height="10"
            rx="1"
            fill="currentColor"
            fillOpacity="0.92"
          />
          <circle cx="18.1" cy="4.2" r="1.3" fill="#60A5FA" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-bold tracking-[0.06em] text-[15px]",
              inverted ? "text-white" : "text-[#0B1220] dark:text-white"
            )}
          >
            MACHINE<span className="text-[#2563EB]">IQ</span>
          </span>
          <span
            className={cn(
              "text-[9.5px] tracking-[0.04em] uppercase mt-0.5 font-medium",
              inverted ? "text-slate-400" : "text-slate-500 dark:text-slate-400"
            )}
          >
            Industrial Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
