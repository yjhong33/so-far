import Foundation
import AVFoundation
import Photos
import UIKit

final class ExportCancellation: @unchecked Sendable {
    private let lock = NSLock(); private var cancelled = false
    func cancel() { lock.lock(); cancelled = true; lock.unlock() }
    func check() throws { lock.lock(); let value = cancelled; lock.unlock(); if value { throw CancellationError() } }
}
enum ExportKind: String, CaseIterable, Sendable { case image, video
    var label: String { self == .image ? "이미지" : "영상" }
}
struct ExportedFile: Identifiable, Sendable { var id = UUID(); let url: URL; let isVideo: Bool }
enum MonthlyExporter {
    static func run(project: MonthlyProject,files: ProjectFiles,kind: ExportKind,cancellation: ExportCancellation,progress: @escaping @Sendable (Double)->Void) async throws -> ExportedFile {
        let renderer = try await SceneRenderer(project:project,files:files)
        try cancellation.check()
        let url = files.exportsURL.appendingPathComponent("export-\(Int(Date().timeIntervalSince1970))-\(UUID().uuidString)").appendingPathExtension(kind == .image ? "png" : "mp4")
        var completed = false
        defer { if !completed { try? FileManager.default.removeItem(at:url) } }
        if kind == .image {
            guard let png = try renderer.image().pngData() else { throw AppFailure.message("이미지를 만들 수 없습니다.") }
            try cancellation.check(); try png.write(to:url,options:.atomic); try cancellation.check(); progress(1)
        } else { try await movie(renderer:renderer,url:url,cancellation:cancellation,progress:progress) }
        completed = true; return ExportedFile(url:url,isVideo:kind == .video)
    }
    private static func movie(renderer: SceneRenderer,url: URL,cancellation: ExportCancellation,progress: @escaping @Sendable (Double)->Void) async throws {
        let p = renderer.project,W = p.format.width,H = p.format.height
        let writer = try AVAssetWriter(outputURL:url,fileType:.mp4)
        var completed = false
        defer { if !completed && writer.status == .writing { writer.cancelWriting() } }
        let input = AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:W,AVVideoHeightKey:H])
        input.expectsMediaDataInRealTime = false
        let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:W,kCVPixelBufferHeightKey as String:H,kCVPixelBufferCGImageCompatibilityKey as String:true,kCVPixelBufferCGBitmapContextCompatibilityKey as String:true])
        guard writer.canAdd(input) else { throw AppFailure.message("영상 출력 설정을 사용할 수 없습니다.") }; writer.add(input)
        guard writer.startWriting() else { throw writer.error ?? AppFailure.message("영상 출력을 시작하지 못했습니다.") }; writer.startSession(atSourceTime:.zero)
        guard let pool = adaptor.pixelBufferPool else { throw AppFailure.message("영상 메모리를 준비하지 못했습니다.") }
        for frame in 0..<(p.duration*30) {
            try cancellation.check()
            let deadline = Date().addingTimeInterval(30)
            func checkWriter() throws {
                try cancellation.check()
                guard writer.status == .writing else { throw writer.error ?? AppFailure.message("영상 출력이 중단되었습니다.") }
                guard Date()<deadline else { throw AppFailure.message("영상 출력 대기 시간이 초과되었습니다.") }
            }
            while !input.isReadyForMoreMediaData { try checkWriter(); try await Task.sleep(nanoseconds:2_000_000) }
            var pixel: CVPixelBuffer?
            var result = CVPixelBufferPoolCreatePixelBufferWithAuxAttributes(nil,pool,[kCVPixelBufferPoolAllocationThresholdKey as String:4] as CFDictionary,&pixel)
            while result == kCVReturnWouldExceedAllocationThreshold { try checkWriter(); try await Task.sleep(nanoseconds:2_000_000); result = CVPixelBufferPoolCreatePixelBufferWithAuxAttributes(nil,pool,[kCVPixelBufferPoolAllocationThresholdKey as String:4] as CFDictionary,&pixel) }
            guard result == kCVReturnSuccess,let pixel else { throw AppFailure.message("영상 프레임 메모리가 부족합니다.") }
            try autoreleasepool {
                let image = try renderer.image(time:Double(frame)/30)
                CVPixelBufferLockBaseAddress(pixel,[]); defer { CVPixelBufferUnlockBaseAddress(pixel,[]) }
                guard let cg = image.cgImage,let context = CGContext(data:CVPixelBufferGetBaseAddress(pixel),width:W,height:H,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(pixel),space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGBitmapInfo.byteOrder32Little.rawValue|CGImageAlphaInfo.premultipliedFirst.rawValue) else { throw AppFailure.message("영상 프레임을 만들 수 없습니다.") }
                context.draw(cg,in:CGRect(x:0,y:0,width:CGFloat(W),height:CGFloat(H)))
                guard adaptor.append(pixel,withPresentationTime:CMTime(value:Int64(frame),timescale:30)) else { throw writer.error ?? AppFailure.message("영상 프레임 기록 실패") }
            }
            progress(Double(frame+1)/Double(p.duration*30))
        }
        input.markAsFinished(); writer.endSession(atSourceTime:CMTime(value:Int64(p.duration),timescale:1)); await writer.finishWriting()
        try cancellation.check()
        guard writer.status == .completed else { throw writer.error ?? AppFailure.message("영상 파일 저장 실패") }; completed = true
    }
    static func saveToPhotos(_ file: ExportedFile) async throws {
        var status = PHPhotoLibrary.authorizationStatus(for:.addOnly)
        if status == .notDetermined { status = await PHPhotoLibrary.requestAuthorization(for:.addOnly) }
        guard status == .authorized || status == .limited else { throw AppFailure.message("사진 앱에 저장하려면 추가 권한이 필요합니다. 설정에서 허용하거나 파일 공유를 이용해 주세요.") }
        try await PHPhotoLibrary.shared().performChanges {
            if file.isVideo { PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL:file.url) }
            else { PHAssetChangeRequest.creationRequestForAssetFromImage(atFileURL:file.url) }
        }
    }
}
