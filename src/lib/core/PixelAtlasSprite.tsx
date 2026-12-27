import React from "react";
import { ICON_TO_ATLAS_LOOKUP, MC_SPRITE_ATLASES } from "./iconCatalog";
import { useMcUi } from "./McUiProvider";
import { PixelIcon } from "./PixelIcon";
import type { BuiltInPngIconName, BuiltInSpriteAtlasId, McBaseProps } from "./types";

export interface PixelAtlasSpriteByIconProps extends McBaseProps {
  /** Renders any icon belonging to the 12 bundled 3×3 sprite atlases in a single sheet request. */
  icon: BuiltInPngIconName;
  atlas?: never;
  row?: never;
  col?: never;
  size?: number;
  label?: string;
}

export interface PixelAtlasSpriteByCoordProps extends McBaseProps {
  icon?: never;
  atlas: BuiltInSpriteAtlasId;
  row: 0 | 1 | 2;
  col: 0 | 1 | 2;
  size?: number;
  label?: string;
}

export type PixelAtlasSpriteProps =
  | PixelAtlasSpriteByIconProps
  | PixelAtlasSpriteByCoordProps;

export const PixelAtlasSprite: React.FC<PixelAtlasSpriteProps> = ({
  size = 32,
  label,
  className,
  style,
  ...rest
}) => {
  const { resolveAsset } = useMcUi();

  let atlasId: BuiltInSpriteAtlasId | undefined;
  let row: 0 | 1 | 2 = 0;
  let col: 0 | 1 | 2 = 0;

  if ("icon" in rest && rest.icon) {
    const found = ICON_TO_ATLAS_LOOKUP[rest.icon];
    if (!found) {
      return (
        <PixelIcon
          name={rest.icon}
          size={size}
          alt={label ?? rest.icon}
          className={className}
          style={style}
        />
      );
    }
    atlasId = found.atlas;
    row = found.row;
    col = found.col;
  } else if ("atlas" in rest && rest.atlas) {
    atlasId = rest.atlas;
    row = rest.row;
    col = rest.col;
  }

  if (!atlasId) return null;

  const spec = MC_SPRITE_ATLASES[atlasId];
  const src = resolveAsset(spec.src);
  const bgSize = size * spec.cols;

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`mc-pixelated${className ? ` ${className}` : ""}`}
      style={{
        display: "inline-block",
        width: size,
        height: size,
        flexShrink: 0,
        backgroundImage: `url("${src}")`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${bgSize}px ${bgSize}px`,
        backgroundPosition: `-${col * size}px -${row * size}px`,
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
};
