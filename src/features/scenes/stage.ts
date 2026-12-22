import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Raycaster,
  Scene,
  ShadowMaterial,
  Texture,
  Vector2,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createKit, follow, type Kit, readPalette, type Target } from "./kit";

/*
 * The stage a scene stands on: camera, studio lighting, soft shadow, and the loop that draws
 * it. It draws only while someone can see it: never off screen or in a hidden tab, and once
 * paused (or with reduced motion) only when the visitor turns or points at something.
 */

export interface Frame {
  /** Seconds since the scene appeared, for its entrance. Past the end with reduced motion. */
  age: number;
  /** Seconds of playing time, for whatever moves by itself. Stops while paused. */
  time: number;
  /** Seconds since the last frame. */
  step: number;
  /** What the visitor is pointing at. */
  pointed: Object3D | null;
}

export interface Built {
  root: Group;
  /** The room it needs, in scene units; the camera backs off until this fits. */
  size: { width: number; height: number; depth?: number };
  /** Where the ground is, for the shadow. Leave out for something that floats free. */
  ground?: number;
  /** How far the camera looks down on it, in radians. */
  tilt?: number;
  /** Where it faces to start with, and how far dragging or the pointer may turn it. */
  turn?: number;
  sway?: number;
  /** Objects that answer to the pointer (each marked with setTarget). */
  targets?: Object3D[];
  update?: (frame: Frame) => void;
}

export type Builder<Data> = (kit: Kit, data: Data) => Built;

export interface StageOptions {
  onPoint: (target: Target | null, at: { x: number; y: number; right: boolean }) => void;
  onPick: (target: Target) => void;
}

const FIELD = 28; // degrees, a long lens: little distortion, like product photography
const FINISHED = 60; // an age past every entrance

