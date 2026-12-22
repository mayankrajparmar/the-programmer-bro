import {
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { type Kit, settle, spring } from "../../kit";
import type { Built } from "../../stage";

/* An object for each of the site's own pages. */

/** Contact: a folded paper plane, looping round with a dotted trail. */
export function plane(kit: Kit): Built {
  const root = new Group();
  // Folded from flat triangles: two wings and the keel between them.
  const nose = [0, 0, 1.25];
  const tail = { left: [-0.95, 0.2, -0.85], right: [0.95, 0.2, -0.85] };
  const fold = { left: [-0.13, 0.12, -0.85], right: [0.13, 0.12, -0.85] };
  const keel = [0, -0.42, -0.72];
  const faces = [
    [nose, fold.left, tail.left],
    [nose, tail.right, fold.right],
    [nose, keel, fold.left],
    [nose, fold.right, keel],
  ];
  const craft = new Group();
  faces.forEach((points, index) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points.flat(), 3));
    geometry.computeVertexNormals();
    const material =
      index < 2 ? kit.gold() : kit.paper(kit.mix(kit.palette.amber, kit.palette.onAmber, 0.3));
    material.side = DoubleSide;
    material.flatShading = true;
    const face = new Mesh(geometry, material);
    face.castShadow = true;
    craft.add(face);
  });
  root.add(craft);

  const path = new CatmullRomCurve3(
    [
      [-1.9, -0.5, 0.2],
      [-0.9, 0.5, 0.8],
      [0.6, 0.75, 0.5],
      [1.7, 0.1, -0.4],
      [0.7, -0.75, -0.9],
      [-1, -0.8, -0.6],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
    true,
  );
  const dots = Array.from({ length: 16 }, (_, index) => {
    const dot = new Mesh(new SphereGeometry(0.05 * (1 - index / 20), 12, 10), kit.lit(1.2));
    root.add(dot);
    return dot;
  });
  const ahead = new Vector3();
  return {
    root,
    size: { width: 5.4, height: 3.2 },
    ground: -1.7,
    tilt: 0.18,
    sway: 0.35,
    update({ age, time }) {
      const at = (0.3 + time * 0.055 - (1 - settle(age / 1.8)) * 0.35 + 1) % 1;
      path.getPointAt(at, craft.position);
      path.getPointAt((at + 0.03) % 1, ahead);
      craft.lookAt(root.localToWorld(ahead));
      craft.rotateZ(Math.sin(at * Math.PI * 2) * 0.45);
      dots.forEach((dot, index) =>
        path.getPointAt((at - 0.085 - index * 0.022 + 1) % 1, dot.position),
      );
    },
  };
}

/** Privacy: a padlock that snaps shut. */
export function padlock(kit: Kit): Built {
  const root = new Group();
  const body = kit.box(2, 1.6, 0.8, kit.gold(), 0.2);
  body.position.y = -0.5;
  const steel = new MeshPhysicalMaterial({
    color: kit.mix(kit.palette.strong, kit.palette.text, kit.palette.dark ? 0.6 : 0),
    metalness: 0.95,
    roughness: 0.22,
  });
  const curve = new CatmullRomCurve3(
    [
      [-0.62, -0.6],
      [-0.62, 0.35],
      [-0.44, 0.85],
      [0, 1.06],
      [0.44, 0.85],
      [0.62, 0.35],
      [0.62, -0.05],
    ].map(([x, y]) => new Vector3(x, y, 0)),
  );
  const shackle = new Mesh(new TubeGeometry(curve, 80, 0.15, 20), steel);
  shackle.castShadow = true;
  // It turns on its long leg, so the pivot sits there.
  const hinge = new Group();
  hinge.position.x = -0.62;
  shackle.position.x = 0.62;
  hinge.add(shackle);
  const dark = kit.paper(kit.palette.onAmber);
  const hole = new Mesh(new CylinderGeometry(0.17, 0.17, 0.05, 40), dark);
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, -0.38, 0.39);
  const slot = kit.box(0.13, 0.46, 0.05, dark, 0.02);
  slot.position.set(0, -0.62, 0.39);
  root.add(body, hinge, hole, slot);
  return {
    root,
    size: { width: 3.2, height: 3.1 },
    ground: -1.32,
    tilt: 0.14,
    turn: -0.45,
    sway: 0.55,
    update({ age, time }) {
      const shut = spring((age - 0.7) / 0.6);
      hinge.position.y = 0.42 * (1 - shut) + 0.28;
      hinge.rotation.y = (1 - settle((age - 0.3) / 0.6)) * -0.9;
      root.rotation.y = Math.sin(time * 0.35) * 0.22;
    },
  };
}

