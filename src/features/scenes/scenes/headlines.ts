import { CylinderGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { follow, type Kit, setTarget, settle, wrapText } from "../kit";
import type { Built, Frame } from "../stage";
import type { SceneData, SceneStory } from "../types";

/*
 * /news: the latest headlines as cards on a turning ring, like a rack of front pages. It's
 * the same stories as the list below, and pressing one goes to it there.
 */

const CARD = { width: 2.05, height: 1.35 };
const TURN = 0.14; // radians a second

export function build(kit: Kit, { stories }: SceneData["headlines"]): Built {
  const root = new Group();
  const ring = new Group();
  root.add(ring);
  const count = stories.length;
  // Room for every card with a gap between, and never so tight that few cards look bunched.
  const radius = Math.max(1.9, (CARD.width * 1.16) / (2 * Math.tan(Math.PI / Math.max(3, count))));

  const cards = stories.map((story, index) => {
    const group = new Group();
    const angle = (index / count) * Math.PI * 2;
    const card = storyCard(kit, story);
    card.position.z = radius;
    const arm = new Group();
    arm.rotation.y = angle;
    group.add(card);
    arm.add(group);
    ring.add(arm);
    setTarget(card, { pick: story });
    return { card, group, index, out: 0 };
  });

  // The hub it turns on.
  const hub = new Mesh(
    new CylinderGeometry(radius * 0.72, radius * 0.78, 0.12, 72),
    kit.graphite(),
  );
  hub.position.y = -CARD.height / 2 - 0.16;
  hub.receiveShadow = true;
  const edge = new Mesh(
    new CylinderGeometry(radius * 0.785, radius * 0.785, 0.022, 72),
    kit.lit(kit.palette.dark ? 1.5 : 0.7),
  );
  edge.position.y = hub.position.y;
  root.add(hub, edge);

  return {
    root,
    size: { width: radius * 2 + 0.5, height: CARD.height + 1.6, depth: radius * 1.5 },
    ground: hub.position.y - 0.2,
    tilt: 0.24,
    sway: 0.3,
    targets: cards.map(({ card }) => card),
    update({ age, time, step, pointed }: Frame) {
      ring.rotation.y = -time * TURN - 0.12 + (1 - settle(age / 1.6)) * 1.6;
      for (const item of cards) {
        const risen = settle((age - 0.1 - item.index * 0.07) / 0.6);
        item.out = follow(item.out, pointed === item.card ? 1 : 0, step, 12);
        item.group.position.y = (1 - risen) * -1.4 + item.out * 0.12;
        item.card.position.z = radius + item.out * 0.25;
        item.card.visible = risen > 0;
      }
    },
  };
}

function storyCard(kit: Kit, story: SceneStory) {
  const { palette } = kit;
  const map = kit.texture(CARD.width, CARD.height, (context, width, height) => {
    context.fillStyle = palette.dark ? palette.raised : palette.bg;
    context.fillRect(0, 0, width, height);
    context.fillStyle = palette.amber;
    context.fillRect(0, 0, width, 5);
    context.textBaseline = "alphabetic";
    context.font = `600 11px ${palette.display}, sans-serif`;
    context.fillStyle = palette.dark ? palette.amber : palette.text;
    context.fillText(story.topic, 14, 28);
    context.font = `700 16px ${palette.display}, sans-serif`;
    context.fillStyle = palette.text;
    const lines = wrapText((text) => context.measureText(text).width, story.label, width - 28, 4);
    lines.forEach((line, index) => context.fillText(line, 14, 50 + index * 20));
    context.font = `400 11px ${palette.body}, sans-serif`;
    context.fillStyle = palette.muted;
    context.fillText(story.source, 14, height - 12, width - 28);
  });
  const face = new MeshStandardMaterial({
    map,
    roughness: 0.62,
    emissiveMap: map,
    emissive: "white",
    emissiveIntensity: palette.dark ? 0.5 : 0.12,
  });
  const side = kit.graphite();
  const card = kit.box(CARD.width, CARD.height, 0.05, side, 0.024);
  // The printed face floats a hair above the card, front and back.
  for (const back of [false, true]) {
    const sheet = kit.box(
      CARD.width - 0.03,
      CARD.height - 0.03,
      0.004,
      [side, side, side, side, face, side],
      0.002,
    );
    sheet.position.z = back ? -0.026 : 0.026;
    sheet.rotation.y = back ? Math.PI : 0;
    sheet.castShadow = false;
    card.add(sheet);
  }
  return card;
}
