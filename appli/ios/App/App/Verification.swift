#if DEBUG
import SwiftUI
import UIKit

/// Contrôle automatique lancé par la fabrication (GOPEAK_VERIF=1) : passe par le vrai lien
/// site -> Swift -> groupe partagé, puis dessine le widget dans des images.
enum Verification {
    @available(iOS 16.0, *)
    @MainActor static func lancer(_ evaluer: @escaping (String) -> Void) async {
        let jours = Semaine.jours(Date())
        let habitudes = [("Musculation", [0, 1, 3, 4]), ("Sommeil", [0, 1, 2, 3]), ("Hydratation", [0, 2, 3]), ("Objectif alimentation", [1, 2, 4]), ("Créatine", [0, 1, 2, 3, 4])]
            .map { nom, j in ["name": nom, "target": 5, "days": j.map { jours[$0] }] as [String: Any] }
        guard let json = try? JSONSerialization.data(withJSONObject: ["week": jours[0], "habits": habitudes]) else { return }
        try? await Task.sleep(nanoseconds: 8_000_000_000)
        evaluer("window.__native.widget(\(String(decoding: json, as: UTF8.self)))")
        try? await Task.sleep(nanoseconds: 3_000_000_000)
        let lue = Semaine.lire()
        let dossier = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        try? "habitudes lues : \(lue?.habits.count ?? -1)".write(to: dossier.appendingPathComponent("verif.txt"), atomically: true, encoding: .utf8)
        for (nom, largeur, large) in [("petit", 158.0, false), ("moyen", 338.0, true)] {
            let vue = GrilleHabitudes(semaine: lue, date: Date(), large: large).padding(16).frame(width: largeur, height: 158)
                .background(Color.white).environment(\.colorScheme, .light)
            let rendu = ImageRenderer(content: vue)
            rendu.scale = 3
            try? rendu.uiImage?.pngData()?.write(to: dossier.appendingPathComponent("widget-\(nom).png"))
        }
    }
}
#endif
