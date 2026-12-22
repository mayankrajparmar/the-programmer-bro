import {
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  type MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { follow, type Kit, setTarget, settle, spring } from "../kit";
import type { Built, Frame } from "../stage";
import type { SceneData, SceneLesson } from "../types";

/*
 * A track as a neural network: a layer for each module, a neuron for each lesson, every one
 * wired to the whole next layer. A wave of activity crosses it from the first module to the
 * last, the way a signal passes through a real network, lighting the neurons it reaches.
 */

const LAYER_GAP = 1.95;
const RADIUS = 0.33;
const WAVE = 4.2; // seconds between waves
const CROSSING = 0.62; // seconds from one layer to the next

interface Neuron {
  group: Group;
  material: MeshPhysicalMaterial | MeshStandardMaterial;
  rest: number;
  layer: number;
  order: number;
  size: number;
}

const UP = new Vector3(0, 1, 0);

/** Where a layer's neurons sit: on a ring facing the next layer, so depth shows as it turns. */
function ring(count: number): [y: number, z: number][] {
  if (count === 1) return [[0, 0]];
  const radius = count === 2 ? 0.75 : 0.82 + count * 0.1;
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 2 + (index / count) * Math.PI * 2;
    return [Math.sin(angle) * radius, Math.cos(angle) * radius];
  });
}

export function build(kit: Kit, { layers }: SceneData["network"]): Built {
  const root = new Group();
  const neurons: Neuron[] = [];
  const targets: Group[] = [];
  const spots = layers.map((lessons, layer) =>
    ring(lessons.length).map(
      ([y, z]) => new Vector3((layer - (layers.length - 1) / 2) * LAYER_GAP, y, z),
    ),
  );

  let order = 0;
  layers.forEach((lessons, layer) => {
    lessons.forEach((lesson, index) => {
      const { group, material, rest } = neuron(kit, lesson);
      group.position.copy(spots[layer]![index]!);
      root.add(group);
      neurons.push({ group, material, rest, layer, order, size: 0 });
      targets.push(setTarget(group, { pick: lesson }));
      order += 1;
    });
  });

  // The wires, one mesh for all of them.
  const wires = spots
    .slice(0, -1)
    .flatMap((from, layer) => from.flatMap((a) => spots[layer + 1]!.map((b) => ({ a, b, layer }))));
  const wire = new InstancedMesh(
    new CylinderGeometry(0.011, 0.011, 1, 6),
    new MeshStandardMaterial({
      color: kit.palette.strong,
      roughness: 0.5,
      metalness: 0.4,
    }),
    Math.max(1, wires.length),
  );
  const place = new Object3D();
  const between = new Vector3();
  /** Lays a wire, `grown` of the way from its first neuron to its second. */
  const lay = ({ a, b }: (typeof wires)[number], index: number, grown: number) => {
    between.subVectors(b, a).multiplyScalar(Math.max(0.001, grown));
    place.position.copy(a).addScaledVector(between, 0.5);
    place.quaternion.copy(new Quaternion().setFromUnitVectors(UP, between.clone().normalize()));
    place.scale.set(1, between.length(), 1);
    place.updateMatrix();
    wire.setMatrixAt(index, place.matrix);
  };
  let laid = false;
  wire.count = wires.length;
  wire.frustumCulled = false;
  root.add(wire);

  // The signals: a bright bead for every wire, seen only while its layer is firing.
  const beads = new InstancedMesh(
    new SphereGeometry(0.045, 10, 8),
    kit.lit(2.4),
    Math.max(1, wires.length),
  );
  beads.count = wires.length;
  beads.frustumCulled = false;
  root.add(beads);

  const tallest = Math.max(...layers.map((lessons) => 0.82 + lessons.length * 0.1)) + RADIUS;
  return {
    root,
    size: { width: (layers.length - 1) * LAYER_GAP + 1.3, height: tallest * 2 + 0.3, depth: 1.2 },
    tilt: 0.1,
    turn: 0.5,
    sway: 0.5,
    targets,
    update({ age, time, step, pointed }: Frame) {
      root.rotation.y = Math.sin(time * 0.22) * 0.16;
      const wave = (time % WAVE) / CROSSING; // in layers: 1.5 is halfway from the second to the third
      wires.forEach(({ a, b, layer }, index) => {
        const along = wave - layer;
        const seen = time > 0 && along > 0 && along < 1;
        place.position.lerpVectors(a, b, Math.min(1, Math.max(0, along)));
        place.quaternion.identity();
        place.scale.setScalar(seen ? Math.sin(along * Math.PI) ** 0.4 : 0);
        place.updateMatrix();
        beads.setMatrixAt(index, place.matrix);
      });
      beads.instanceMatrix.needsUpdate = true;

      for (const item of neurons) {
        const grown = spring((age - 0.15 - item.layer * 0.18 - item.order * 0.02) / 0.6);
        const since = wave - item.layer;
        const flare = time > 0 && since > -0.05 ? Math.exp(-Math.max(0, since) * 2.2) : 0;
        item.size = follow(item.size, pointed === item.group ? 0.35 : 0, step, 12);
        item.group.scale.setScalar(Math.max(0.001, grown * (1 + item.size + flare * 0.1)));
        item.material.emissiveIntensity = item.rest + flare * 0.9 + item.size * 1.5;
      }
      if (laid) return;
      const grown = (layer: number) => settle((age - 0.4 - layer * 0.25) / 0.7);
      wires.forEach((item, index) => lay(item, index, grown(item.layer)));
      wire.instanceMatrix.needsUpdate = true;
      laid = grown(layers.length) >= 1;
    },
  };
}

function neuron(kit: Kit, lesson: SceneLesson) {
  const group = new Group();
  const planned = lesson.state === "planned";
  const done = lesson.state === "done";
  const material = planned ? kit.ghost() : done ? kit.gold() : kit.graphite();
  material.emissive = new Color(kit.palette.amber);
  const rest = done ? 0.35 : 0;
  material.emissiveIntensity = rest;
  const ball = new Mesh(new SphereGeometry(RADIUS, 40, 28), material);
  ball.castShadow = !planned;
  group.add(ball);
  if (!planned) {
    // A lit band, like a cell's nucleus showing: thicker for the lesson that's up next.
    const next = lesson.state === "next";
    const band = new Mesh(
      new TorusGeometry(RADIUS + (next ? 0.12 : 0.004), next ? 0.028 : 0.014, 10, 56),
      kit.lit(kit.palette.dark ? 1.5 : 0.7),
    );
    band.rotation.set(Math.PI / 2.6, 0.35, 0);
    if (!done || next) group.add(band);
  }
  return { group, material, rest };
}
