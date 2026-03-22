export const DEFAULT_SIDE_PANEL_WIDTH_PX = 400;

export const MIN_SIDE_PANEL_WIDTH_PX = 280;

export const MAX_SIDE_PANEL_WIDTH_PX = 880;

export const MIN_GLOBE_MIDDLE_PX = 360;

const DOCK_CHROME_PX = 34;

export function clampLeftPanelWidth(requested: number, viewportWidth: number): number {
  const rawUpper = viewportWidth - DOCK_CHROME_PX - MIN_GLOBE_MIDDLE_PX;
  const upper = Math.max(
    MIN_SIDE_PANEL_WIDTH_PX,
    Math.min(MAX_SIDE_PANEL_WIDTH_PX, rawUpper),
  );
  return Math.round(Math.max(MIN_SIDE_PANEL_WIDTH_PX, Math.min(requested, upper)));
}
