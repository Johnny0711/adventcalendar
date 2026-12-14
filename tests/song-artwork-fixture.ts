// A synthetic ID3v2.3 APIC tag plus silent MPEG frames; no private or copyrighted media.
export const coverPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0N8AAAAASUVORK5CYII=',
  'base64',
);

export function taggedSong(picture: Buffer = coverPng, type = 'image/png') {
  const pictureBody = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(`${type}\0`),
    Buffer.from([3, 0]),
    picture,
  ]);
  const frame = Buffer.alloc(10);
  frame.write('APIC');
  frame.writeUInt32BE(pictureBody.length, 4);
  const body = Buffer.concat([frame, pictureBody]);
  const header = Buffer.from([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, 0]);
  header[6] = (body.length >>> 21) & 127;
  header[7] = (body.length >>> 14) & 127;
  header[8] = (body.length >>> 7) & 127;
  header[9] = body.length & 127;
  const audioFrame = Buffer.alloc(417);
  audioFrame.set([0xff, 0xfb, 0x90, 0x64]);
  return Buffer.concat([header, body, audioFrame, audioFrame, audioFrame]);
}
