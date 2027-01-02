import type { LightingId } from "./lighting";

export type TextureSampling = "nearest" | "linear";
export type CanvasSampling = "pixelated" | "auto";
export type ZoomEase = "Linear" | "Sine.easeOut" | "Cubic.easeOut";
export type LightingPreview = "live" | LightingId;
export type RimLightMode = "auto" | "always" | "off";
export type TreePalette =
  | "native"
  | "oak"
  | "birch"
  | "cedar"
  | "fir"
  | "hazel"
  | "maple"
  | "willow"
  | "apple"
  | "cherry"
  | "sheet-pine"
  | "sheet-broadleaf";
export type LitterPalette = "none" | "woodland" | "grassland" | "mixed";

export type FrameCap = 30 | 60;
/** `diorama` draws the same world as a lit 3D model. */
export type VisualStyle = "pixel" | "diorama";
export type DioramaQuality = "auto" | "high" | "balanced" | "performance";

export type LiveGraphicsSettings = {
  visualStyle: VisualStyle;
  dioramaQuality: DioramaQuality;
  /** The diorama's camera can be dragged about, instead of keeping to the player. */
  freeCamera: boolean;
  frameCap: FrameCap;
  roundPixels: boolean;
  occlusion: boolean;
  /** The soft ground look, to compare against the one the game shipped with. */
  softGround: boolean;
  textureSampling: TextureSampling;
  canvasSampling: CanvasSampling;
  zoomDuration: number;
  zoomEase: ZoomEase;
  followLerp: number;
  showFps: boolean;
  previewRockDistribution: boolean;
  rockDensity: number;
  rockAltitudeBias: number;
  rockDrynessBias: number;
  rockClustering: number;
  rockClusterScale: number;
  groundDetailDensity: number;
  groundDetailSpacing: number;
  groundDetailClustering: number;
  groundMottle: number;
  pathWidth: number;
  pathWobble: number;
  pathEdgeBreakup: number;
  pathFringe: number;
  treePalette: TreePalette;
  treeScale: number;
  litterPalette: LitterPalette;
  litterDensity: number;
  tiltShift: boolean;
  /** Follow the player's height on screen; off pins the band at tiltFocus. */
  tiltFollow: boolean;
  /** 0 is the top of the view, 1 the bottom. */
  tiltFocus: number;
  tiltBand: number;
  tiltFalloff: number;
  /** Canvas pixels at full blur. */
  tiltBlur: number;
  tiltTopBias: number;
  tiltSaturation: number;
  tiltContrast: number;
  tiltVignette: number;
  paletteGrade: boolean;
  paletteWarmth: number;
  paletteShadowCool: number;
  paletteVibrance: number;
  paletteContrast: number;
  paletteExposure: number;
  paletteBlackPoint: number;
  paletteFoliagePop: number;
  paletteWarmPop: number;
  gradeBloom: number;
  gradeSharpen: number;
  gradeSunHaze: number;
  gradeVignette: number;
  shadowStrength: number;
  rimLightMode: RimLightMode;
  rimLightStrength: number;
  lightingPreview: LightingPreview;
};

