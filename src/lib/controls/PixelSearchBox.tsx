import React from "react";
import { PixelInput } from "./PixelInput";
import type { PixelInputProps } from "./PixelInput";

export interface PixelSearchBoxProps
  extends Omit<PixelInputProps, "leftIcon" | "type"> {
  onSearch?: (value: string) => void;
}

export const PixelSearchBox = React.forwardRef<HTMLInputElement, PixelSearchBoxProps>(
  (
    {
      hotkeyHint = "⌘K",
      clearable = true,
      placeholder = "搜索方块、物品或配方...",
      onSearch,
      onKeyDown,
      ...rest
    },
    ref
  ) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && onSearch) {
        onSearch(e.currentTarget.value);
      }
      onKeyDown?.(e);
    };

    return (
      <PixelInput
        ref={ref}
        type="search"
        leftIcon="search"
        clearable={clearable}
        hotkeyHint={hotkeyHint}
        placeholder={placeholder}
        onKeyDown={handleKeyDown}
        {...rest}
      />
    );
  }
);

PixelSearchBox.displayName = "PixelSearchBox";
