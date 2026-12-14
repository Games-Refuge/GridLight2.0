// macOS only (AVFoundation + AppKit, no other dependencies).
// Turn a win-playthrough capture into an H.264 MP4 with a LiveSplit-style timer panel.
//
//   WIN_FRAMES_EVERY=10 node gl.mjs run recipes/win-playthrough.mjs --fast-clock --out /tmp/run
//   swift video/encode-splits.swift /tmp/run/frames.jsonl /tmp/run/splits.json /tmp/run/win.mp4 [fps=30] [holdSec=5]
//
// Playback speed is (game-s per captured frame) x fps, e.g. 10 x 30 = 300x game time.
import AVFoundation
import AppKit
import CoreVideo

let args = CommandLine.arguments
guard args.count >= 4 else { print("usage: swift encode-splits.swift <frames.jsonl> <splits.json> <out.mp4> [fps] [holdSec]"); exit(2) }
guard let fpsInt = args.count > 4 ? Int(args[4]) : 30, fpsInt > 0 else { fputs("invalid fps\n", stderr); exit(2) }
let fps = Int32(fpsInt)
guard let holdSec = args.count > 5 ? Double(args[5]) : 5.0, holdSec >= 0 else { fputs("invalid holdSec\n", stderr); exit(2) }

struct Row: Decodable { let file: String; let gameT: Double; let milestone: String; let size: String; let pop: String; let money: String; let sectors: String }
struct Run: Decodable { let rev: String; let profile: String; let gameSec: Double; let splits: [String: Double] }
struct Split { let name: String; let t: Double; let seg: Double }

let rows = try String(contentsOfFile: args[1], encoding: .utf8).split(separator: "\n").map { try JSONDecoder().decode(Row.self, from: Data($0.utf8)) }
guard !rows.isEmpty else { fatalError("frames file is empty: \(args[1])") }
let run = try JSONDecoder().decode(Run.self, from: Data(contentsOf: URL(fileURLWithPath: args[2])))
let routeOrder = [
  "Village", "Town", "City", "Metro Area", "Metropolis", "Megacity", "Megacity Cluster",
  "Megalopolis", "Continental City", "Ecumenopolis", "Colony Ark",
  "Sector 1", "Sector 2", "Sector 3", "Sector 4",
  "Starlifter Forge", "Relay Gate", "Penrose Tap", "Ascension",
]
let routeRank = Dictionary(uniqueKeysWithValues: routeOrder.enumerated().map { ($1, $0) })
let ordered = run.splits.sorted {
  $0.value != $1.value ? $0.value < $1.value : (routeRank[$0.key] ?? Int.max, $0.key) < (routeRank[$1.key] ?? Int.max, $1.key)
}
var splits: [Split] = []
for (i, kv) in ordered.enumerated() { splits.append(Split(name: kv.key, t: kv.value, seg: kv.value - (i > 0 ? ordered[i - 1].value : 0))) }
let arkIdx = splits.firstIndex { $0.name == "Colony Ark" } ?? splits.count
let finalT = run.gameSec

guard let first = NSImage(contentsOfFile: rows[0].file)?.cgImage(forProposedRect: nil, context: nil, hints: nil) else { fatalError("cannot read \(rows[0].file)") }
let GW = first.width, GH = first.height, PW = 400
let W = GW + PW, H = GH

let url = URL(fileURLWithPath: args[3])
try? FileManager.default.removeItem(at: url)
let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 9_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel],
])
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
])
writer.add(input); writer.startWriting(); writer.startSession(atSourceTime: .zero)

func clock(_ s: Double) -> String {
  let t = Int(s.rounded(.down))
  return t >= 3600 ? String(format: "%d:%02d:%02d", t / 3600, (t / 60) % 60, t % 60) : String(format: "%d:%02d", t / 60, t % 60)
}
func color(_ r: Double, _ g: Double, _ b: Double, _ a: Double = 1) -> NSColor { NSColor(calibratedRed: r, green: g, blue: b, alpha: a) }
let bg = color(0.055, 0.058, 0.07), rowAlt = color(1, 1, 1, 0.025), dim = color(1, 1, 1, 0.32), text = color(0.93, 0.93, 0.95)
let green = color(0.36, 0.86, 0.52), gold = color(0.98, 0.76, 0.26), blue = color(0.25, 0.47, 0.95, 0.42)

