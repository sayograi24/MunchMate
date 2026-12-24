
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";

import { buttonStyles, type Options } from "./buttonStyles";

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  Options & {
    loading?: boolean;
    loadingText?: string;
    fullWidth?: boolean;
  };

export default function Button({
  variant,
  size,
  loading = false,
  loadingText,
  fullWidth = false,
  disabled,
  type = "button",
  className = "",
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`${buttonStyles({ variant, size })} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...rest}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin"
          aria-hidden="true"
        />
      )}

      {loading && loadingText ? loadingText : children}
    </button>
  );
}
