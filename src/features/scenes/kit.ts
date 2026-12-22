import {
  CanvasTexture,
  Color,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  SRGBColorSpace,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Pick } from "./types";

/*
 * The materials and parts every scene is built from, in the theme's own colours, so ten
 * scenes look like one set: brushed graphite, warm paper and lit amber.
 */

export interface Palette {
  dark: boolean;
  bg: string;
  surface: string;
  raised: string;
  border: string;
  strong: string;
  text: string;
  muted: string;
  amber: string;
  onAmber: string;
  subtle: string;
  display: string;
  body: string;
  mono: string;
}

/** The current theme's tokens, read from the page. */
export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    dark: document.documentElement.dataset.theme !== "light",
    bg: read("--bg"),
    surface: read("--surface"),
    raised: read("--surface-raised"),
    border: read("--border"),
    strong: read("--border-strong"),
    text: read("--text"),
    muted: read("--text-muted"),
    amber: read("--amber"),
    onAmber: read("--on-amber"),
    subtle: read("--amber-subtle"),
    display: read("--font-montserrat") || "system-ui",
    body: read("--font-source-sans") || "system-ui",
    mono: read("--font-jetbrains-mono") || "monospace",
  };
}

export type Kit = ReturnType<typeof createKit>;

export function createKit(palette: Palette) {
  const mix = (a: string, b: string, amount: number) =>
    new Color(a).lerp(new Color(b), amount).getStyle();

  /** The set's dark metal, charcoal in both themes, and what's printed on it. */
  const metal = palette.dark
    ? mix(palette.raised, palette.strong, 0.28)
    : mix(palette.strong, palette.text, 0.62);
  const onMetal = palette.dark ? palette.text : palette.bg;
  const graphite = () =>
    new MeshPhysicalMaterial({
      color: metal,
      metalness: palette.dark ? 0.75 : 0.55,
      roughness: 0.38,
      clearcoat: 0.4,
      clearcoatRoughness: 0.35,
    });

  /** Polished amber, like anodised metal. */
  const gold = () =>
    new MeshPhysicalMaterial({
      color: palette.amber,
      metalness: 0.55,
      roughness: 0.26,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
      emissive: palette.amber,
      emissiveIntensity: palette.dark ? 0.1 : 0.22,
    });

  /** Amber that gives off light. */
  const lit = (strength = 1) =>
    new MeshStandardMaterial({
      color: mix(palette.amber, palette.onAmber, 0.5),
      emissive: palette.amber,
      emissiveIntensity: Math.min(1, strength),
      roughness: 0.5,
    });

  /** Something not there yet: clear, with a trace of an edge. */
  const ghost = () =>
    new MeshPhysicalMaterial({
      color: palette.strong,
      metalness: 0,
      roughness: 0.15,
      transparent: true,
      opacity: palette.dark ? 0.2 : 0.28,
      depthWrite: false,
    });

  /** Matte card or cloth. */
  const paper = (colour: string = palette.dark ? palette.text : palette.raised) =>
    new MeshStandardMaterial({ color: colour, roughness: 0.82, metalness: 0 });

  const box = (
    width: number,
    height: number,
    depth: number,
    material: MeshStandardMaterial | MeshStandardMaterial[],
    radius = 0.05,
  ) => {
    const round = Math.min(radius, width / 2.01, height / 2.01, depth / 2.01);
    const mesh = new Mesh(new RoundedBoxGeometry(width, height, depth, 4, round), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  /**
   * A picture drawn with the canvas API, `width` by `height` in scene units, for the text and
   * marks on an object. `draw` works in units of a hundredth of that.
   */
  const texture = (
    width: number,
    height: number,
    draw: (context: CanvasRenderingContext2D, width: number, height: number) => void,
    sharpness = 2.5,
  ) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * 100 * sharpness);
    canvas.height = Math.ceil(height * 100 * sharpness);
    const context = canvas.getContext("2d");
    if (context) {
      context.scale(sharpness, sharpness);
      draw(context, width * 100, height * 100);
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };

  return { palette, mix, metal, onMetal, graphite, gold, lit, ghost, paper, box, texture };
}

/** Breaks text to fit a width, in at most `lines` lines, ending with "…" if it's cut. */
export function wrapText(
  measure: (text: string) => number,
  text: string,
  width: number,
  lines: number,
): string[] {
  const rows: string[] = [];
  let row = "";
  for (const word of text.split(/\s+/)) {
    const longer = row ? `${row} ${word}` : word;
    if (row && measure(longer) > width) {
      rows.push(row);
      row = word;
    } else {
      row = longer;
    }
  }
  if (row) rows.push(row);
  if (rows.length <= lines) return rows;
  let last = rows[lines - 1] ?? "";
  while (last.includes(" ") && measure(`${last}…`) > width) last = last.replace(/\s+\S*$/, "");
  return [...rows.slice(0, lines - 1), `${last.replace(/[,.;:]$/, "")}…`];
}

/** What pressing an object does: open something, or answer with a movement of its own. */
export interface Target {
  pick?: Pick;
  press?: () => void;
}

export const setTarget = <T extends Object3D>(object: T, target: Target): T => {
  object.userData.target = target;
  return object;
};

/** 0 to 1 with a soft landing. */
export const settle = (value: number) => 1 - (1 - Math.min(1, Math.max(0, value))) ** 3;

/** 0 to 1, going a little past the end and back. */
export const spring = (value: number) => {
  const t = Math.min(1, Math.max(0, value)) - 1;
  return 1 + 2.4 * t ** 3 + 1.4 * t ** 2;
};

/** Follows a value towards its target, the same at any frame rate. `rate` is per second. */
export const follow = (from: number, to: number, seconds: number, rate = 7) =>
  from + (to - from) * (1 - Math.exp(-rate * seconds));
