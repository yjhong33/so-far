import Foundation
import UIKit
import AVFoundation
import ImageIO

struct LookbackMoviePlan: Decodable {
    struct Tile: Decodable {
        let name: String
        let x: Double, y: Double, width: Double, height: Double, start: Double
    }
    let width: Int, height: Int, frames: Int, fps: Int
    let transition: Double, completeAt: Double
    let effect: String
    let tiles: [Tile]
    func validate() throws {
        guard width >= 64, height >= 64, width <= 3840, height <= 3840, width % 2 == 0, height % 2 == 0,
              width * height <= 8_400_000, fps == 30, (45...3600).contains(frames), tiles.count <= 31,
              transition.isFinite, (0.01...5).contains(transition), completeAt.isFinite, completeAt >= 0,
              Double(frames) / Double(fps) - completeAt >= 1.5 - 0.00001,
              ["one", "fade", "all"].contains(effect), Set(tiles.map(\.name)).count == tiles.count else {
            throw MovieFailure.invalid
        }
        for tile in tiles {
            guard tile.name.range(of:"^photo[0-9]{1,2}$", options:.regularExpression) != nil,
                  [tile.x,tile.y,tile.width,tile.height,tile.start].allSatisfy(\.isFinite),
                  tile.width > 0, tile.height > 0, tile.x >= 0, tile.y >= 0,
                  tile.x + tile.width <= Double(width) + 1, tile.y + tile.height <= Double(height) + 1,
                  tile.start >= 0, tile.start + transition <= completeAt + 0.00001 else { throw MovieFailure.invalid }
        }
    }
}

enum MovieFailure: LocalizedError {
    case invalid, missing, cancelled, memory, timeout, failed(String)
    var errorDescription: String? {
        switch self {
        case .invalid: return "영상 설정을 확인해 주세요."
        case .missing: return "영상에 넣을 사진을 준비하지 못했어요. 다시 시도해 주세요."
        case .cancelled: return "영상 만들기를 취소했어요. 편집 내용은 보관돼요."
        case .memory: return "영상 메모리가 부족해요. 다른 앱을 닫고 다시 시도해 주세요."
        case .timeout: return "영상 처리 시간이 초과됐어요. 다시 시도해 주세요."
        case .failed(let message): return "영상을 만들지 못했어요. " + message
        }
    }
}

