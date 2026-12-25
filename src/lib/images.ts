/** Shrinks a photo in the browser, so phone pictures of 5 MB still upload quickly. */
export async function shrinkImage(file: File, maxWidth: number, keepTransparent: boolean): Promise<Blob> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error('This file is not a picture we can open. Please choose a JPG or PNG.');
  }
  const limit = 690 * 1024;
  for (let width = Math.min(maxWidth, picture.width); width >= 200; width = Math.round(width * 0.8)) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.max(1, Math.round((picture.height / picture.width) * width));
    const pen = canvas.getContext('2d')!;
    if (!keepTransparent) {
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, canvas.width, canvas.height);
    }
    pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, keepTransparent ? 'image/png' : 'image/jpeg', 0.84)
    );
    if (blob && blob.size <= limit) return blob;
  }
  throw new Error('This picture is too large. Please choose a smaller one.');
}
