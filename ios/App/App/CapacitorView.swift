import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        LookbackBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Tells the web UI which language the app runs in (Korean or English). It follows the app's own localization,
/// so the iOS per-app language (Settings › Lookback › Language) applies to the web screens and permission prompts alike.
final class LookbackBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        let lang = (Bundle.main.preferredLocalizations.first ?? "en").hasPrefix("ko") ? "ko" : "en"
        let script = WKUserScript(source: "window.__lookbackLang='\(lang)';", injectionTime: .atDocumentStart, forMainFrameOnly: true)
        bridge?.webView?.configuration.userContentController.addUserScript(script)
    }
}