func draw(_ s: String, _ font: NSFont, _ c: NSColor, x: Double, y: Double, right: Bool = false) {
  let a = NSAttributedString(string: s, attributes: [.font: font, .foregroundColor: c])
  a.draw(at: CGPoint(x: right ? x - a.size().width : x, y: y))
}
func Y(_ top: Double) -> Double { Double(H) - top } // top-down layout on a bottom-up context

let fTitle = NSFont.systemFont(ofSize: 22, weight: .heavy)
let fSub = NSFont.systemFont(ofSize: 13, weight: .medium)
let fRow = NSFont.systemFont(ofSize: 17, weight: .semibold)
let fMono = NSFont.monospacedDigitSystemFont(ofSize: 17, weight: .semibold)
let fMonoSm = NSFont.monospacedDigitSystemFont(ofSize: 14, weight: .regular)
let fGroup = NSFont.systemFont(ofSize: 11, weight: .bold)
let fTimer = NSFont.monospacedDigitSystemFont(ofSize: 58, weight: .bold)
let perFrame: Double = { // median spacing between captured frames, in game-s
  let d = zip(rows.dropFirst(), rows).map { $0.gameT - $1.gameT }.filter { $0 > 0 }.sorted()
  return d.isEmpty ? 10 : d[d.count / 2]
}()

func panel(_ ctx: CGContext, gameT: Double) {
  let splitT = gameT + 0.5 // splits are rounded to whole game-s; frame times are not
  ctx.setFillColor(bg.cgColor); ctx.fill(CGRect(x: 0, y: 0, width: PW, height: H))
  ctx.setFillColor(color(1, 1, 1, 0.08).cgColor); ctx.fill(CGRect(x: PW - 1, y: 0, width: 1, height: H))
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
  let L = 22.0, R = Double(PW) - 22
  draw("GRIDLIGHT", fTitle, text, x: L, y: Y(48))
  draw("Any% · No Cheats · Bot (\(run.profile))", fSub, gold, x: L, y: Y(70))
  draw("\(run.rev) · game time · \(Int(perFrame)) game-s per frame", fSub, dim, x: L, y: Y(90))
  draw("SEGMENT", fGroup, dim, x: R - 92, y: Y(118), right: true)
  draw("SPLIT", fGroup, dim, x: R, y: Y(118), right: true)

  let current = splits.firstIndex { $0.t > splitT }
  var top = 128.0
  let rowH = 29.0
  for (i, s) in splits.enumerated() {
    if i == 0 || i == arkIdx {
      draw(i == 0 ? "WORLD 1 · PLANET" : "WORLD 2 · SPACE EMPIRE", fGroup, gold.withAlphaComponent(0.85), x: L, y: Y(top + 17))
      top += 22
    }
    let rect = CGRect(x: 8, y: Y(top + rowH), width: Double(PW) - 16, height: rowH)
    if i == current { ctx.setFillColor(blue.cgColor); ctx.addPath(CGPath(roundedRect: rect, cornerWidth: 5, cornerHeight: 5, transform: nil)); ctx.fillPath() }
    else if i % 2 == 1 { ctx.setFillColor(rowAlt.cgColor); ctx.fill(rect) }
    let done = s.t <= splitT
    let baseY = Y(top + rowH - 6)
    draw(s.name, fRow, done || i == current ? text : dim, x: L, y: baseY)
    if done {
      draw(clock(s.seg), fMonoSm, green, x: R - 92, y: baseY + 1, right: true)
      draw(clock(s.t), fMono, i == splits.count - 1 ? gold : text, x: R, y: baseY, right: true)
    } else {
      if i == current { draw(clock(max(0, gameT - (i > 0 ? splits[i - 1].t : 0))), fMonoSm, gold, x: R - 92, y: baseY + 1, right: true) }
      draw("—", fMono, dim, x: R, y: baseY, right: true)
    }
    top += rowH
  }
  let finished = splitT >= finalT
  let timerY = Double(H) - 150
  ctx.setFillColor(color(1, 1, 1, 0.08).cgColor); ctx.fill(CGRect(x: 16, y: Y(timerY - 8), width: Double(PW) - 32, height: 1))
  draw(clock(finished ? finalT : gameT), fTimer, finished ? gold : green, x: R, y: Y(timerY + 62), right: true)
  draw(finished ? "FINAL · Kardashev Type-III Ascension" : "GAME TIME", fSub, finished ? gold : dim, x: R, y: Y(timerY + 86), right: true)
  if let c = current {
    draw("Next: \(splits[c].name)", fSub, dim, x: L, y: Y(timerY + 112))
  } else {
    draw(String(format: "%.0f s of video · %.0f× game speed", Double(rows.count) / Double(fps), perFrame * Double(fps)), fSub, dim, x: L, y: Y(timerY + 112))
  }
  NSGraphicsContext.restoreGraphicsState()
}

