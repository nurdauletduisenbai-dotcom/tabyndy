import { MAX_SENT_BYTES } from "./order-limits";

/** Side of the picture in pixels and JPEG quality, from the best to the smallest. */
const ATTEMPTS = [
  [1800, 0.86],
  [1400, 0.8],
  [1000, 0.72],
] as const;

async function shrink(file: File): Promise<File | null> {
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) return null;
  const canvas = document.createElement("canvas");
  try {
    for (const [side, quality] of ATTEMPTS) {
      const scale = Math.min(1, side / Math.max(picture.width, picture.height));
      canvas.width = Math.round(picture.width * scale);
      canvas.height = Math.round(picture.height * scale);
      const context = canvas.getContext("2d");
      if (!context) return null;
      // JPEG has no transparency: without this a logo would get a black background.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_SENT_BYTES) {
        return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
      }
    }
    return null;
  } finally {
    picture.close();
  }
}

/** Big pictures are made smaller; what still does not fit is listed in `unsent`. */
export async function packFiles(files: File[]) {
  const packed: File[] = [];
  const unsent: string[] = [];
  for (const file of files) {
    const ready = file.size <= MAX_SENT_BYTES ? file : await shrink(file);
    if (ready) packed.push(ready);
    else unsent.push(file.name);
  }
  return { packed, unsent };
}
