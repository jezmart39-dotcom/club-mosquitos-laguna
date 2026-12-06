import { cn } from "@/lib/utils";

interface ClubCrestProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<ClubCrestProps["size"]>, string> = {
  sm: "h-9 w-9",
  md: "h-12 w-12",
  lg: "h-20 w-20",
};

export function ClubCrest({ className, size = "md" }: ClubCrestProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#07130C] shadow-[0_0_24px_rgba(0,168,79,0.22)]",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="h-[78%] w-[78%]"
        fill="none"
      >
        <ellipse
          cx="32"
          cy="11"
          rx="14"
          ry="4.2"
          stroke="#4ADE80"
          strokeWidth="2.4"
        />
        <path
          d="M18 20.5C18 18.5 19.6 17 21.6 17H42.4C44.4 17 46 18.5 46 20.5V34.5C46 44.8 39.2 51.8 32 55C24.8 51.8 18 44.8 18 34.5V20.5Z"
          fill="#0C1D14"
          stroke="#00A84F"
          strokeWidth="2.4"
        />
        <path
          d="M24 25.5C24 23 26.2 21.5 32 21.5C37.2 21.5 39.8 23.1 40 26.2H35C34.8 25 33.7 24.4 31.9 24.4C29.7 24.4 28.6 25.1 28.6 26.2C28.6 27.6 30.3 28.1 33.6 28.8C38.1 29.7 40.6 31.2 40.6 35.1C40.6 39 37.6 41.3 32.1 41.3C26.4 41.3 23.4 39 23.3 35.4H28.4C28.6 37 29.9 37.9 32.2 37.9C34.6 37.9 35.8 37 35.8 35.6C35.8 34.1 34.4 33.4 30.8 32.6C26.4 31.7 24 30.2 24 25.5Z"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}
