/* Browser-side photo preparation before upload: fixes phone rotation, caps the long edge at
   2400 px and re-encodes as JPEG. A 12 MP phone photo (5–10 MB) becomes ~0.6–1.5 MB, which
   keeps uploads quick on mobile data and storage small. next/image makes the smaller sizes. */

export const MAX_EDGE = 2400;
export const MAX_INPUT_BYTES = 40 * 1024 * 1024;

export async function resizeImage(file: File, maxEdge = MAX_EDGE, quality = 0.85): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't prepare photos for upload.");
  ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background, not black
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't encode the photo."))), "image/jpeg", quality),
  );
  return { blob, width, height };
}