function sheet(kit: Kit, rows: number[]) {
  const page = new Group();
  page.add(kit.box(2, 2.6, 0.05, kit.paper(), 0.02));
  const ink = kit.paper(kit.mix(kit.palette.muted, kit.palette.onAmber, 0.3));
  rows.forEach((width, index) => {
    const line = kit.box(width, 0.09, 0.02, ink, 0.009);
    line.position.set((width - 1.5) / 2, 0.92 - index * 0.29, 0.03);
    line.castShadow = false;
    page.add(line);
  });
  return page;
}

/** Terms: a page of plain writing, and the pen that signs it. */
export function contract(kit: Kit): Built {
  const root = new Group();
  const back = sheet(kit, []);
  back.rotation.z = 0.12;
  back.position.set(0.1, 0, -0.12);
  const front = sheet(kit, [1.5, 1.2, 1.4, 0.9, 1.3]);
  root.add(back, front);

  const curve = new CatmullRomCurve3(
    [
      [-0.65, -0.86],
      [-0.45, -0.66],
      [-0.36, -0.98],
      [-0.12, -0.7],
      [-0.02, -0.96],
      [0.18, -0.78],
      [0.6, -0.88],
    ].map(([x, y]) => new Vector3(x, y, 0.045)),
  );
  const segments = 90;
  const signature = new Mesh(new TubeGeometry(curve, segments, 0.025, 8), kit.lit(0.5));
  const whole = signature.geometry.index?.count ?? 0;
  root.add(signature);

  const pen = new Group();
  const barrel = new Mesh(new CapsuleGeometry(0.1, 1.5, 12, 32), kit.gold());
  barrel.position.y = 1.15;
  const nib = new Mesh(new CylinderGeometry(0.09, 0.012, 0.3, 32), kit.graphite());
  nib.position.y = 0.15;
  for (const part of [barrel, nib]) part.castShadow = true;
  pen.add(barrel, nib);
  pen.rotation.set(0.75, 0, -0.55);
  root.add(pen);
  return {
    root,
    size: { width: 3.6, height: 3.2 },
    tilt: 0.1,
    turn: -0.35,
    sway: 0.45,
    update({ age, time }) {
      const written = settle((age - 0.6) / 1.6);
      signature.geometry.setDrawRange(0, Math.floor((whole / 3) * written) * 3);
      curve.getPointAt(written, pen.position);
      pen.position.z += 0.02 + (written >= 1 ? 0.06 + Math.sin(time) * 0.03 : 0);
      root.rotation.z = Math.sin(time * 0.5) * 0.015;
    },
  };
}

/** AI-content disclaimer: a page a person has read through, and the glass they read it with. */
export function checked(kit: Kit): Built {
  const root = new Group();
  const page = sheet(kit, [1.5, 1.2, 1.4, 0.9, 1.3, 1.1, 1.45]);
  root.add(page);
  const glass = new Group();
  const frame = new Mesh(new TorusGeometry(0.56, 0.08, 20, 80), kit.gold());
  const lens = new Mesh(
    new CylinderGeometry(0.54, 0.54, 0.05, 64),
    new MeshPhysicalMaterial({
      color: "white",
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1,
    }),
  );
  lens.rotation.x = Math.PI / 2;
  const handle = new Mesh(new CapsuleGeometry(0.1, 0.9, 12, 32), kit.graphite());
  handle.position.set(0.76, -0.76, 0);
  handle.rotation.z = Math.PI / 4;
  for (const part of [frame, handle]) part.castShadow = true;
  glass.add(frame, lens, handle);
  root.add(glass);
  return {
    root,
    size: { width: 3.6, height: 3.2 },
    tilt: 0.1,
    turn: -0.35,
    sway: 0.45,
    update({ age, time }) {
      // Along each line and down to the next, the way a careful reader goes.
      const arrive = settle(age / 1.2);
      const read = time * 0.35;
      glass.position.set(
        0.15 + Math.sin(read * 2) * 0.45 + (1 - arrive) * 2,
        0.35 + Math.cos(read) * 0.6 - 0.4,
        0.45,
      );
    },
  };
}
