import { isHexColor } from "./modules";

/**
 * A company's brand colour becomes the workspace's accent: the `--primary`
 * (buttons, active nav, links) and `--ring` (focus outline) theme variables.
 * Everything else in the design stays the product's own.
 *
 * Text drawn on the accent must stay readable whatever colour is picked, so
 * `--primary-foreground` flips to near-black on light colours (WCAG relative
 * luminance above 0.5 with sRGB gamma).
 */
export function brandCssVars(hex: string | null | undefined): Record<string, string> | null {
  if (!isHexColor(hex)) return null;
  return {
    "--primary": hex,
    "--ring": hex,
    "--primary-foreground": relativeLuminance(hex) > 0.5 ? "#111111" : "#fafafa",
  };
}

export function relativeLuminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
