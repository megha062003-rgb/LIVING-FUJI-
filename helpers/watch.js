ObjC.import('Cocoa');
ObjC.import('CoreGraphics');
function run() {
  const out = $.NSFileHandle.fileHandleWithStandardOutput;
  while (true) {
    const e = $.CGEventGetLocation($.CGEventCreate(null));
    const list = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1 | 16, 0)));
    const covered = list.some(w => {
      const b = w.kCGWindowBounds;
      return w.kCGWindowLayer === 0 && w.kCGWindowAlpha > 0 &&
        e.x >= b.X && e.x <= b.X + b.Width && e.y >= b.Y && e.y <= b.Y + b.Height;
    });
    out.writeData($(covered ? '0\n' : '1\n').dataUsingEncoding($.NSUTF8StringEncoding));
    delay(0.2);
  }
}
