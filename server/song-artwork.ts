import { parseFile, selectCover } from 'music-metadata';

const MAX_COVER_BYTES = 5 * 1024 * 1024;
// Only passive raster formats are served, regardless of the embedded MIME label.
function imageType(data: Uint8Array): string | undefined {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return 'image/png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return 'image/jpeg';
  if (['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii')))
    return 'image/gif';
  if (
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return 'image/webp';
}

export async function songArtwork(file: string) {
  try {
    const metadata = await parseFile(file, {
      duration: false,
      maxMemoryAllocation: 8 * 1024 * 1024,
      maxMetadataEntries: 5000,
    });
    const picture = selectCover(metadata.common.picture);
    if (
      !picture ||
      picture.data.byteLength === 0 ||
      picture.data.byteLength > MAX_COVER_BYTES
    )
      return undefined;
    const type = imageType(picture.data);
    if (!type) return undefined;
    return { type, data: Buffer.from(picture.data) };
  } catch {
    // Missing/malformed metadata must not prevent playback of the original audio.
    return undefined;
  }
}
