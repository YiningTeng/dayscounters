// Local QR -> SVG (no third-party service). Usage: swift scripts/make-qr.swift <url> <out.svg>
import CoreImage
import Foundation
let url = CommandLine.arguments[1], out = CommandLine.arguments[2]
let f = CIFilter(name: "CIQRCodeGenerator")!
f.setValue(url.data(using: .utf8)!, forKey: "inputMessage"); f.setValue("M", forKey: "inputCorrectionLevel")
let img = f.outputImage!, n = Int(img.extent.width)
var px = [UInt8](repeating: 0, count: n * n * 4)
CIContext(options: [.workingColorSpace: NSNull()]).render(img, toBitmap: &px, rowBytes: n * 4, bounds: img.extent, format: .RGBA8, colorSpace: nil)
var d = ""
for y in 0..<n { var x = 0; while x < n { if px[(y * n + x) * 4] < 128 { var w = 1; while x + w < n, px[(y * n + x + w) * 4] < 128 { w += 1 }; d += "M\(x) \(y)h\(w)v1h-\(w)z"; x += w } else { x += 1 } } }
// CIQRCodeGenerator already includes a 1-module border; the page adds the rest of the quiet zone as white padding.
try! "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 \(n) \(n)\" shape-rendering=\"crispEdges\"><path fill=\"#102b55\" d=\"\(d)\"/></svg>\n".write(toFile: out, atomically: true, encoding: .utf8)
print("modules", n)
