import { Group, Mesh, SphereGeometry, TorusGeometry } from "three";
import { type Kit, settle, spring } from "../../kit";
import type { Built } from "../../stage";
import { build as network } from "../network";

/*
 * What each module teaches, as one object: the 3D twins of the small ModuleGlyph diagrams.
 */

/** AI, and the fields nested inside it: machine learning, deep learning, then the LLM. */
export function rings(kit: Kit): Built {
  const root = new Group();
  const hoops = [1.45, 1.08, 0.72].map((radius, index) => {
    const hoop = new Mesh(
      new TorusGeometry(radius, 0.055, 20, 120),
      index === 2 ? kit.gold() : kit.graphite(),
    );
    hoop.castShadow = true;
    root.add(hoop);
    return hoop;
  });
  const core = new Mesh(new SphereGeometry(0.32, 48, 32), kit.lit(kit.palette.dark ? 0.9 : 0.35));
  root.add(core);
  return {
    root,
    size: { width: 3.3, height: 3.2 },
    tilt: 0.12,
    sway: 0.6,
    update({ age, time }) {
      hoops.forEach((hoop, index) => {
        const open = settle((age - index * 0.12) / 1.4);
        const speed = [0.22, -0.34, 0.5][index]!;
        hoop.rotation.set(
          open * (1.1 + index * 0.5) + time * speed,
          open * (0.4 + index * 0.7) + time * speed * 0.6,
          0,
        );
      });
      core.scale.setScalar(Math.max(0.001, spring((age - 0.4) / 0.7)));
    },
  };
}

/** The chances for the next word: one clear favourite and a tail. */
export function bars(kit: Kit): Built {
  const root = new Group();
  const heights = [2.3, 0.95, 0.7, 0.42, 0.26];
  const columns = heights.map((height, index) => {
    const column = kit.box(0.5, height, 0.5, index === 0 ? kit.gold() : kit.graphite(), 0.06);
    column.geometry.translate(0, height / 2, 0);
    column.position.set((index - 2) * 0.66, -1.15, 0);
    root.add(column);
    return column;
  });
  const base = kit.box(3.7, 0.1, 1.1, kit.graphite(), 0.04);
  base.position.y = -1.21;
  root.add(base);
  return {
    root,
    size: { width: 4, height: 3 },
    ground: -1.27,
    tilt: 0.2,
    turn: -0.4,
    sway: 0.45,
    update({ age, time }) {
      columns.forEach((column, index) => {
        const grown = settle((age - 0.1 - index * 0.1) / 0.8);
        column.scale.y = Math.max(0.001, grown * (1 + Math.sin(time * 0.9 + index * 1.4) * 0.05));
      });
    },
  };
}

/** A small neural network, with signals passing through it. */
export function layers(kit: Kit): Built {
  const node = { key: "", label: "", href: "", state: "out" as const };
  const built = network(kit, {
    layers: [3, 4, 2].map((count) => Array.from({ length: count }, () => node)),
  });
  return { ...built, targets: [] };
}

/** An agent's loop: think, act, look at the result, and round again. */
export function loop(kit: Kit): Built {
  const root = new Group();
  const radius = 1.2;
  const track = new Mesh(new TorusGeometry(radius, 0.05, 20, 140), kit.graphite());
  track.castShadow = true;
  root.add(track);
  const stops = [0, 1, 2].map((index) => {
    const angle = Math.PI / 2 - (index / 3) * Math.PI * 2;
    const stop = new Mesh(
      new SphereGeometry(0.3, 48, 32),
      index === 0 ? kit.gold() : kit.graphite(),
    );
    stop.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    stop.castShadow = true;
    root.add(stop);
    return stop;
  });
  const runners = Array.from({ length: 9 }, (_, index) => {
    const bead = new Mesh(new SphereGeometry(0.1 - index * 0.008, 16, 12), kit.lit(2));
    root.add(bead);
    return bead;
  });
  return {
    root,
    size: { width: 3.2, height: 3.2 },
    tilt: 0.08,
    turn: 0.5,
    sway: 0.55,
    update({ age, time }) {
      stops.forEach((stop, index) =>
        stop.scale.setScalar(Math.max(0.001, spring((age - 0.2 - index * 0.16) / 0.6))),
      );
      runners.forEach((bead, index) => {
        const angle = Math.PI / 2 - 0.5 - time * 1.1 + index * 0.075;
        bead.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        bead.visible = age > 0.9;
      });
      root.rotation.y = Math.sin(time * 0.3) * 0.2;
    },
  };
}

