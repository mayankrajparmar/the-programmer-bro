import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { follow, type Kit, setTarget, settle, wrapText } from "../kit";
import type { Built, Frame } from "../stage";
import type { SceneBook, SceneData } from "../types";

/*
 * /resources: the whole list on a shelf. Books are thick, papers thin and pale, video courses
 * are cases with a play mark, courses are boxed sets and tools are blocks. Pointing at one
 * slides it out; pressing it goes to its card below.
 */

const DEPTH = 1.05;
const SHELF_GAP = 0.42;
const SIZES: Record<SceneBook["kind"], { width: number; height: number }> = {
  Course: { width: 0.62, height: 1.62 },
  "Video course": { width: 0.5, height: 1.42 },
  Paper: { width: 0.4, height: 1.5 },
  Tool: { width: 0.66, height: 1.16 },
  Book: { width: 0.7, height: 1.74 },
};
const TALLEST = 1.74;

export function build(kit: Kit, { shelves }: SceneData["bookshelf"]): Built {
  const root = new Group();
  const items: { book: Group; order: number; out: number }[] = [];
  const widthOf = (books: SceneBook[]) =>
    books.reduce((sum, book) => sum + SIZES[book.kind].width + 0.045, 0);
  const width = Math.max(...shelves.map(widthOf)) + 0.3;
  const pitch = TALLEST + SHELF_GAP;
  const height = shelves.length * pitch;

  const metal = kit.graphite();
  const board = (y: number) => {
    const plank = kit.box(width + 0.24, 0.1, DEPTH + 0.2, metal, 0.03);
    plank.position.y = y;
    // A strip of light under the front edge, onto the shelf below.
    const strip = new Mesh(
      new BoxGeometry(width, 0.018, 0.03),
      kit.lit(kit.palette.dark ? 1.8 : 0.8),
    );
    strip.position.set(0, y - 0.055, DEPTH / 2 + 0.03);
    root.add(plank, strip);
  };
  for (const side of [-1, 1]) {
    const post = kit.box(0.1, height + 0.1, DEPTH + 0.2, metal, 0.03);
    post.position.x = side * (width / 2 + 0.12);
    root.add(post);
  }

  let order = 0;
  board(height / 2);
  shelves.forEach((books, row) => {
    const y = height / 2 - (row + 1) * pitch;
    board(y);
    let x = -widthOf(books) / 2;
    books.forEach((item, index) => {
      const size = SIZES[item.kind];
      const book = bookFor(kit, item, index + row);
      book.position.set(x + size.width / 2, y + 0.05 + size.height / 2, 0);
      x += size.width + 0.045;
      root.add(book);
      items.push({ book, order, out: 0 });
      setTarget(book, { pick: item });
      order += 1;
    });
  });

  return {
    root,
    size: { width: width + 0.8, height: height + 0.5, depth: 2.4 },
    tilt: 0.06,
    turn: -0.32,
    sway: 0.3,
    targets: items.map(({ book }) => book),
    update({ age, step, pointed }: Frame) {
      for (const item of items) {
        const slid = settle((age - 0.1 - item.order * 0.045) / 0.6);
        item.out = follow(item.out, pointed === item.book ? 1 : 0, step, 10);
        item.book.position.z = (1 - slid) * 2.4 + item.out * 0.5;
        item.book.visible = slid > 0;
      }
    },
  };
}

function bookFor(kit: Kit, item: SceneBook, seed: number): Group {
  const { palette, mix } = kit;
  const { width, height } = SIZES[item.kind];
  const covers = [
    { back: palette.amber, ink: palette.onAmber },
    { back: mix(palette.amber, palette.onAmber, 0.62), ink: kit.onMetal },
    { back: palette.dark ? mix(palette.raised, palette.strong, 0.5) : kit.metal, ink: kit.onMetal },
  ];
  const plain = { back: palette.dark ? palette.text : palette.surface, ink: palette.onAmber };
  const { back, ink } = item.kind === "Paper" ? plain : covers[seed % covers.length]!;

  const group = new Group();
  group.add(kit.box(width, height, DEPTH, kit.paper(back), item.kind === "Tool" ? 0.06 : 0.025));

  // The spine: the title running up it, and a mark for the kind of thing it is.
  const spine = new Mesh(
    new PlaneGeometry(width - 0.03, height - 0.06),
    new MeshBasicMaterial({
      transparent: true,
      toneMapped: false,
      map: kit.texture(
        width - 0.03,
        height - 0.06,
        (context, across, up) => {
          context.fillStyle = ink;
          context.strokeStyle = ink;
          mark(context, item.kind, across / 2, up - 17);
          context.translate(across / 2, (up - 34) / 2);
          context.rotate(Math.PI / 2);
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.font = `700 12px ${palette.display}, sans-serif`;
          const rows = wrapText(
            (text) => context.measureText(text).width,
            item.label,
            up - 46,
            Math.floor((across - 8) / 14),
          );
          rows.forEach((row, index) =>
            context.fillText(row, 0, ((rows.length - 1) / 2 - index) * -14, up - 40),
          );
        },
        3,
      ),
    }),
  );
  spine.position.z = DEPTH / 2 + 0.003;
  group.add(spine);
  return group;
}

/** A small mark at the foot of the spine: play for a video, a square for a tool, a rule for the rest. */
function mark(context: CanvasRenderingContext2D, kind: SceneBook["kind"], x: number, y: number) {
  context.beginPath();
  if (kind === "Video course") {
    context.moveTo(x - 5, y - 6);
    context.lineTo(x + 7, y);
    context.lineTo(x - 5, y + 6);
    context.fill();
  } else if (kind === "Tool") {
    context.lineWidth = 2;
    context.strokeRect(x - 5, y - 5, 10, 10);
  } else {
    context.fillRect(x - 9, y - 1, 18, 2);
    if (kind === "Book") context.fillRect(x - 9, y + 4, 18, 2);
  }
}
