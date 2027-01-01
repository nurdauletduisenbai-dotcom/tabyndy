/** Draws a 4:5 picture of the gift to send to family: photo, name plate, price and term. */

const WIDTH = 1080;
const HEIGHT = 1350;
const LEFT = 72;
const RIGHT = WIDTH - LEFT;
const PHOTO = { x: LEFT, y: 150, width: RIGHT - LEFT, height: 760, radius: 28 };
const COLORS = {
  paper: "#eceef0",
  plaster: "#dee1e4",
  line: "#cdd1d5",
  ink: "#14171a",
  muted: "#565b61",
  route: "#e5600f",
};
const WORDMARK = "/sites/tabyldy/brand/wordmark.svg";
const WORDMARK_WIDTH = 248;
const DOWNLOAD_NAME = "tabyldy-podarok.png";
const MESSAGE = "Как вам? Хочу подарить.";

export interface SharedGift {
  image: string;
  number: string;
  product: string;
  /** Set on the gift itself; empty when not typed yet. */
  name: string;
  price: string;
  ready: string;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

/** Browsers draw an SVG on a canvas only when it has a size of its own. */
async function loadWordmark() {
  const svg = await fetch(WORDMARK).then((response) => response.text());
  const [, width, height] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) ?? [];
  const drawnHeight = Math.round(WORDMARK_WIDTH * (width ? Number(height) / Number(width) : 0.2));
  const sized = svg.replace("<svg ", `<svg width="${WORDMARK_WIDTH}" height="${drawnHeight}" `);
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  try {
    return { image: await loadImage(url), height: drawnHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Breaks the product name into at most two lines. */
function wrap(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (context.measureText(longer).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= 2) return lines;
  return [lines[0], `${lines[1].replace(/[\s,.:;]+\S*$/, "")}…`];
}

function drawPhoto(context: CanvasRenderingContext2D, photo: HTMLImageElement) {
  const { x, y, width, height, radius } = PHOTO;
  const ratio = photo.naturalWidth / photo.naturalHeight;
  const wide = ratio > width / height;
  const drawnWidth = wide ? height * ratio : width;
  const drawnHeight = wide ? height : width / ratio;
  context.save();
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = COLORS.plaster;
  context.fill();
  context.clip();
  context.drawImage(
    photo,
    x + (width - drawnWidth) / 2,
    y + (height - drawnHeight) / 2,
    drawnWidth,
    drawnHeight,
  );
  context.restore();
}

function drawNamePlate(context: CanvasRenderingContext2D, name: string, font: string) {
  context.font = `600 44px ${font}`;
  const { width } = context.measureText(name);
  context.beginPath();
  context.roundRect(104, 790, width + 112, 88, 14);
  context.fillStyle = COLORS.paper;
  context.fill();
  context.strokeStyle = COLORS.line;
  context.lineWidth = 2;
  context.stroke();
  context.beginPath();
  context.arc(140, 834, 9, 0, 2 * Math.PI);
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 3;
  context.stroke();
  context.fillStyle = COLORS.ink;
  context.fillText(name, 176, 849);
}

export async function drawGift(gift: SharedGift): Promise<Blob> {
  const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  await document.fonts?.ready;
  await Promise.all(
    ["700 64px", "600 40px", "500 34px", "400 30px"].map((style) =>
      document.fonts?.load(`${style} ${font}`).catch(() => null),
    ),
  );
  const [photo, wordmark] = await Promise.all([loadImage(gift.image), loadWordmark().catch(() => null)]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.textBaseline = "alphabetic";
  context.fillStyle = COLORS.paper;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  if (wordmark) context.drawImage(wordmark.image, LEFT, 64, WORDMARK_WIDTH, wordmark.height);
  context.fillStyle = COLORS.ink;
  context.font = `500 32px ${font}`;
  context.textAlign = "right";
  context.fillText(gift.number, RIGHT, 104);
  context.textAlign = "left";

  drawPhoto(context, photo);
  if (gift.name) drawNamePlate(context, gift.name, font);

  let y = 994;
  context.fillStyle = COLORS.ink;
  context.font = `700 52px ${font}`;
  for (const line of wrap(context, gift.product, RIGHT - LEFT)) {
    context.fillText(line, LEFT, y);
    y += 60;
  }
  y += 10;
  context.font = `500 34px ${font}`;
  context.fillText(gift.price, LEFT, y);
  const dotX = LEFT + context.measureText(gift.price).width + 28;
  context.beginPath();
  context.arc(dotX, y - 11, 6, 0, 2 * Math.PI);
  context.fillStyle = COLORS.route;
  context.fill();
  context.font = `400 34px ${font}`;
  context.fillStyle = COLORS.muted;
  context.fillText(gift.ready, dotX + 24, y);

  context.fillStyle = COLORS.line;
  context.fillRect(LEFT, 1200, RIGHT - LEFT, 2);
  context.fillStyle = COLORS.ink;
  context.font = `600 40px ${font}`;
  context.fillText(MESSAGE, LEFT, 1272);
  context.font = `400 26px ${font}`;
  context.fillStyle = COLORS.muted;
  context.textAlign = "right";
  context.fillText("табылды · нашлось", RIGHT, 1270);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Empty picture"))), "image/png"),
  );
}

/** Opens the phone's share sheet, or saves the picture where there is none. */
export async function sharePicture(picture: Blob): Promise<"shared" | "saved" | "cancelled"> {
  const file = new File([picture], DOWNLOAD_NAME, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: MESSAGE });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(picture);
  const link = document.createElement("a");
  link.href = url;
  link.download = DOWNLOAD_NAME;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "saved";
}
