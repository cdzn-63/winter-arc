import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GoPeakPlugin())
        #if DEBUG
        if ProcessInfo.processInfo.environment["GOPEAK_VERIF"] == "1", #available(iOS 16.0, *) {
            Task { @MainActor in
                await Verification.lancer { [weak self] js in self?.webView?.evaluateJavaScript(js, completionHandler: nil) }
            }
        }
        #endif
    }
}
