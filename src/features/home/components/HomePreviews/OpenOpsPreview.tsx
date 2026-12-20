import React from "react";
import { HOME_STRINGS } from "@/constants/home-strings";
import { PreviewShot } from "../PreviewShot/PreviewShot";
import { PreviewFigure } from "./PreviewFigure";

/**
 * Open Ops preview: the current consolidated Open Ops workspace captured from
 * the application (conversation history, New Chat, structured answer, composer).
 */
export const OpenOpsPreview: React.FC = () => (
  <PreviewFigure
    alt={HOME_STRINGS.openOps.previewAlt}
    caption={HOME_STRINGS.openOps.previewCaption}
    className="w-full"
    frameClassName="rounded-[24px]"
  >
    <div data-home-openops="true">
      <PreviewShot name="open-ops" width={1386} height={879} />
    </div>
  </PreviewFigure>
);