export function startStage<Data>(
  host: HTMLElement,
  build: Builder<Data>,
  data: Data,
  options: StageOptions,
) {
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full touch-pan-y select-none";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  host.prepend(canvas);

  const kit = createKit(readPalette(host));
  const { palette } = kit;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  // Neutral keeps a colour's hue however bright it gets, so the brand's amber stays amber.
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = palette.dark ? 1 : 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = palette.dark ? 0.42 : 0.55;

  const built = build(kit, data);
  const { width: wide, height: high } = built.size;
  const reach = Math.max(wide, high);

  const key = new DirectionalLight(
    new Color(palette.dark ? "white" : "white"),
    palette.dark ? 2.6 : 2.2,
  );
  key.position.set(-reach * 0.6, reach * 1.1, reach * 0.9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: 0.1,
    far: reach * 4,
  });
  const rim = new PointLight(
    palette.amber,
    palette.dark ? reach * reach * 3 : reach * reach,
    reach * 5,
  );
  rim.position.set(reach * 0.8, reach * 0.35, -reach * 0.5);
  scene.add(key, rim, new AmbientLight("white", palette.dark ? 0.12 : 0.3));

  const pivot = new Group();
  pivot.add(built.root);
  scene.add(pivot);
  if (built.ground !== undefined) {
    const floor = new Mesh(
      new PlaneGeometry(reach * 6, reach * 6),
      new ShadowMaterial({ opacity: palette.dark ? 0.5 : 0.16 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = built.ground;
    floor.receiveShadow = true;
    scene.add(floor);
  }

  const camera = new PerspectiveCamera(FIELD, 1, 0.1, 200);
  const tilt = built.tilt ?? 0.16;
  const swayLimit = built.sway ?? 0.35;

  let frame = 0;
  let last = 0;
  let age = 0;
  let time = 0;
  let onScreen = false;
  let playing = false;
  let still = true;
  let busyUntil = 0;
  let drag: { x: number; turn: number; moved: boolean } | null = null;
  let dragged = 0;
  let turn = built.turn ?? 0;
  let lean = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let pointed: Object3D | null = null;
  const pointer = new Vector2();
  const ray = new Raycaster();

  const draw = (now: number) => {
    frame = 0;
    const passed = last ? (now - last) / 1000 : 0;
    const step = Math.min(0.05, passed);
    last = now;
    // An entrance takes as long as it should even where frames are slow.
    age = still ? FINISHED : age + Math.min(0.3, passed);
    if (playing) time += step;

    const facing = (built.turn ?? 0) + dragged + goal.x * swayLimit;
    turn = still ? facing : follow(turn, facing, step, drag ? 18 : 5);
    lean = {
      x: 0,
      y: still ? 0 : follow(lean.y, goal.y * 0.08, step, 5),
    };
    pivot.rotation.y = turn;
    pivot.rotation.x = lean.y;
    built.update?.({ age, time, step: still ? 1 : step, pointed });
    renderer.render(scene, camera);

    if (playing || now < busyUntil || (!still && age < 3.5)) request();
    else last = 0;
  };

  function request() {
    if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(draw);
  }
  /** Something changed: draw until it has settled. */
  const wake = () => {
    busyUntil = performance.now() + (still ? 0 : 1400);
    request();
  };

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const half = Math.tan((FIELD * Math.PI) / 360);
    const distance =
      Math.max(high / 2 / half, wide / 2 / half / camera.aspect) * 1.04 +
      (built.size.depth ?? wide * 0.25) / 2;
    camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // Redraw at once: resizing clears the canvas, and a wait would show as a flash.
    if (onScreen) {
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
  };

  const targetAt = (event: PointerEvent): Object3D | null => {
    const area = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - area.left) / area.width) * 2 - 1,
      1 - ((event.clientY - area.top) / area.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    let hit = ray.intersectObjects(built.targets ?? [], true)[0]?.object ?? null;
    while (hit && !hit.userData.target) hit = hit.parent;
    return hit;
  };
  const point = (next: Object3D | null, event?: PointerEvent) => {
    const area = canvas.getBoundingClientRect();
    if (next !== pointed) {
      pointed = next;
      canvas.style.cursor = next ? "pointer" : "grab";
    }
    options.onPoint((next?.userData.target as Target | undefined) ?? null, {
      x: event ? event.clientX - area.left : 0,
      y: event ? event.clientY - area.top : 0,
      right: event ? event.clientX - area.left > area.width / 2 : false,
    });
  };

  const onMove = (event: PointerEvent) => {
    if (drag) {
      const across = event.clientX - drag.x;
      if (Math.abs(across) > 6) drag.moved = true;
      if (drag.moved) {
        dragged = drag.turn + across / 160;
        point(null);
      }
    } else if (event.pointerType !== "touch") {
      const area = canvas.getBoundingClientRect();
      goal.x = ((event.clientX - area.left) / area.width) * 2 - 1;
      goal.y = ((event.clientY - area.top) / area.height) * 2 - 1;
      point(targetAt(event), event);
    }
    wake();
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    drag = { x: event.clientX, turn: dragged, moved: false };
    canvas.setPointerCapture(event.pointerId);
  };
  const onUp = (event: PointerEvent) => {
    const hit = drag && !drag.moved ? targetAt(event) : null;
    drag = null;
    const target = hit?.userData.target as Target | undefined;
    if (target) {
      target.press?.();
      options.onPick(target);
    }
    wake();
  };
  const onCancel = () => {
    drag = null;
  };
  const onLeave = () => {
    goal.x = 0;
    goal.y = 0;
    if (!drag) point(null);
    wake();
  };

  const sizes = new ResizeObserver(resize);
  const views = new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting);
    last = 0;
    request();
  });
  sizes.observe(host);
  views.observe(host);
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", wake);

  return {
    setPlaying(value: boolean, reduced: boolean) {
      playing = value;
      still = reduced;
      wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      onScreen = false;
      sizes.disconnect();
      views.disconnect();
      document.removeEventListener("visibilitychange", wake);
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) {
          for (const value of Object.values(material)) {
            if (value instanceof Texture && value !== environment.texture) value.dispose();
          }
          material.dispose();
        }
      });
      room.dispose();
      environment.dispose();
      generator.dispose();
      renderer.dispose();
      // Browsers allow only a handful of live contexts: hand this one back now.
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