export type PalettePreset = {
  id: string;
  label: string;
  patch: Partial<LiveGraphicsSettings>;
};

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: "stardew",
    label: "Stardew Warm",
    patch: {
      paletteGrade: true,
      paletteWarmth: 0.44,
      paletteShadowCool: 0.36,
      paletteVibrance: 0.32,
      paletteContrast: 0.18,
      paletteExposure: 0.04,
      paletteBlackPoint: 0.04,
      paletteFoliagePop: 0.06,
      paletteWarmPop: 0.06,
      gradeBloom: 0.12,
      gradeSharpen: 0,
      gradeSunHaze: 0.1,
      gradeVignette: 0.08,
    },
  },
  {
    id: "diorama",
    label: "Diorama Pop",
    patch: {
      paletteGrade: true,
      paletteWarmth: 0.46,
      paletteShadowCool: 0.42,
      paletteVibrance: 0.3,
      paletteContrast: 0.2,
      paletteExposure: 0.04,
      paletteBlackPoint: 0.045,
      paletteFoliagePop: 0.36,
      paletteWarmPop: 0.26,
      gradeBloom: 0.22,
      gradeSharpen: 0.26,
      gradeSunHaze: 0.22,
      gradeVignette: 0.16,
    },
  },
  {
    id: "kodachrome",
    label: "Kodachrome 55",
    patch: {
      paletteGrade: true,
      paletteWarmth: 0.58,
      paletteShadowCool: 0.46,
      paletteVibrance: 0.4,
      paletteContrast: 0.24,
      paletteExposure: 0.05,
      paletteBlackPoint: 0.06,
      paletteFoliagePop: 0.18,
      paletteWarmPop: 0.34,
      gradeBloom: 0.24,
      gradeSharpen: 0.12,
      gradeSunHaze: 0.26,
      gradeVignette: 0.14,
    },
  },
  {
    id: "chocolatier",
    label: "Chocolatier",
    patch: {
      paletteGrade: true,
      paletteWarmth: 0.34,
      paletteShadowCool: 0.64,
      paletteVibrance: 0.26,
      paletteContrast: 0.22,
      paletteExposure: -0.02,
      paletteBlackPoint: 0.07,
      paletteFoliagePop: 0.12,
      paletteWarmPop: 0.22,
      gradeBloom: 0.32,
      gradeSharpen: 0.18,
      gradeSunHaze: 0.1,
      gradeVignette: 0.24,
    },
  },
  {
    id: "neutral",
    label: "Original",
    patch: {
      paletteGrade: false,
      paletteWarmth: 0,
      paletteShadowCool: 0,
      paletteVibrance: 0,
      paletteContrast: 0,
      paletteExposure: 0,
      paletteBlackPoint: 0,
      paletteFoliagePop: 0.06,
      paletteWarmPop: 0.06,
      gradeBloom: 0.12,
      gradeSharpen: 0,
      gradeSunHaze: 0.1,
      gradeVignette: 0.08,
    },
  },
];

export const defaultLiveGraphicsSettings: LiveGraphicsSettings = {
  dioramaQuality: "auto",
  visualStyle: "pixel",
  freeCamera: false,
  frameCap: 60,
  roundPixels: true,
  occlusion: false,
  softGround: true,
  textureSampling: "nearest",
  canvasSampling: "pixelated",
  zoomDuration: 130,
  zoomEase: "Sine.easeOut",
  followLerp: 1,
  showFps: true,
  previewRockDistribution: false,
  rockDensity: 2.2,
  rockAltitudeBias: 1.2,
  rockDrynessBias: 1.1,
  rockClustering: 0.65,
  rockClusterScale: 7,
  groundDetailDensity: 0.65,
  groundDetailSpacing: 1.2,
  groundDetailClustering: 1.45,
  groundMottle: 0.5,
  pathWidth: 1,
  pathWobble: 1,
  pathEdgeBreakup: 1,
  pathFringe: 1,
  treePalette: "native",
  treeScale: 0.72,
  litterPalette: "none",
  litterDensity: 1.5,
  tiltShift: true,
  tiltFollow: true,
  tiltFocus: 0.5,
  tiltBand: 0.60,
  tiltFalloff: 0.22,
  tiltBlur: 1.75,
  tiltTopBias: 0.65,
  tiltSaturation: 1,
  tiltContrast: 1,
  tiltVignette: 0.035,
  paletteGrade: true,
  paletteWarmth: 0.44,
  paletteShadowCool: 0.36,
  paletteVibrance: 0.32,
  paletteContrast: 0.18,
  paletteExposure: 0.04,
  paletteBlackPoint: 0.04,
  paletteFoliagePop: 0.06,
  paletteWarmPop: 0.06,
  gradeBloom: 0.12,
  gradeSharpen: 0,
  gradeSunHaze: 0.1,
  gradeVignette: 0.08,
  shadowStrength: 1,
  rimLightMode: "auto",
  rimLightStrength: 1,
  lightingPreview: "live",
};

export const DISPLAY_SETTINGS_KEY = "uhs-display-settings";
export const PALETTE_DEFAULT_VERSION = 4;

