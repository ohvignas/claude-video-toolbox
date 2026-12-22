import Vision
import CoreImage
import Foundation
let a = CommandLine.arguments, ctx = CIContext(), h = VNSequenceRequestHandler()
let r = VNGeneratePersonSegmentationRequest(); r.qualityLevel = .accurate; r.outputPixelFormat = kCVPixelFormatType_OneComponent8
for f in try! FileManager.default.contentsOfDirectory(atPath: a[1]).sorted() where f.hasSuffix(".jpg") {
  let im = CIImage(contentsOf: URL(fileURLWithPath: a[1] + "/" + f))!
  try! h.perform([r], on: im)
  let m = CIImage(cvPixelBuffer: r.results!.first!.pixelBuffer)
  let s = m.transformed(by: CGAffineTransform(scaleX: im.extent.width / m.extent.width, y: im.extent.height / m.extent.height))
  try! ctx.writePNGRepresentation(of: s, to: URL(fileURLWithPath: a[2] + "/" + f.replacingOccurrences(of: ".jpg", with: ".png")), format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
}
