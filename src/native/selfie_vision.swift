import Foundation
import AppKit
import Vision
import CoreImage

struct VisionOutput: Encodable {
  let ok: Bool
  let width: Int
  let height: Int
  let hasMask: Bool
  let face: FacePayload?
  let error: String?
}

struct FaceBox: Encodable {
  let x: Double
  let y: Double
  let w: Double
  let h: Double
}

struct FacePayload: Encodable {
  let box: FaceBox
  let leftEye: [[Double]]
  let rightEye: [[Double]]
  let leftEyebrow: [[Double]]
  let rightEyebrow: [[Double]]
  let outerLips: [[Double]]
  let innerLips: [[Double]]
  let nose: [[Double]]
}

func emitJson(_ payload: VisionOutput) {
  let encoder = JSONEncoder()
  if let data = try? encoder.encode(payload), let str = String(data: data, encoding: .utf8) {
    print(str)
  } else {
    print("{\"ok\":false,\"width\":0,\"height\":0,\"hasMask\":false,\"error\":\"json_encode_failed\"}")
  }
}

func convertRegion(_ region: VNFaceLandmarkRegion2D?, bb: CGRect) -> [[Double]] {
  guard let region = region else { return [] }
  return region.normalizedPoints.map { pt in
    let nx = Double(bb.origin.x + pt.x * bb.size.width)
    let ny = Double(1.0 - (bb.origin.y + pt.y * bb.size.height))
    return [nx, ny]
  }
}

let args = CommandLine.arguments
if args.count < 3 {
  emitJson(VisionOutput(ok: false, width: 0, height: 0, hasMask: false, face: nil, error: "usage: selfie-vision <inputPath> <outputMaskPngPath>"))
  exit(1)
}

let inputUrl = URL(fileURLWithPath: args[1])
let outputMaskUrl = URL(fileURLWithPath: args[2])

guard let imgSrc = CGImageSourceCreateWithURL(inputUrl as CFURL, nil),
      let cgImage = CGImageSourceCreateImageAtIndex(imgSrc, 0, nil) else {
  emitJson(VisionOutput(ok: false, width: 0, height: 0, hasMask: false, face: nil, error: "failed_to_load_image"))
  exit(1)
}

let width = cgImage.width
let height = cgImage.height

let segRequest = VNGeneratePersonSegmentationRequest()
segRequest.qualityLevel = .accurate
segRequest.outputPixelFormat = kCVPixelFormatType_OneComponent8

let faceRequest = VNDetectFaceLandmarksRequest()
let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])

do {
  try handler.perform([segRequest, faceRequest])
} catch {
  emitJson(VisionOutput(ok: false, width: width, height: height, hasMask: false, face: nil, error: "vision_failed: \(error.localizedDescription)"))
  exit(1)
}

var hasMask = false
if let maskBuffer = segRequest.results?.first?.pixelBuffer {
  let ciMask = CIImage(cvPixelBuffer: maskBuffer)
  let extent = ciMask.extent
  if extent.width > 0 && extent.height > 0 {
    let scaleX = CGFloat(width) / extent.width
    let scaleY = CGFloat(height) / extent.height
    let scaledMask = ciMask.transformed(by: CGAffineTransform(scaleX: scaleX, y: scaleY))
    let ciContext = CIContext(options: nil)
    let targetRect = CGRect(x: 0, y: 0, width: width, height: height)
    if let outCg = ciContext.createCGImage(scaledMask, from: targetRect) {
      let rep = NSBitmapImageRep(cgImage: outCg)
      if let pngData = rep.representation(using: .png, properties: [:]) {
        do {
          try pngData.write(to: outputMaskUrl)
          hasMask = true
        } catch {
          hasMask = false
        }
      }
    }
  }
}

var facePayload: FacePayload? = nil
if let faces = faceRequest.results,
   let primaryFace = faces.max(by: { ($0.boundingBox.width * $0.boundingBox.height) < ($1.boundingBox.width * $1.boundingBox.height) }) {
  let bb = primaryFace.boundingBox
  let box = FaceBox(
    x: Double(bb.origin.x),
    y: Double(1.0 - (bb.origin.y + bb.size.height)),
    w: Double(bb.size.width),
    h: Double(bb.size.height)
  )
  let lm = primaryFace.landmarks
  facePayload = FacePayload(
    box: box,
    leftEye: convertRegion(lm?.leftEye, bb: bb),
    rightEye: convertRegion(lm?.rightEye, bb: bb),
    leftEyebrow: convertRegion(lm?.leftEyebrow, bb: bb),
    rightEyebrow: convertRegion(lm?.rightEyebrow, bb: bb),
    outerLips: convertRegion(lm?.outerLips, bb: bb),
    innerLips: convertRegion(lm?.innerLips, bb: bb),
    nose: convertRegion(lm?.nose, bb: bb)
  )
}

emitJson(VisionOutput(ok: true, width: width, height: height, hasMask: hasMask, face: facePayload, error: nil))
