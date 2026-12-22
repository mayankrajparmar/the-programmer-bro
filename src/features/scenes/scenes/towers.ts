import { Group, type Mesh, MeshBasicMaterial, Mesh as ThreeMesh, PlaneGeometry } from "three";
import { follow, type Kit, setTarget, settle } from "../kit";
import type { Built, Frame } from "../stage";
import type { SceneData, SceneLesson } from "../types";

/*
 * /learn: a tower for each track, built up a slab at a time, one slab for each lesson and a
 * gap between modules. Lessons that are out have a lit edge, finished ones are solid amber,
 * and ones still being written are clear.
 */

const SLAB = { width: 1.7, height: 0.17, depth: 1.7 };
const STEP = 0.225;
const MODULE_GAP = 0.15;
const TWIST = 0.085; // radians each slab turns past the one below
const APART = 3.3;

interface Slab {
  group: Group;
  rest: number;
  order: number;
  out: number;
}

export function build(kit: Kit, { tracks }: SceneData["towers"]): Built {
  const root = new Group();
  const slabs: Slab[] = [];
  const targets: Group[] = [];
  const spins: Group[] = [];

  const heightOf = (modules: SceneLesson[][]) =>
    modules.flat().length * STEP + Math.max(0, modules.length - 1) * MODULE_GAP;
  const tallest = Math.max(...tracks.map((track) => heightOf(track.modules)), 1);
  const floor = -tallest / 2 + 0.22;

  tracks.forEach((track, position) => {
    const tower = new Group();
    tower.position.x = (position - (tracks.length - 1) / 2) * APART;
    root.add(tower);

    // The plinth carries the track's name; it stays facing front while the tower turns.
    const plinth = kit.box(2.6, 0.36, 2.2, kit.graphite(), 0.07);
    plinth.position.y = floor - 0.2;
    const name = new ThreeMesh(
      new PlaneGeometry(2.5, 0.3),
      new MeshBasicMaterial({
        transparent: true,
        toneMapped: false,
        map: kit.texture(2.5, 0.3, (context, width, height) => {
          context.font = `700 19px ${kit.palette.display}, sans-serif`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillStyle = kit.onMetal;
          context.fillText(track.title, width / 2, height / 2 + 1, width - 10);
        }),
      }),
    );
    name.position.set(0, floor - 0.2, 1.105);
    tower.add(plinth, name);

    const spin = new Group();
    spins.push(spin);
    tower.add(spin);

    let y = floor + SLAB.height / 2 + 0.02;
    let order = 0;
    for (const lessons of track.modules) {
      for (const lesson of lessons) {
        const group = new Group();
        group.position.y = y;
        group.rotation.y = order * TWIST;
        group.add(...slabParts(kit, lesson));
        spin.add(group);
        slabs.push({ group, rest: y, order: order + position * 2, out: 0 });
        targets.push(setTarget(group, { pick: lesson }));
        y += STEP;
        order += 1;
      }
      y += MODULE_GAP;
    }
  });

  return {
    root,
    size: { width: tracks.length * APART + 0.2, height: tallest + 1.4, depth: 2.6 },
    ground: floor - 0.38,
    tilt: 0.24,
    turn: -0.22,
    sway: 0.25,
    targets,
    update({ age, time, step, pointed }: Frame) {
      spins.forEach((spin, index) => {
        spin.rotation.y = 0.5 + time * 0.12 * (index % 2 === 0 ? 1 : -1);
      });
      for (const slab of slabs) {
        // Each slab drops into place just after the one below it.
        const landed = settle((age - 0.1 - slab.order * 0.05) / 0.55);
        slab.group.position.y = slab.rest + (1 - landed) * 1.6;
        slab.group.visible = landed > 0;
        slab.out = follow(slab.out, pointed === slab.group ? 1 : 0, step, 12);
        const size = 1 + slab.out * 0.16;
        slab.group.scale.set(size, 1, size);
      }
    },
  };
}

function slabParts(kit: Kit, lesson: SceneLesson): Mesh[] {
  const { width, height, depth } = SLAB;
  if (lesson.state === "planned") {
    const slab = kit.box(width, height, depth, kit.ghost(), 0.04);
    slab.castShadow = false;
    return [slab];
  }
  if (lesson.state === "done") return [kit.box(width, height, depth, kit.gold(), 0.04)];
  // A dark slab with a lit seam all the way round its middle.
  const slab = kit.box(width, height, depth, kit.graphite(), 0.04);
  const seam = kit.box(
    width + 0.012,
    lesson.state === "next" ? 0.075 : 0.028,
    depth + 0.012,
    kit.lit(kit.palette.dark ? 1.5 : 0.7),
    0.012,
  );
  seam.castShadow = false;
  return [slab, seam];
}
