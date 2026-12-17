import XCTest
import WebKit
import UIKit
import Photos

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
        let snapshot = try await web.takeSnapshot(configuration:nil)
        let shot = XCTAttachment(image:snapshot); shot.name="Lookback native startup"; shot.lifetime = .keepAlways; add(shot)
    }
}
