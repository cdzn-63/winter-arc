#if DEBUG
import SwiftUI
import UIKit
import WebKit

/// Contrôle automatique lancé par la fabrication (GOPEAK_VERIF=1) : passe par le vrai lien
/// site -> Swift -> groupe partagé, puis dessine le widget dans des images.
enum Verification {
    @MainActor static func lancer(_ page: WKWebView) async {
        let jours = Semaine.jours(Date())
        let habitudes = [("Musculation", [0, 1, 3, 4]), ("Sommeil", [0, 1, 2, 3]), ("Hydratation", [0, 2, 3]), ("Objectif alimentation", [1, 2, 4]), ("Créatine", [0, 1, 2, 3, 4])]
            .map { nom, j in ["name": nom, "target": 5, "days": j.map { jours[$0] }] as [String: Any] }
        guard let json = try? JSONSerialization.data(withJSONObject: ["week": jours[0], "habits": habitudes]) else { return }
        // 1. le groupe partagé marche-t-il, sans passer par la page ?
        Semaine.enregistrer(String(decoding: json, as: UTF8.self))
        let groupe = Semaine.lire()?.habits.count ?? -1
        Semaine.enregistrer("")
        // 2. le vrai lien depuis la page, une fois celle-ci chargée
        var reponse = "page jamais prête"
        for _ in 0..<60 {
            try? await Task.sleep(nanoseconds: 1_000_000_000)
            let prete = try? await page.evaluateJavaScript("document.readyState === 'complete' && !!window.__native") as? Bool
            guard prete == true else { continue }
            do {
                _ = try await page.callAsyncJavaScript("await window.Capacitor.registerPlugin('GoPeak').widget({ data: donnees }); return 1", arguments: ["donnees": String(decoding: json, as: UTF8.self)], contentWorld: .page)
                reponse = "ok"
            } catch { reponse = "\(error)" }
            break
        }
        let lue = Semaine.lire()
        let dossier = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        for (nom, largeur, large) in [("petit", 158.0, false), ("moyen", 338.0, true)] {
            let vue = GrilleHabitudes(semaine: lue, date: Date(), large: large).padding(16).frame(width: largeur, height: 158)
                .background(Color.white).environment(\.colorScheme, .light)
            let rendu = ImageRenderer(content: vue)
            rendu.scale = 3
            try? rendu.uiImage?.pngData()?.write(to: dossier.appendingPathComponent("widget-\(nom).png"))
        }
        let bilan = "groupe : \(groupe)\nlien : \(reponse)\nhabitudes lues : \(lue?.habits.count ?? -1)\n"
        try? bilan.write(to: dossier.appendingPathComponent("verif.txt"), atomically: true, encoding: .utf8)
    }
}
#endif
