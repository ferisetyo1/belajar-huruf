// One-off asset build: cut the 6x6 sprite sheets into trimmed, transparent pose PNGs.
// Run: node _sprites.js
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");

const cs = String.raw`
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class Cut {
  static bool Near(byte[] p, int i) {
    int r = p[i + 2], g = p[i + 1], b = p[i];
    return r >= 232 && g >= 232 && b >= 232;
  }

  static Bitmap Cell(string src, int col, int row, int cw, int ch) {
    var s = new Bitmap(src);
    var d = new Bitmap(cw, ch, PixelFormat.Format32bppArgb);
    var g = Graphics.FromImage(d);
    g.DrawImage(s, new Rectangle(0, 0, cw, ch), new Rectangle(col * cw, row * ch, cw, ch), GraphicsUnit.Pixel);
    g.Dispose();
    s.Dispose();
    Flood(d);
    Frame(d, 4);
    KeepLargest(d);
    return d;
  }

  // Neighbouring cells bleed a few pixels into the crop; keep only the biggest blob.
  static void KeepLargest(Bitmap bmp) {
    int w = bmp.Width, h = bmp.Height;
    var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    int stride = data.Stride;
    int bytes = Math.Abs(stride) * h;
    byte[] p = new byte[bytes];
    Marshal.Copy(data.Scan0, p, 0, bytes);
    var label = new int[w * h];
    var stack = new System.Collections.Generic.Stack<int>();
    int best = 0, bestSize = 0, next = 0;
    for (int start = 0; start < w * h; start++) {
      if (label[start] != 0 || p[(start / w) * stride + (start % w) * 4 + 3] <= 8) continue;
      next++;
      int size = 0;
      stack.Push(start);
      label[start] = next;
      while (stack.Count > 0) {
        int idx = stack.Pop();
        size++;
        int x = idx % w, y = idx / w;
        int[] nx = { x - 1, x + 1, x, x };
        int[] ny = { y, y, y - 1, y + 1 };
        for (int k = 0; k < 4; k++) {
          int xx = nx[k], yy = ny[k];
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          int j = yy * w + xx;
          if (label[j] != 0 || p[yy * stride + xx * 4 + 3] <= 8) continue;
          label[j] = next;
          stack.Push(j);
        }
      }
      if (size > bestSize) { bestSize = size; best = next; }
    }
    if (best > 0) {
      for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        int i = y * stride + x * 4;
        if (label[y * w + x] != best) p[i + 3] = 0;
      }
    }
    Marshal.Copy(p, 0, data.Scan0, bytes);
    bmp.UnlockBits(data);
  }

  // The sheet has faint guide lines on its edges; drop a small ring so they never enter the crop.
  static void Frame(Bitmap bmp, int ring) {
    int w = bmp.Width, h = bmp.Height;
    var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    int stride = data.Stride;
    int bytes = Math.Abs(stride) * h;
    byte[] p = new byte[bytes];
    Marshal.Copy(data.Scan0, p, 0, bytes);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      if (x < ring || y < ring || x >= w - ring || y >= h - ring) p[y * stride + x * 4 + 3] = 0;
    }
    Marshal.Copy(p, 0, data.Scan0, bytes);
    bmp.UnlockBits(data);
  }

  // Clear only the white that is connected to the cell border, so eye whites survive.
  static void Flood(Bitmap bmp) {
    int w = bmp.Width, h = bmp.Height;
    var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    int stride = data.Stride;
    int bytes = Math.Abs(stride) * h;
    byte[] p = new byte[bytes];
    Marshal.Copy(data.Scan0, p, 0, bytes);
    var seen = new bool[w * h];
    var stack = new System.Collections.Generic.Stack<int>();
    for (int x = 0; x < w; x++) { stack.Push(x); stack.Push((h - 1) * w + x); }
    for (int y = 0; y < h; y++) { stack.Push(y * w); stack.Push(y * w + w - 1); }
    while (stack.Count > 0) {
      int idx = stack.Pop();
      if (seen[idx]) continue;
      seen[idx] = true;
      int x = idx % w, y = idx / w, i = y * stride + x * 4;
      if (!Near(p, i)) continue;
      p[i + 3] = 0;
      if (x > 0) stack.Push(idx - 1);
      if (x < w - 1) stack.Push(idx + 1);
      if (y > 0) stack.Push(idx - w);
      if (y < h - 1) stack.Push(idx + w);
    }
    Marshal.Copy(p, 0, data.Scan0, bytes);
    bmp.UnlockBits(data);
  }

  static Rectangle Box(Bitmap b) {
    int w = b.Width, h = b.Height;
    var data = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    int stride = data.Stride;
    int bytes = Math.Abs(stride) * h;
    byte[] p = new byte[bytes];
    Marshal.Copy(data.Scan0, p, 0, bytes);
    int minX = w, minY = h, maxX = -1, maxY = -1;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      if (p[y * stride + x * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    b.UnlockBits(data);
    if (maxX < 0) return new Rectangle(0, 0, w, h);
    return new Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1);
  }

  // All poses of one character share a single crop so the figure never jumps in size.
  public static void Build(string src, string[] names, int[] cols, int[] rows, int cw, int ch,
                           string outDir, int headFrom, string headName) {
    int n = names.Length;
    var bmps = new Bitmap[n];
    for (int i = 0; i < n; i++) bmps[i] = Cell(src, cols[i], rows[i], cw, ch);

    Rectangle u = Box(bmps[0]);
    for (int i = 1; i < n; i++) u = Rectangle.Union(u, Box(bmps[i]));
    int pad = 3;
    int x0 = Math.Max(0, u.X - pad), y0 = Math.Max(0, u.Y - pad);
    int x1 = Math.Min(cw, u.Right + pad), y1 = Math.Min(ch, u.Bottom + pad);
    var box = new Rectangle(x0, y0, x1 - x0, y1 - y0);

    for (int i = 0; i < n; i++) {
      using (var crop = bmps[i].Clone(box, PixelFormat.Format32bppArgb))
        crop.Save(Path.Combine(outDir, names[i] + ".png"), ImageFormat.Png);
    }

    // Avatar: square crop of the head from the chosen pose (not the shared box, which is
    // taller because other poses raise their arms).
    Rectangle hb = Box(bmps[headFrom]);
    int hh = (int)(hb.Height * 0.52);
    int side = Math.Max(1, Math.Min(hh, cw));
    int hx = Math.Max(0, hb.X + hb.Width / 2 - side / 2);
    var hr = new Rectangle(hx, hb.Y, Math.Min(side, cw - hx), Math.Min(hh, ch - hb.Y));
    using (var head = bmps[headFrom].Clone(hr, PixelFormat.Format32bppArgb))
      head.Save(Path.Combine(outDir, headName + ".png"), ImageFormat.Png);

    for (int i = 0; i < n; i++) bmps[i].Dispose();
  }
}
`;

