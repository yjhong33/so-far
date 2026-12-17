import XCTest
import WebKit
import UIKit
import Photos
import AVFoundation
import CryptoKit

@MainActor final class LookbackTests: XCTestCase {
    func webView() async throws -> WKWebView {
        func find(_ view: UIView) -> WKWebView? {
            if let web = view as? WKWebView { return web }
            for child in view.subviews { if let web = find(child) { return web } }
            return nil
        }
        for _ in 0..<120 {
            for scene in UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }) {
                for window in scene.windows { if let web = find(window) { return web } }
            }
            try await Task.sleep(nanoseconds:250_000_000)
        }
        throw NSError(domain:"LookbackTest",code:1,userInfo:[NSLocalizedDescriptionKey:"WKWebView did not appear"])
    }
    func ready(_ web: WKWebView) async throws {
        for _ in 0..<120 {
            if (try? await web.evaluateJavaScript("Boolean(window.__sofar && document.querySelector('.brand'))")) as? Bool == true { return }
            try await Task.sleep(nanoseconds:250_000_000)
        }
        let body = (try? await web.evaluateJavaScript("document.body.innerText")) as? String ?? "empty"
        XCTFail("App did not load: \(body)")
    }
    func testBundledLookbackStartsOffline() async throws {
        let web = try await webView(); try await ready(web)
        let name = try await web.evaluateJavaScript("document.querySelector('.brand').textContent") as? String
        XCTAssertEqual(name,"Lookback")
        XCTAssertEqual(web.url?.scheme,"capacitor")
        XCTAssertEqual(web.url?.host,"localhost")
        let uuidReady = try await web.evaluateJavaScript("typeof crypto.randomUUID === 'function'") as? Bool
        XCTAssertEqual(uuidReady,true)
        let snapshot: UIImage = try await withCheckedThrowingContinuation { c in web.takeSnapshot(with:nil) { image,error in if let image { c.resume(returning:image) } else { c.resume(throwing:error ?? NSError(domain:"Snapshot",code:1)) } } }
        let shot = XCTAttachment(image:snapshot); shot.name="Lookback native startup"; shot.lifetime = .keepAlways; add(shot)
        try await capture("intro")
    }
    func js(_ web: WKWebView,_ body: String,arguments: [String:Any] = [:]) async throws -> Any {
        try await withCheckedThrowingContinuation { c in web.callAsyncJavaScript(body,arguments:arguments,in:nil,contentWorld:.page) { result in c.resume(with:result.map { $0 ?? NSNull() }) } }
    }
    func fixture(_ web: WKWebView) async throws {
        _ = try await js(web,"await import('/native-review.js'); return true;")
    }
    func testNativePhotosAndOriginalBytes() async throws {
        let web = try await webView(); try await ready(web); try await fixture(web)
        let status = try await js(web,"return await LookbackReleaseTest.api.status();") as? [String:Any]
        XCTAssertEqual(status?["status"] as? String,"authorized")
        guard let asset = PHAsset.fetchAssets(with:.image,options:nil).firstObject else { XCTFail("Seeded QA photo missing"); return }
        let data = try await js(web,"return await LookbackReleaseTest.nativePhoto(id);",arguments:["id":asset.localIdentifier]) as? [String:Any]
        guard let raw = data,let urlString = raw["fileUrl"] as? String,let url = URL(string:urlString),let base64 = raw["base64"] as? String,let delivered = Data(base64Encoded:base64) else { XCTFail("Original photo result missing"); return }
        let original = try Data(contentsOf:url); XCTAssertEqual(original,delivered); XCTAssertEqual(raw["readBytes"] as? Int,original.count)
    }
    func capture(_ name: String) async throws {
        let root = FileManager.default.urls(for:.cachesDirectory,in:.userDomainMask)[0].appendingPathComponent("LookbackCI",isDirectory:true)
        try FileManager.default.createDirectory(at:root,withIntermediateDirectories:true)
        try Data().write(to:root.appendingPathComponent(name+".ready"))
        for _ in 0..<100 { if FileManager.default.fileExists(atPath:root.appendingPathComponent(name+".captured").path) { return }; try await Task.sleep(nanoseconds:100_000_000) }
        XCTFail("Native screenshot was not captured: \(name)")
    }
    func cropPixels(_ image: CGImage,rect: CGRect) throws -> [UInt8] {
        guard let crop = image.cropping(to:rect.integral),let context = CGContext(data:nil,width:128,height:96,bitsPerComponent:8,bytesPerRow:512,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue) else { throw NSError(domain:"PixelCompare",code:1) }
        context.interpolationQuality = .high; context.draw(crop,in:CGRect(x:0,y:0,width:128,height:96))
        return Array(UnsafeBufferPointer(start:context.data!.assumingMemoryBound(to:UInt8.self),count:128*96*4))
    }
    func testNativeMovieAndCancellation() async throws {
        let web = try await webView(); try await ready(web); try await fixture(web)
        guard let info = try await js(web,"return await LookbackReleaseTest.movieSmoke();") as? [String:Any],let uri = info["fileUrl"] as? String,let url = URL(string:uri),let reference = info["referenceUrl"] as? String,let refURL = URL(string:reference) else { XCTFail("Native video result missing"); return }
        XCTAssertEqual(info["sourceUnchanged"] as? Bool,true)
        let movie = AVURLAsset(url:url),tracks = try await movie.loadTracks(withMediaType:.video); XCTAssertEqual(tracks.count,1)
        guard let track = tracks.first else { return }
        let dimensions = try await track.load(.naturalSize),duration = try await movie.load(.duration).seconds,fps = try await track.load(.nominalFrameRate)
        XCTAssertGreaterThanOrEqual(dimensions.width,1620); XCTAssertEqual(fps,30,accuracy:0.01)
        let timing = info["timing"] as? [String:Any],frames = timing?["frames"] as? Int ?? 0
        XCTAssertEqual(duration,Double(frames)/30,accuracy:0.07)
        let generator = AVAssetImageGenerator(asset:movie); generator.appliesPreferredTrackTransform = true; generator.requestedTimeToleranceBefore = .zero; generator.requestedTimeToleranceAfter = .zero
        let cg = try generator.copyCGImage(at:CMTime(value:Int64(frames-3),timescale:30),actualTime:nil),decoded = UIImage(cgImage:cg)
        let output = FileManager.default.urls(for:.cachesDirectory,in:.userDomainMask)[0].appendingPathComponent("LookbackCI",isDirectory:true); try FileManager.default.createDirectory(at:output,withIntermediateDirectories:true)
        try? FileManager.default.removeItem(at:output.appendingPathComponent("native-movie.mp4")); try FileManager.default.copyItem(at:url,to:output.appendingPathComponent("native-movie.mp4"))
        try? FileManager.default.removeItem(at:output.appendingPathComponent("reference.png")); try FileManager.default.copyItem(at:refURL,to:output.appendingPathComponent("reference.png")); try decoded.pngData()?.write(to:output.appendingPathComponent("decoded.png"))
        guard let referenceImage = UIImage(contentsOfFile:refURL.path)?.cgImage,let probe = info["probe"] as? [String:Double] else { XCTFail("Reference image missing"); return }
        let rect = CGRect(x:probe["x"]!,y:probe["y"]!,width:probe["width"]!,height:probe["height"]!),scale = CGFloat(cg.width)/CGFloat(referenceImage.width)
        let a = try cropPixels(referenceImage,rect:rect),b = try cropPixels(cg,rect:CGRect(x:rect.minX*scale,y:rect.minY*scale,width:rect.width*scale,height:rect.height*scale))
        var total = 0.0
        for index in stride(from:0,to:a.count,by:4) { for channel in 0..<3 { total += abs(Double(a[index+channel])-Double(b[index+channel])) } }
        let difference = total / Double(128*96*3)
        XCTAssertLessThan(difference,8,"Native movie crop should match the browser's original-source render")
        let metadata: [String:Any] = ["width":Double(dimensions.width),"height":Double(dimensions.height),"fps":Double(fps),"duration":duration,"frames":frames,"originalPreserved":true,"photoPixelMeanAbsoluteError":difference]
        try JSONSerialization.data(withJSONObject:metadata,options:.prettyPrinted).write(to:output.appendingPathComponent("video.json"))
        let cancelled = try await js(web,"return await LookbackReleaseTest.cancelSmoke();") as? Bool
        XCTAssertEqual(cancelled,true)
        web.reload(); try await Task.sleep(nanoseconds:500_000_000); try await ready(web); try await capture("home")
        _ = try await js(web,"document.querySelector('[data-action=open]')?.click(); return true;")
        for _ in 0..<120 {
            if (try? await web.evaluateJavaScript("Boolean(window.__sofar?.page==='studio' && document.querySelector('[data-scene]')?.onclick)")) as? Bool == true { break }
            try await Task.sleep(nanoseconds:100_000_000)
        }
        try await capture("editor")
    }

}
