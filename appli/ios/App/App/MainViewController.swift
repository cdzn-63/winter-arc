import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GoPeakPlugin())
        #if DEBUG
        if ProcessInfo.processInfo.environment["GOPEAK_VERIF"] == "1" {
            Task { @MainActor in
                if let page = webView { await Verification.lancer(page) }
            }
        }
        #endif
    }
}
