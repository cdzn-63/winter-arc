import SwiftUI

/// La grille : une ligne par habitude, un carré rouge par jour coché, aujourd'hui en gras.
struct GrilleHabitudes: View {
    let semaine: Semaine?
    let date: Date
    let large: Bool

    private let rouge = Color(red: 1, green: 0.23, blue: 0.19)
    private let lettres = ["L", "M", "M", "J", "V", "S", "D"]

    var body: some View {
        let jours = Semaine.jours(date), ici = Semaine.texte(date)
        let habitudes = Array((semaine?.habits ?? []).prefix(8))
        if habitudes.isEmpty {
            VStack(alignment: .leading, spacing: 6) {
                Text("Mes habitudes").font(.headline)
                Text("Ouvre GoPeak pour les afficher ici.").font(.caption).foregroundColor(.secondary)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        } else {
            GeometryReader { zone in
                let ligne = min(zone.size.height / CGFloat(habitudes.count + 1), large ? 24 : 22)
                let carre = min(ligne - 3, large ? 18 : 8.5)
                let ecart: CGFloat = large ? 2 : 1.5
                VStack(spacing: 0) {
                    HStack(spacing: ecart) {
                        Text("Habitudes").font(.system(size: large ? 13 : 10, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
                        Spacer(minLength: 2)
                        ForEach(0..<7, id: \.self) { i in
                            let auj = jours[i] == ici
                            Text(lettres[i])
                                .font(.system(size: large ? 11 : 8, weight: auj ? .heavy : .regular))
                                .foregroundColor(auj ? .primary : .secondary)
                                .frame(width: carre)
                        }
                    }
                    .frame(height: ligne)
                    ForEach(Array(habitudes.enumerated()), id: \.offset) { _, habitude in
                        HStack(spacing: ecart) {
                            Text(habitude.name).font(.system(size: large ? 13 : 10)).lineLimit(1).minimumScaleFactor(large ? 1 : 0.8)
                            Spacer(minLength: 2)
                            ForEach(0..<7, id: \.self) { i in
                                RoundedRectangle(cornerRadius: carre * 0.28)
                                    .fill(habitude.days.contains(jours[i]) ? rouge : Color.primary.opacity(0.13))
                                    .frame(width: carre, height: carre)
                            }
                        }
                        .frame(height: ligne)
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel("\(habitude.name), \(habitude.days.filter(jours.contains).count) jours sur \(habitude.target)")
                    }
                }
                .frame(maxHeight: .infinity, alignment: .center)
            }
        }
    }
}
