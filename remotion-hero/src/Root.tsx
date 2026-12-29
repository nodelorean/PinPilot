import React from "react";
import { Composition } from "remotion";
import { PinPilotScrollFilm } from "./PinPilotScrollFilm";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PinPilotScrollDesktop"
        component={PinPilotScrollFilm}
        durationInFrames={168}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{ variant: "desktop" as const }}
      />
      <Composition
        id="PinPilotScrollMobile"
        component={PinPilotScrollFilm}
        durationInFrames={168}
        fps={24}
        width={1080}
        height={1920}
        defaultProps={{ variant: "mobile" as const }}
      />
    </>
  );
};
