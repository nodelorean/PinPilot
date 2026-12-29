import React from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export type FilmVariant = "desktop" | "mobile";

export type PinPilotScrollFilmProps = {
  variant: FilmVariant;
};

const BG_INK = "#04050a";
const CYAN = "#22d3ee";
const VIOLET = "#a855f7";

const clampOpts = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const StudioBackdrop: React.FC<{ variant: FilmVariant }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = frame / Math.max(1, durationInFrames - 1);

  const isMobile = variant === "mobile";

  const ignition = interpolate(p, [0.58, 0.8], [0, 1], {
    ...clampOpts,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const lockup = interpolate(p, [0.78, 0.98], [0, 1], {
    ...clampOpts,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const centerX = isMobile ? 50 : interpolate(lockup, [0, 1], [50, 68]);
  const centerY = isMobile ? interpolate(lockup, [0, 1], [46, 34]) : 50;

  const gridOpacity = interpolate(p, [0, 0.14, 0.62, 0.92], [0.16, 0.28, 0.18, 0.09], clampOpts);

  const sweepX = interpolate(p, [0.24, 0.68], [-30, 130], {
    ...clampOpts,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const sweepOpacity = interpolate(p, [0.24, 0.42, 0.6, 0.7], [0, 0.2, 0.15, 0], clampOpts);

  const ringScale = interpolate(p, [0.62, 0.84], [0.45, 1.85], {
    ...clampOpts,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ringOpacity = interpolate(p, [0.62, 0.69, 0.84], [0, 0.46, 0], clampOpts);

  return (
    <AbsoluteFill style={{ backgroundColor: BG_INK, overflow: "hidden" }}>
      {/* Ambient studio radial depth */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(62% 58% at ${centerX}% ${centerY}%, rgba(22, 30, 48, 0.56) 0%, rgba(7, 9, 16, 0.26) 48%, ${BG_INK} 100%)`,
        }}
      />

      {/* Fine precision engineering dot-grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: gridOpacity,
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.30) 1.25px, transparent 1.25px)",
          backgroundSize: isMobile ? "42px 42px" : "44px 44px",
          maskImage: `radial-gradient(54% 52% at ${centerX}% ${centerY}%, black 18%, transparent 78%)`,
          WebkitMaskImage: `radial-gradient(54% 52% at ${centerX}% ${centerY}%, black 18%, transparent 78%)`,
        }}
      />

      {/* Concentric studio calibration rings (crisp 1080p vectors) */}
      <svg
        width="100%"
        height="100%"
        viewBox={isMobile ? "0 0 1080 1920" : "0 0 1920 1080"}
        style={{
          position: "absolute",
          inset: 0,
          opacity: interpolate(p, [0, 0.15, 0.65, 0.9], [0.18, 0.3, 0.22, 0.1], clampOpts),
        }}
      >
        <g
          transform={`translate(${(centerX / 100) * (isMobile ? 1080 : 1920)}, ${(centerY / 100) * (isMobile ? 1920 : 1080)})`}
        >
          <circle
            r={isMobile ? 315 : 330}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="1.2"
            strokeDasharray="5 10"
          />
          <circle
            r={isMobile ? 442 : 474}
            fill="none"
            stroke="rgba(34,211,238,0.12)"
            strokeWidth="1.2"
          />
          <line
            x1={isMobile ? -480 : -560}
            y1="0"
            x2={isMobile ? 480 : 560}
            y2="0"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="1.2"
          />
          <line
            x1="0"
            y1={isMobile ? -480 : -410}
            x2="0"
            y2={isMobile ? 480 : 410}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="1.2"
          />
        </g>
      </svg>

      {/* Studio rim-light sweep during assembly */}
      <div
        style={{
          position: "absolute",
          inset: "-20%",
          opacity: sweepOpacity,
          background: `linear-gradient(112deg, transparent ${sweepX - 18}%, rgba(34, 211, 238, 0.2) ${sweepX}%, rgba(168, 85, 247, 0.15) ${sweepX + 8}%, transparent ${sweepX + 24}%)`,
        }}
      />

      {/* Dual volumetric eye-ignition halos */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.08 + ignition * 0.84,
          background: `radial-gradient(${isMobile ? "44% 26%" : "28% 36%"} at ${centerX - (isMobile ? 8 : 4.5)}% ${centerY - (isMobile ? 5 : 4)}%, rgba(34, 211, 238, 0.25) 0%, rgba(34, 211, 238, 0.06) 44%, transparent 74%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.06 + ignition * 0.86,
          background: `radial-gradient(${isMobile ? "44% 26%" : "28% 36%"} at ${centerX + (isMobile ? 8 : 4.5)}% ${centerY - (isMobile ? 4 : 2)}%, rgba(168, 85, 247, 0.23) 0%, rgba(168, 85, 247, 0.05) 44%, transparent 74%)`,
        }}
      />

      {/* Single expanding optical pulse on ignition */}
      <div
        style={{
          position: "absolute",
          left: `${centerX}%`,
          top: `${centerY}%`,
          width: isMobile ? 480 : 504,
          height: isMobile ? 480 : 504,
          marginLeft: isMobile ? -240 : -252,
          marginTop: isMobile ? -240 : -252,
          borderRadius: "9999px",
          border: "2px solid rgba(34, 211, 238, 0.58)",
          boxShadow: "0 0 34px rgba(34, 211, 238, 0.28), inset 0 0 28px rgba(168, 85, 247, 0.2)",
          opacity: ringOpacity,
          scale: String(ringScale),
        }}
      />
    </AbsoluteFill>
  );
};

const BlueprintCallouts: React.FC<{ variant: FilmVariant }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = frame / Math.max(1, durationInFrames - 1);
  const isMobile = variant === "mobile";

  const enter = interpolate(p, [0.03, 0.13], [0, 1], {
    ...clampOpts,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const exit = interpolate(p, [0.27, 0.37], [1, 0], {
    ...clampOpts,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const alpha = enter * exit;

  const railEnter = interpolate(p, [0.34, 0.43], [0, 1], {
    ...clampOpts,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const railExit = interpolate(p, [0.56, 0.65], [1, 0], {
    ...clampOpts,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const railAlpha = railEnter * railExit;

  const lineLen = 220;
  const dashOffset = interpolate(enter, [0, 1], [lineLen, 0], clampOpts);

  if (isMobile) {
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg width="1080" height="1920" viewBox="0 0 720 1280">
          {/* Top-left MCU callout */}
          <g opacity={alpha}>
            <circle cx="230" cy="602" r="4.5" fill={CYAN} />
            <circle cx="230" cy="602" r="10" fill="none" stroke={CYAN} strokeOpacity="0.45" strokeWidth="1.2" />
            <path
              d="M 230 602 L 155 510 L 66 510"
              fill="none"
              stroke={CYAN}
              strokeOpacity="0.78"
              strokeWidth="1.5"
              strokeDasharray={lineLen}
              strokeDashoffset={dashOffset}
            />
            <text
              x="66"
              y="498"
              fill="#f1f5f9"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              fontSize="16"
              letterSpacing="2.2"
              fontWeight="600"
            >
              ARDUINO UNO · 5V
            </text>
          </g>

          {/* Bottom-right Breadboard callout */}
          <g opacity={alpha}>
            <circle cx="485" cy="706" r="4.5" fill={VIOLET} />
            <circle cx="485" cy="706" r="10" fill="none" stroke={VIOLET} strokeOpacity="0.48" strokeWidth="1.2" />
            <path
              d="M 485 706 L 548 820 L 654 820"
              fill="none"
              stroke={VIOLET}
              strokeOpacity="0.8"
              strokeWidth="1.5"
              strokeDasharray={lineLen}
              strokeDashoffset={dashOffset}
            />
            <text
              x="654"
              y="808"
              textAnchor="end"
              fill="#f1f5f9"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              fontSize="16"
              letterSpacing="2.2"
              fontWeight="600"
            >
              BREADBOARD · 830 PTS
            </text>
          </g>

          {/* Snap alignment rails */}
          <g opacity={railAlpha}>
            <line x1="360" y1="300" x2="360" y2="870" stroke={CYAN} strokeOpacity="0.38" strokeWidth="1.2" strokeDasharray="5 7" />
            <rect x="200" y="340" width="320" height="480" rx="24" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" strokeDasharray="8 10" />
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="1920" height="1080" viewBox="0 0 1600 900">
        {/* Left callout -> PinPilot Blue Arduino PCB */}
        <g opacity={alpha}>
          <circle cx="572" cy="472" r="5" fill={CYAN} />
          <circle cx="572" cy="472" r="12" fill="none" stroke={CYAN} strokeOpacity="0.45" strokeWidth="1.5" />
          <path
            d="M 572 472 L 448 335 L 220 335"
            fill="none"
            stroke={CYAN}
            strokeOpacity="0.78"
            strokeWidth="1.5"
            strokeDasharray={lineLen * 2}
            strokeDashoffset={dashOffset * 2}
          />
          <text
            x="220"
            y="321"
            fill="#f8fafc"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
            fontSize="15"
            letterSpacing="2.4"
            fontWeight="600"
          >
            PINPILOT MCU · ARDUINO UNO
          </text>
          <text
            x="220"
            y="357"
            fill="#94a3b8"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
            fontSize="13"
            letterSpacing="1.6"
          >
            14 DIGITAL · 6 ANALOG · 5V USB
          </text>
        </g>

        {/* Right callout -> Breadboard */}
        <g opacity={alpha}>
          <circle cx="965" cy="542" r="5" fill={VIOLET} />
          <circle cx="965" cy="542" r="12" fill="none" stroke={VIOLET} strokeOpacity="0.48" strokeWidth="1.5" />
          <path
            d="M 965 542 L 1110 355 L 1380 355"
            fill="none"
            stroke={VIOLET}
            strokeOpacity="0.8"
            strokeWidth="1.5"
            strokeDasharray={lineLen * 2}
            strokeDashoffset={dashOffset * 2}
          />
          <text
            x="1380"
            y="341"
            textAnchor="end"
            fill="#f8fafc"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
            fontSize="15"
            letterSpacing="2.4"
            fontWeight="600"
          >
            BREADBOARD · SANS SOUDURE
          </text>
          <text
            x="1380"
            y="377"
            textAnchor="end"
            fill="#94a3b8"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
            fontSize="13"
            letterSpacing="1.6"
          >
            830 POINTS · CÂBLAGE DUPONT 3D
          </text>
        </g>

        {/* Assembly alignment rails during snap phase */}
        <g opacity={railAlpha}>
          <line x1="800" y1="108" x2="800" y2="812" stroke={CYAN} strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="6 8" />
          <path d="M 488 152 L 488 118 L 522 118" fill="none" stroke={CYAN} strokeOpacity="0.62" strokeWidth="1.6" />
          <path d="M 1112 152 L 1112 118 L 1078 118" fill="none" stroke={VIOLET} strokeOpacity="0.62" strokeWidth="1.6" />
          <path d="M 488 766 L 488 800 L 522 800" fill="none" stroke={CYAN} strokeOpacity="0.62" strokeWidth="1.6" />
          <path d="M 1112 766 L 1112 800 L 1078 800" fill="none" stroke={VIOLET} strokeOpacity="0.62" strokeWidth="1.6" />
          <text
            x="800"
            y="92"
            textAnchor="middle"
            fill={CYAN}
            fillOpacity="0.9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
            fontSize="13"
            letterSpacing="3"
          >
            ALIGNEMENT VERTICAL · TOLÉRANCE 0.0 MM
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const RobotStage: React.FC<{ variant: FilmVariant }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = frame / Math.max(1, durationInFrames - 1);
  const isMobile = variant === "mobile";

  // Crisp optical framing at 1080p (scaled proportionally for 1920x1080 and 1080x1920)
  const camScale = interpolate(p, [0, 0.35, 0.72, 1], isMobile ? [1.14, 1.24, 1.28, 1.12] : [1.04, 1.12, 1.15, 1.13], {
    ...clampOpts,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const lockup = interpolate(p, [0.76, 0.98], [0, 1], {
    ...clampOpts,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const tx = isMobile ? 0 : interpolate(lockup, [0, 1], [0, 348]);
  const ty = isMobile ? interpolate(lockup, [0, 1], [-27, -252]) : interpolate(p, [0, 0.5, 1], [10, -5, 5]);

  const ignition = interpolate(p, [0.58, 0.82], [0, 1], clampOpts);
  const brightness = 1.03 + ignition * 0.04;
  const contrast = 1.05 + ignition * 0.03;

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        mixBlendMode: "lighten",
      }}
    >
      <div
        style={{
          width: isMobile ? 1440 : 1536,
          height: isMobile ? 810 : 864,
          position: "relative",
          translate: `${tx.toFixed(1)}px ${ty.toFixed(1)}px`,
          scale: camScale.toFixed(4),
          filter: `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)})`,
        }}
      >
        <OffthreadVideo
          src={staticFile("scroll.mp4")}
          playbackRate={0.62}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: -2,
            pointerEvents: "none",
            background:
              "radial-gradient(64% 66% at 50% 50%, transparent 56%, rgba(4, 5, 10, 0.72) 84%, #04050a 100%)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const PinPilotScrollFilm: React.FC<PinPilotScrollFilmProps> = ({ variant }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BG_INK }}>
      <StudioBackdrop variant={variant} />
      <RobotStage variant={variant} />
      <BlueprintCallouts variant={variant} />
    </AbsoluteFill>
  );
};