const ps = `
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
${cs}
'@ -ReferencedAssemblies System.Drawing

$dir = "__DIR__"
$bimo = "__DL__\\sprite_6x6_versi_anak_cowo_87488ba5_2K.jpg"
$lala = "__DL__\\sprite_6x6_7f302092_2K.jpg"
$CW = 448; $CH = 252

[Cut]::Build($bimo, @("bimo-idle","bimo-wave","bimo-cheer","bimo-jump","bimo-talk","bimo-uh"), @(0,2,0,2,3,0), @(0,0,3,2,4,4), $CW, $CH, $dir, 0, "bimo-head")
[Cut]::Build($lala, @("lala-idle","lala-wave","lala-cheer","lala-jump","lala-talk","lala-uh"), @(5,0,0,2,4,2), @(0,0,3,3,4,4), $CW, $CH, $dir, 0, "lala-head")
"done"
`;

const app = "C:\\Users\\feris\\Project\\Game\\Edukasi\\belajar-huruf";
const out = ps.replace(/__DIR__/g, `${app}\\assets\\sprites`).replace(/__DL__/g, "C:\\Users\\feris\\Downloads");
fs.mkdirSync(`${app}\\assets\\sprites`, { recursive: true });
fs.writeFileSync(`${app}\\_sprites.ps1`, out, "utf8");
console.log(execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", `${app}\\_sprites.ps1`], { encoding: "utf8" }));
