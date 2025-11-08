interface OnlineIndicatorProps {
  lastSeen: string | null;
  size?: "sm" | "md";
}

export const OnlineIndicator = ({ lastSeen, size = "sm" }: OnlineIndicatorProps) => {
  if (!lastSeen) return null;

  const lastSeenDate = new Date(lastSeen);
  const now = new Date();
  const diffMinutes = (now.getTime() - lastSeenDate.getTime()) / (1000 * 60);

  const isOnline = diffMinutes < 5;
  const sizeClasses = size === "sm" ? "w-2 h-2" : "w-3 h-3";

  if (!isOnline) return null;

  return (
    <div
      className={`${sizeClasses} rounded-full bg-green-500 border-2 border-background absolute -bottom-0.5 -right-0.5`}
      title="Online"
    />
  );
};