func caption(_ ctx: CGContext, _ row: Row) {
  let x0 = Double(PW) + 16, y0 = 16.0
  ctx.setFillColor(CGColor(red: 0.04, green: 0.04, blue: 0.05, alpha: 0.78))
  ctx.addPath(CGPath(roundedRect: CGRect(x: x0, y: y0, width: 960, height: 62), cornerWidth: 12, cornerHeight: 12, transform: nil)); ctx.fillPath()
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
  var status = "\(row.size) · \(row.pop) · \(row.money)"
  if row.size.hasPrefix("Empire") { status += " · sectors \(row.sectors)" }
  draw(status, NSFont.systemFont(ofSize: 19, weight: .semibold), text, x: x0 + 18, y: y0 + 32)
  draw(row.milestone, NSFont.systemFont(ofSize: 16, weight: .medium), color(1, 1, 1, 0.68), x: x0 + 18, y: y0 + 10)
  NSGraphicsContext.restoreGraphicsState()
}

guard let pool = adaptor.pixelBufferPool else { fatalError("pixelBufferPool unavailable: \(String(describing: writer.error))") }

func render(_ row: Row) -> CVPixelBuffer {
  var pb: CVPixelBuffer?
  let status = CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pb)
  guard status == kCVReturnSuccess, let buf = pb else { fatalError("CVPixelBufferPoolCreatePixelBuffer failed: \(status)") }
  CVPixelBufferLockBaseAddress(buf, [])
  let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buf), width: W, height: H, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buf),
                      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
  if let img = NSImage(contentsOfFile: row.file)?.cgImage(forProposedRect: nil, context: nil, hints: nil) {
    ctx.draw(img, in: CGRect(x: PW, y: 0, width: GW, height: GH))
  }
  caption(ctx, row)
  panel(ctx, gameT: row.gameT)
  CVPixelBufferUnlockBaseAddress(buf, [])
  return buf
}

var frameIdx: Int64 = 0
func append(_ buf: CVPixelBuffer) {
  while !input.isReadyForMoreMediaData {
    if writer.status != .writing { fatalError("writer stopped (\(writer.status.rawValue)): \(String(describing: writer.error))") }
    usleep(1000)
  }
  if !adaptor.append(buf, withPresentationTime: CMTime(value: frameIdx, timescale: fps)) {
    fatalError("failed to append frame \(frameIdx): \(String(describing: writer.error))")
  }
  frameIdx += 1
}
for (i, row) in rows.enumerated() {
  autoreleasepool {
    let buf = render(row)
    append(buf)
    if i == rows.count - 1 { for _ in 0..<Int(holdSec * Double(fps)) { append(buf) } }
  }
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { fatalError("writer failed: \(String(describing: writer.error))") }
print("wrote \(args[3]): \(frameIdx) frames, \(W)x\(H), \(Double(frameIdx) / Double(fps)) s")
