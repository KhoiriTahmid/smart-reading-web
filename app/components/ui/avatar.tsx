import { useEffect, useState } from "react";
import { cn } from "~/lib/cn";

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

interface UserAvatarProps {
  name: string;
  picture?: string | null;
  size?: "sm" | "md";
  className?: string;
}

const sizeMap = {
  sm: { px: 32, cls: "size-8 text-xs" },
  md: { px: 36, cls: "size-9 text-xs" },
} as const;

export function UserAvatar({
  name,
  picture,
  size = "sm",
  className,
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [picture]);

  const { px, cls } = sizeMap[size];
  const src = picture?.trim();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        width={px}
        height={px}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-line",
          cls,
          className,
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "bg-infobg text-info grid shrink-0 place-items-center rounded-full font-bold ring-1 ring-info/15",
        cls,
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
