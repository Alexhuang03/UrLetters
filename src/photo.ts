import { LIMITS } from "../shared/api.ts";

export type Photo = { src: string; ratio: number; cutout: boolean };

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.82));

const toUrl = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });

// Redrawn here, before anything is sent: small enough for the server, and without
// what the file hides (place, date, camera). Rejects when the browser cannot read it.
export async function readPhoto(file: File): Promise<Photo> {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const paint = canvas.getContext("2d", { willReadFrequently: true })!;
    for (const side of [1000, 800, 600, 400, 200]) {
      const scale = Math.min(1, side / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      paint.imageSmoothingQuality = "high";
      paint.drawImage(image, 0, 0, canvas.width, canvas.height);
      const { data } = paint.getImageData(0, 0, canvas.width, canvas.height);
      const cutout = data.some((value, i) => i % 4 === 3 && value < 250);
      // Safari writes no WebP, and answers with a PNG
      for (const type of ["image/webp", cutout ? "image/png" : "image/jpeg"]) {
        const blob = await encode(canvas, type);
        if (blob?.type === type && blob.size <= LIMITS.photo) {
          return { src: await toUrl(blob), ratio: canvas.height / canvas.width, cutout };
        }
      }
    }
    throw new Error("photo");
  } finally {
    image.close();
  }
}
