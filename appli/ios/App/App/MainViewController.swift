import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GoPeckPlugin())
        #if DEBUG
        if ProcessInfo.processInfo.environment["GOPECK_VERIF"] == "1" {
            Task { @MainActor in
                if let page = webView { await Verification.lancer(page) }
            }
        }
        #endif
    }
}
