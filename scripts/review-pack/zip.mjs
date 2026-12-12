// Penulis ZIP minimal (tanpa dependency, jalan di macOS/Linux/Windows).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => {
      const full = path.join(dir, e.name);
      return e.isDirectory() ? walk(full, base) : [{ full, name: path.relative(base, full).split(path.sep).join("/") }];
    });
}

export function zipDir(dir, outFile) {
  const parts = [], central = [];
  let offset = 0;
  for (const file of walk(dir)) {
    const data = fs.readFileSync(file.full);
    const packed = zlib.deflateRawSync(data);
    const name = Buffer.from(file.name, "utf8");
    const meta = Buffer.alloc(26);
    meta.writeUInt16LE(20, 0);       // versi minimum
    meta.writeUInt16LE(0x0800, 2);   // nama file UTF-8
    meta.writeUInt16LE(8, 4);        // deflate
    meta.writeUInt32LE(0x00210000, 6); // tanggal DOS tetap (1980-01-01)
    meta.writeUInt32LE(zlib.crc32(data) >>> 0, 10);
    meta.writeUInt32LE(packed.length, 14);
    meta.writeUInt32LE(data.length, 18);
    meta.writeUInt16LE(name.length, 22);
    const local = Buffer.alloc(4); local.writeUInt32LE(0x04034b50);
    parts.push(local, meta, name, packed);

    const head = Buffer.alloc(6); head.writeUInt32LE(0x02014b50); head.writeUInt16LE(20, 4);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(offset, 10);
    central.push(head, meta, tail, name);
    offset += 4 + meta.length + name.length + packed.length;
  }
  const dirBuf = Buffer.concat(central);
  const count = central.length / 4;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(count, 8);
  end.writeUInt16LE(count, 10);
  end.writeUInt32LE(dirBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  fs.writeFileSync(outFile, Buffer.concat([...parts, dirBuf, end]));
}
