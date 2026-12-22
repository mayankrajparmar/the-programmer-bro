import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape as Outline,
  ExtrudeGeometry,
} from "three";
import { follow, type Kit, setTarget, spring } from "../kit";
import type { Built, Frame } from "../stage";
import type { SceneData } from "../types";

/*
 * Words as keyboard keys, a key for each token: the way the site is built, one at a time.
 * They press themselves in turn, and answer when a visitor presses one. `tumble` scatters
 * them, for the page that isn't there.
 */

const UNIT = 1;
const GAP = 0.12;
const LETTER = 0.36; // key width for each letter after the first
const BEAT = 0.42; // seconds between keys pressing themselves

const widthFor = (label: string) => Math.max(UNIT, 0.5 + label.length * LETTER);

/** A key's cap: square at the foot, narrower and rounded at the top, slightly bevelled. */
function capGeometry(width: number, depth: number) {
  const inset = 0.1;
  const [halfWidth, halfDepth, round] = [width / 2 - inset, depth / 2 - inset, 0.14];
  const outline = new Outline();
  outline.moveTo(-halfWidth + round, -halfDepth);
  outline.lineTo(halfWidth - round, -halfDepth);
  outline.quadraticCurveTo(halfWidth, -halfDepth, halfWidth, -halfDepth + round);
  outline.lineTo(halfWidth, halfDepth - round);
  outline.quadraticCurveTo(halfWidth, halfDepth, halfWidth - round, halfDepth);
  outline.lineTo(-halfWidth + round, halfDepth);
  outline.quadraticCurveTo(-halfWidth, halfDepth, -halfWidth, halfDepth - round);
  outline.lineTo(-halfWidth, -halfDepth + round);
  outline.quadraticCurveTo(-halfWidth, -halfDepth, -halfWidth + round, -halfDepth);
  const geometry = new ExtrudeGeometry(outline, {
    depth: 0.34,
    bevelEnabled: true,
    bevelSize: inset * 0.8,
    bevelThickness: 0.07,
    bevelSegments: 5,
    curveSegments: 8,
  });
  geometry.rotateX(-Math.PI / 2);
  // Taper: the top is a little smaller than the foot.
  const position = geometry.attributes.position!;
  for (let index = 0; index < position.count; index++) {
    const up = position.getY(index) / 0.41;
    const shrink = 1 - 0.1 * Math.max(0, up);
    position.setX(index, position.getX(index) * (width > 1.4 ? 1 - (1 - shrink) / width : shrink));
    position.setZ(index, position.getZ(index) * shrink);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function build(kit: Kit, { rows, tumble = false }: SceneData["keys"]): Built {
  const root = new Group();
  const { palette } = kit;
  const keys: { cap: Group; order: number; down: number; pressedAt: number; spin: number }[] = [];
  const rowWidth = (row: string[]) => row.reduce((sum, label) => sum + widthFor(label) + GAP, -GAP);
  const width = Math.max(...rows.map(rowWidth));
  const depth = rows.length * (UNIT + GAP) - GAP;
  let clock = 0;

  if (!tumble) {
    const deck = kit.box(width + 0.5, 0.22, depth + 0.5, kit.graphite(), 0.1);
    deck.position.y = -0.24;
    // A lit seam round the deck.
    const glow = kit.box(width + 0.52, 0.035, depth + 0.52, kit.lit(), 0.016);
    glow.position.y = -0.24;
    glow.castShadow = false;
    root.add(deck, glow);
  }

  rows.forEach((row, line) => {
    let x = -rowWidth(row) / 2;
    row.forEach((label, index) => {
      const wide = widthFor(label);
      const order = keys.length;
      const amber = tumble ? index % 2 === 1 : (line + index) % 3 === 0;
      const cap = new Group();
      const body = new Mesh(capGeometry(wide, UNIT), amber ? kit.gold() : kit.graphite());
      body.castShadow = true;
      body.receiveShadow = true;
      const legend = new Mesh(
        new PlaneGeometry(wide - 0.2, 0.7),
        new MeshBasicMaterial({
          transparent: true,
          toneMapped: false,
          map: kit.texture(wide - 0.2, 0.7, (context, across, up) => {
            context.font = `700 ${tumble ? 58 : 40}px ${palette.display}, sans-serif`;
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillStyle = amber ? palette.onAmber : kit.onMetal;
            context.fillText(label, across / 2, up / 2 + 3, across - 6);
          }),
        }),
      );
      legend.rotation.x = -Math.PI / 2;
      legend.position.y = 0.415;
      cap.add(body, legend);

      const seat = new Group();
      seat.position.set(x + wide / 2, 0, (line - (rows.length - 1) / 2) * (UNIT + GAP));
      if (tumble) {
        seat.rotation.set(
          0.95 + index * 0.12,
          [0.35, -0.2, -0.5][index % 3]!,
          [0.22, -0.16, 0.3][index % 3]!,
        );
        seat.position.y = [0, 0.22, -0.05][index % 3]!;
        seat.position.x *= 1.22;
      }
      seat.add(cap);
      root.add(seat);
      x += wide + GAP;
      const key = { cap, order, down: 0, pressedAt: -9, spin: 0 };
      keys.push(key);
      setTarget(cap, {
        press: () => {
          key.pressedAt = clock;
          key.spin += Math.PI * 2;
        },
      });
    });
  });

  return {
    root,
    size: tumble
      ? { width: width * 1.22 + 0.9, height: 2 }
      : { width: width + 1.1, height: depth * 0.9 + 1.1 },
    ground: tumble ? -0.95 : -0.36,
    tilt: tumble ? 0.12 : 0.72,
    turn: tumble ? 0 : -0.24,
    sway: 0.3,
    targets: keys.map(({ cap }) => cap),
    update({ age, time, step, pointed }: Frame) {
      clock = age;
      const cycle = keys.length * BEAT + 1.6;
      const beat = time > 0 ? (time % cycle) / BEAT : -1;
      for (const key of keys) {
        const landed = spring((age - 0.1 - key.order * 0.09) / 0.7);
        const byItself = !tumble && beat >= key.order && beat < key.order + 0.45;
        const byHand = age - key.pressedAt < 0.16;
        key.down = follow(
          key.down,
          byItself || byHand ? 1 : pointed === key.cap ? 0.25 : 0,
          step,
          24,
        );
        key.cap.position.y = (1 - landed) * 2.6 - key.down * 0.16;
        key.cap.visible = age > 0.1 + key.order * 0.09;
        if (tumble) {
          key.cap.position.y += Math.sin(time * 0.9 + key.order * 1.7) * 0.06;
          key.cap.rotation.x = follow(key.cap.rotation.x, key.spin, step, 5);
          key.cap.rotation.z = Math.sin(time * 0.6 + key.order) * 0.05 + (1 - landed) * 1.5;
        }
      }
    },
  };
}