/** A prompt box, typed into. */
export function prompt(kit: Kit): Built {
  const root = new Group();
  const box = kit.box(3.3, 2, 0.24, kit.graphite(), 0.12);
  root.add(box);
  const lines = [2.3, 1.7, 1.05].map((width, index) => {
    const line = kit.box(width, 0.17, 0.1, kit.paper(kit.mix(kit.onMetal, kit.metal, 0.2)), 0.05);
    line.geometry.translate(width / 2, 0, 0);
    line.position.set(-1.3, 0.52 - index * 0.46, 0.14);
    root.add(line);
    return line;
  });
  const cursor = kit.box(0.09, 0.38, 0.12, kit.lit(1.6), 0.03);
  root.add(cursor);
  return {
    root,
    size: { width: 3.7, height: 2.7 },
    tilt: 0.1,
    turn: -0.45,
    sway: 0.5,
    update({ age, time }) {
      lines.forEach((line, index) => {
        line.scale.x = Math.max(0.001, settle((age - 0.3 - index * 0.4) / 0.5));
      });
      const row = age < 0.8 ? 0 : age < 1.2 ? 1 : 2;
      cursor.position.set(
        -1.3 + [2.3, 1.7, 1.05][row]! * lines[row]!.scale.x + 0.13,
        0.52 - row * 0.46,
        0.15,
      );
      cursor.visible = time === 0 || time % 1.2 < 0.75;
      root.position.y = Math.sin(time * 0.8) * 0.05;
    },
  };
}

/** A prompt's parts in order: instructions, the material, then the question. */
export function panes(kit: Kit): Built {
  const root = new Group();
  const sheets = [0, 1, 2, 3].map((index) => {
    const sheet = new Group();
    const last = index === 3;
    sheet.add(kit.box(2.3, 1.5, 0.07, last ? kit.gold() : kit.graphite(), 0.03));
    for (const [row, width] of [1.7, 1.2, 1.5].entries()) {
      const line = kit.box(
        width,
        0.1,
        0.03,
        last ? kit.paper(kit.palette.onAmber) : kit.paper(kit.mix(kit.onMetal, kit.metal, 0.35)),
        0.014,
      );
      line.position.set((width - 1.9) / 2, 0.36 - row * 0.34, 0.045);
      sheet.add(line);
    }
    root.add(sheet);
    return sheet;
  });
  return {
    root,
    size: { width: 3.8, height: 3.3, depth: 3 },
    tilt: 0.2,
    turn: -0.62,
    sway: 0.45,
    update({ age, time }) {
      const open = settle((age - 0.2) / 1.2);
      sheets.forEach((sheet, index) => {
        const place = index - 1.5;
        sheet.position.set(
          place * 0.3 * open,
          -place * 0.2 * open + Math.sin(time * 0.8 + index * 0.7) * 0.04,
          place * 0.66 * open,
        );
      });
    },
  };
}

/** Steps linked into one chain: each prompt hands on to the next. */
export function chain(kit: Kit): Built {
  const root = new Group();
  const links = [0, 1, 2, 3].map((index) => {
    const link = new Mesh(
      new TorusGeometry(0.52, 0.13, 24, 90),
      index === 3 ? kit.gold() : kit.graphite(),
    );
    link.castShadow = true;
    link.receiveShadow = true;
    const holder = new Group();
    holder.scale.set(1.25, 0.86, 1);
    holder.add(link);
    const turn = new Group();
    turn.rotation.x = index % 2 === 0 ? 0.35 : Math.PI / 2 + 0.35;
    turn.add(holder);
    root.add(turn);
    return turn;
  });
  return {
    root,
    size: { width: 4.7, height: 2.4 },
    tilt: 0.16,
    turn: -0.35,
    sway: 0.45,
    update({ age, time }) {
      links.forEach((link, index) => {
        const joined = settle((age - 0.1 - index * 0.15) / 0.7);
        link.position.set(
          (index - 1.5) * 0.92 + (1 - joined) * 3,
          Math.sin(time + index * 0.8) * 0.04,
          0,
        );
        link.visible = joined > 0;
      });
      root.rotation.x = Math.sin(time * 0.4) * 0.14;
    },
  };
}