final class LookbackMovieJob: @unchecked Sendable {
    let token: String, directory: URL
    private let lock = NSLock()
    private var cancelled = false
    init(root: URL) throws {
        token = UUID().uuidString
        directory = root.appendingPathComponent(token,isDirectory:true)
        try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
    }
    func cancel() { lock.lock(); cancelled = true; lock.unlock() }
    func check() throws { lock.lock(); let stop = cancelled; lock.unlock(); if stop { throw MovieFailure.cancelled } }
    func layerURL(_ name: String) throws -> URL {
        guard name == "background" || name.range(of:"^photo[0-9]{1,2}$",options:.regularExpression) != nil else { throw MovieFailure.invalid }
        return directory.appendingPathComponent(name).appendingPathExtension("png")
    }
    func write(name: String,base64: String) throws {
        try check()
        guard base64.count <= 64 * 1024 * 1024, let data = Data(base64Encoded:base64),
              let source = CGImageSourceCreateWithData(data as CFData,nil),
              let props = CGImageSourceCopyPropertiesAtIndex(source,0,nil) as? [CFString:Any],
              let w = props[kCGImagePropertyPixelWidth] as? Int, let h = props[kCGImagePropertyPixelHeight] as? Int,
              w > 0, h > 0, w <= 4096, h <= 4096, w * h <= 8_400_000 else { throw MovieFailure.invalid }
        try data.write(to:layerURL(name),options:.atomic)
    }
    private func image(_ name: String) throws -> UIImage {
        let url = try layerURL(name)
        guard let source = CGImageSourceCreateWithURL(url as CFURL,nil), let cg = CGImageSourceCreateImageAtIndex(source,0,nil) else { throw MovieFailure.missing }
        return UIImage(cgImage:cg)
    }
    func render(_ plan: LookbackMoviePlan,progress: (Double)->Void) throws -> (URL,Int,Int) {
        try plan.validate(); try check()
        let background = try image("background"), tiles = try plan.tiles.map { try image($0.name) }
        let file = directory.appendingPathComponent("Lookback.mp4")
        var lastError: Error = MovieFailure.failed("")
        for divisor in [1,2] {
            let width = max(2,(plan.width / divisor) / 2 * 2), height = max(2,(plan.height / divisor) / 2 * 2)
            do {
                try? FileManager.default.removeItem(at:file)
                try encode(plan,background:background,tiles:tiles,file:file,width:width,height:height,progress:progress)
                return (file,width,height)
            } catch MovieFailure.cancelled { throw MovieFailure.cancelled }
            catch { lastError = error; try check() }
        }
        throw lastError
    }
    private func encode(_ plan: LookbackMoviePlan,background: UIImage,tiles: [UIImage],file: URL,width: Int,height: Int,progress: (Double)->Void) throws {
        let writer = try AVAssetWriter(outputURL:file,fileType:.mp4)
        let settings: [String:Any] = [AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:width,AVVideoHeightKey:height,
            AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:min(60_000_000,max(12_000_000,width * height * 30 / 4)),AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel,AVVideoExpectedSourceFrameRateKey:30,AVVideoMaxKeyFrameIntervalKey:60,AVVideoAllowFrameReorderingKey:false],
            AVVideoColorPropertiesKey:[AVVideoColorPrimariesKey:AVVideoColorPrimaries_ITU_R_709_2,AVVideoTransferFunctionKey:AVVideoTransferFunction_ITU_R_709_2,AVVideoYCbCrMatrixKey:AVVideoYCbCrMatrix_ITU_R_709_2]]
        guard writer.canApply(outputSettings:settings,forMediaType:.video) else { throw MovieFailure.failed("이 기기에서 해당 크기를 지원하지 않아요.") }
        let input = AVAssetWriterInput(mediaType:.video,outputSettings:settings); input.expectsMediaDataInRealTime = false; input.mediaTimeScale = Int32(plan.fps)
        let attributes: [String:Any] = [kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:width,kCVPixelBufferHeightKey as String:height,kCVPixelBufferCGImageCompatibilityKey as String:true,kCVPixelBufferCGBitmapContextCompatibilityKey as String:true]
        let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:attributes)
        guard writer.canAdd(input) else { throw MovieFailure.invalid }; writer.add(input)
        guard writer.startWriting() else { throw writer.error ?? MovieFailure.failed("") }; writer.startSession(atSourceTime:.zero)
        var done = false
        defer { if !done { writer.cancelWriting(); try? FileManager.default.removeItem(at:file) } }
        guard let pool = adaptor.pixelBufferPool else { throw MovieFailure.memory }
        for frame in 0..<plan.frames {
            try check(); let deadline = Date().addingTimeInterval(30)
            func waitCheck() throws {
                try check()
                guard writer.status == .writing else { throw writer.error ?? MovieFailure.failed("") }
                guard Date() < deadline else { throw MovieFailure.timeout }
            }
            while !input.isReadyForMoreMediaData { try waitCheck(); Thread.sleep(forTimeInterval:0.003) }
            try autoreleasepool {
                var buffer: CVPixelBuffer?
                let limits = [kCVPixelBufferPoolAllocationThresholdKey as String:3] as CFDictionary
                var status = CVPixelBufferPoolCreatePixelBufferWithAuxAttributes(nil,pool,limits,&buffer)
                while status == kCVReturnWouldExceedAllocationThreshold {
                    try waitCheck(); Thread.sleep(forTimeInterval:0.003)
                    status = CVPixelBufferPoolCreatePixelBufferWithAuxAttributes(nil,pool,limits,&buffer)
                }
                guard status == kCVReturnSuccess, let pixel = buffer else { throw MovieFailure.memory }
                CVPixelBufferLockBaseAddress(pixel,[]); defer { CVPixelBufferUnlockBaseAddress(pixel,[]) }
                guard let address = CVPixelBufferGetBaseAddress(pixel),
                      let context = CGContext(data:address,width:width,height:height,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(pixel),space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { throw MovieFailure.memory }
                context.translateBy(x:0,y:CGFloat(height)); context.scaleBy(x:CGFloat(width)/CGFloat(plan.width),y:-CGFloat(height)/CGFloat(plan.height)); context.interpolationQuality = .high
                UIGraphicsPushContext(context); defer { UIGraphicsPopContext() }
                background.draw(in:CGRect(x:0,y:0,width:CGFloat(plan.width),height:CGFloat(plan.height)))
                let time = Double(frame) / Double(plan.fps)
                for (index,tile) in plan.tiles.enumerated() {
                    let v = max(0,min(1,(time - tile.start)/plan.transition)), alpha = v * v * (3 - 2 * v)
                    if alpha <= 0 { continue }
                    let scale = plan.effect == "one" ? (v < 0.7 ? 0.3 + (0.74/0.7)*v : 1.04 - 0.04*(v-0.7)/0.3) : 1
                    let rect = CGRect(x:tile.x+tile.width*(1-scale)/2,y:tile.y+tile.height*(1-scale)/2,width:tile.width*scale,height:tile.height*scale)
                    tiles[index].draw(in:rect,blendMode:.normal,alpha:CGFloat(alpha))
                }
                guard adaptor.append(pixel,withPresentationTime:CMTime(value:Int64(frame),timescale:Int32(plan.fps))) else { throw writer.error ?? MovieFailure.failed("") }
            }
            if frame % 3 == 0 { progress(Double(frame+1)/Double(plan.frames)) }
        }
        input.markAsFinished(); writer.endSession(atSourceTime:CMTime(value:Int64(plan.frames),timescale:Int32(plan.fps)))
        let finishDeadline = Date().addingTimeInterval(30)
        let finished = DispatchSemaphore(value:0); writer.finishWriting { finished.signal() }
        while finished.wait(timeout:.now()+0.1) == .timedOut { try check(); if Date() > finishDeadline { throw MovieFailure.timeout } }
        try check(); guard writer.status == .completed else { throw writer.error ?? MovieFailure.failed("") }
        done = true; progress(1)
    }
}
