import type { HTMLAttributes, ReactElement } from "react";

type HoloMosaicSpectrum = "full" | "warm" | "cool" | "pearl";
type HoloMosaicFilter = "none" | "ascii" | "dither";

interface HoloMosaicProps extends HTMLAttributes<HTMLDivElement> {
  color?: string;
  metalColor?: string;
  spectrum?: HoloMosaicSpectrum;
  tileSize?: number;
  gap?: number;
  roundness?: number;
  bevel?: number;
  rotation?: number;
  scatter?: number;
  tilt?: number;
  swirl?: number;
  ripple?: number;
  bands?: number;
  softness?: number;
  intensity?: number;
  saturation?: number;
  glitter?: number;
  sheen?: number;
  grain?: number;
  speed?: number;
  variation?: number;
  filter?: HoloMosaicFilter;
  filterSize?: number;
  fade?: number;
  opacity?: number;
  intro?: boolean;
  mouseInteraction?: boolean;
  mouseStrength?: number;
  mouseRadius?: number;
  flipOnClick?: boolean;
  lightMode?: boolean;
  paused?: boolean;
  dpr?: number;
}

declare function HoloMosaic(props: HoloMosaicProps): ReactElement;

export default HoloMosaic;
