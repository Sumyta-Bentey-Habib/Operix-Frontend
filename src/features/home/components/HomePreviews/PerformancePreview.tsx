import React from "react";
import { HOME_STRINGS } from "@/constants/home-strings";
import { PreviewShot } from "../PreviewShot/PreviewShot";
import { PreviewFigure } from "./PreviewFigure";

/**
 * KPI / Performance preview: the real Operix KPIs workspace (summary cards,
 * trend, team comparison and status split) captured from the application.
 */
export const PerformancePreview: React.FC = () => (
  <PreviewFigure
    alt={HOME_STRINGS.platform.performanceAlt}
    caption={HOME_STRINGS.platform.performanceCaption}
    className="w-full"
    frameClassName="home-scene-tilt-soft rounded-[24px]"
  >
    <div data-home-performance-preview="true">
      <PreviewShot name="performance" width={1395} height={448} />
    </div>
  </PreviewFigure>
);
