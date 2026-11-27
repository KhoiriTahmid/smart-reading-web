import { Check, Trash2 } from "lucide-react";
import {
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";

type ConfirmButtonProps = Omit<
  ComponentProps<typeof Button>,
  "onClick" | "children"
> & {
  label: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: () => void;
  iconOnly?: boolean;
};

/** First click arms the button, second click within 3s fires the action. */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  variant,
  iconOnly = false,
  className,
  title,
  "aria-label": ariaLabel,
  ...props
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(id);
  }, [armed]);

  const activeText = armed ? confirmLabel : label;
  const fallbackLabel = typeof activeText === "string" ? activeText : undefined;

  return (
    <Button
      {...props}
      variant={armed ? "danger" : variant}
      title={title ?? fallbackLabel}
      aria-label={ariaLabel ?? fallbackLabel}
      className={cn(
        iconOnly &&
          !armed &&
          "size-8 p-0 hover:bg-badbg hover:text-bad",
        iconOnly && armed && "size-8 p-0",
        className,
      )}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {iconOnly ? (
        armed ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Trash2 className="size-4" aria-hidden="true" />
        )
      ) : (
        activeText
      )}
    </Button>
  );
}