export const STORED_DISPLAY_NUMBERS = [
  "paletteWarmth",
  "paletteShadowCool",
  "paletteVibrance",
  "paletteContrast",
  "paletteExposure",
  "paletteBlackPoint",
  "paletteFoliagePop",
  "paletteWarmPop",
  "gradeBloom",
  "gradeSharpen",
  "gradeSunHaze",
  "gradeVignette",
  "shadowStrength",
  "rimLightStrength",
] as const;

export function storedDisplaySettings() {
  const settings = {
    visualStyle: defaultLiveGraphicsSettings.visualStyle,
    dioramaQuality: defaultLiveGraphicsSettings.dioramaQuality,
    freeCamera: defaultLiveGraphicsSettings.freeCamera,
    occlusion: defaultLiveGraphicsSettings.occlusion,
    softGround: defaultLiveGraphicsSettings.softGround,
    tiltShift: defaultLiveGraphicsSettings.tiltShift,
    roundPixels: defaultLiveGraphicsSettings.roundPixels,
    paletteGrade: defaultLiveGraphicsSettings.paletteGrade,
    paletteWarmth: defaultLiveGraphicsSettings.paletteWarmth,
    paletteShadowCool: defaultLiveGraphicsSettings.paletteShadowCool,
    paletteVibrance: defaultLiveGraphicsSettings.paletteVibrance,
    paletteContrast: defaultLiveGraphicsSettings.paletteContrast,
    paletteExposure: defaultLiveGraphicsSettings.paletteExposure,
    paletteBlackPoint: defaultLiveGraphicsSettings.paletteBlackPoint,
    paletteFoliagePop: defaultLiveGraphicsSettings.paletteFoliagePop,
    paletteWarmPop: defaultLiveGraphicsSettings.paletteWarmPop,
    gradeBloom: defaultLiveGraphicsSettings.gradeBloom,
    gradeSharpen: defaultLiveGraphicsSettings.gradeSharpen,
    gradeSunHaze: defaultLiveGraphicsSettings.gradeSunHaze,
    gradeVignette: defaultLiveGraphicsSettings.gradeVignette,
    shadowStrength: defaultLiveGraphicsSettings.shadowStrength,
    rimLightMode: defaultLiveGraphicsSettings.rimLightMode,
    rimLightStrength: defaultLiveGraphicsSettings.rimLightStrength,
  };
  try {
    const stored = JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY) ?? "null");
    for (const key of ["occlusion", "tiltShift", "roundPixels", "softGround", "freeCamera"] as const)
      if (typeof stored?.[key] === "boolean") settings[key] = stored[key];
    if (stored?.visualStyle === "diorama") settings.visualStyle = "diorama";
    if (stored?.dioramaQuality === "high" || stored?.dioramaQuality === "balanced" || stored?.dioramaQuality === "performance")
      settings.dioramaQuality = stored.dioramaQuality;
    // Saved bloom, haze and pop values give way to the new defaults once when the version is bumped.
    const currentVersion = (stored?.paletteV ?? 0) >= PALETTE_DEFAULT_VERSION;
    if (typeof stored?.paletteGrade === "boolean" && currentVersion)
      settings.paletteGrade = stored.paletteGrade;
    const upgradedDefaults = new Set([
      "paletteFoliagePop",
      "paletteWarmPop",
      "gradeBloom",
      "gradeSunHaze",
      "gradeVignette",
    ]);
    for (const key of STORED_DISPLAY_NUMBERS)
      if (
        typeof stored?.[key] === "number" &&
        Number.isFinite(stored[key]) &&
        (currentVersion || !upgradedDefaults.has(key))
      )
        settings[key] = stored[key];
    if (stored?.rimLightMode === "auto" || stored?.rimLightMode === "always" || stored?.rimLightMode === "off")
      settings.rimLightMode = stored.rimLightMode;
    // `?ground=soft` or `?ground=classic` decides it for one visit, for screenshots.
    const ground = new URLSearchParams(location.search).get("ground");
    if (ground) settings.softGround = ground === "soft";
    // `?style=diorama` or `?style=pixel`, likewise.
    const style = new URLSearchParams(location.search).get("style");
    if (style === "diorama" || style === "pixel") settings.visualStyle = style;
  } catch {}
  return settings;
}
