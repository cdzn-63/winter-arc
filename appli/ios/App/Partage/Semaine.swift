import Foundation

/// Les habitudes de la semaine, écrites par l'appli et lues par le widget.
struct Semaine: Codable {
    struct Habitude: Codable {
        let name: String
        let target: Int
        let days: [String]
    }

    let week: String
    let habits: [Habitude]

    static let groupe = "group.fr.gopeak.app"
    private static let cle = "semaine"

    static func enregistrer(_ json: String) {
        let base = UserDefaults(suiteName: groupe)
        if json.isEmpty { base?.removeObject(forKey: cle) } else { base?.set(json, forKey: cle) }
    }

    static func lire() -> Semaine? {
        guard let json = UserDefaults(suiteName: groupe)?.string(forKey: cle) else { return nil }
        return try? JSONDecoder().decode(Semaine.self, from: Data(json.utf8))
    }

    /// Les sept jours, du lundi au dimanche, de la semaine qui contient cette date (format 2026-12-25).
    static func jours(_ date: Date) -> [String] {
        var calendrier = Calendar(identifier: .iso8601)
        calendrier.timeZone = .current
        guard let lundi = calendrier.dateInterval(of: .weekOfYear, for: date)?.start else { return [] }
        return (0..<7).compactMap { calendrier.date(byAdding: .day, value: $0, to: lundi) }.map(texte)
    }

    static func texte(_ date: Date) -> String {
        let format = DateFormatter()
        format.calendar = Calendar(identifier: .gregorian)
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "yyyy-MM-dd"
        return format.string(from: date)
    }
}
