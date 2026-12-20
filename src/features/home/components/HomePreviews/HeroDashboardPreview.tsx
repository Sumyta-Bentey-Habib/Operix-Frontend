import React from "react";
import { HOME_STRINGS } from "@/constants/home-strings";
import { PreviewShot } from "../PreviewShot/PreviewShot";
import { PreviewFigure } from "./PreviewFigure";

/**
 * Hero product preview: the real Operix Main Dashboard captured from the
 * application with sanitized demonstration data. The frame keeps the
 * dashboard's natural 1672×941 proportions instead of distorting it.
 */
export const HeroDashboardPreview: React.FC = () => (
  <PreviewFigure
    alt={HOME_STRINGS.hero.previewAlt}
    caption={HOME_STRINGS.hero.previewCaption}
    className="mx-auto w-full max-w-[1248px]"
    frameClassName="rounded-[18px]"
  >
    <div data-home-hero-preview="true">
      <PreviewShot name="dashboard" width={1672} height={941} priority />
    </div>
  </PreviewFigure>
);
