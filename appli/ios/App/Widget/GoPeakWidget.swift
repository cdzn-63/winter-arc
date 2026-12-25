import SwiftUI
import WidgetKit

struct Moment: TimelineEntry {
    let date: Date
    let semaine: Semaine?
}

struct Fournisseur: TimelineProvider {
    private let exemple = Semaine(week: "", habits: ["Musculation", "Sommeil", "Hydratation"].map {
        Semaine.Habitude(name: $0, target: 5, days: Array(Semaine.jours(Date()).prefix(3)))
    })

    func placeholder(in context: Context) -> Moment { Moment(date: Date(), semaine: exemple) }

    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) {
        completion(Moment(date: Date(), semaine: Semaine.lire() ?? (context.isPreview ? exemple : nil)))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        // redessiné à chaque changement dans l'appli, et à minuit pour le nouveau jour
        let semaine = Semaine.lire(), maintenant = Date()
        let minuit = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: maintenant)) ?? maintenant.addingTimeInterval(86400)
        completion(Timeline(entries: [Moment(date: maintenant, semaine: semaine), Moment(date: minuit, semaine: semaine)], policy: .atEnd))
    }
}

struct VueWidget: View {
    @Environment(\.widgetFamily) private var taille
    let moment: Moment

    var body: some View {
        let grille = GrilleHabitudes(semaine: moment.semaine, date: moment.date, large: taille != .systemSmall)
        if #available(iOS 17.0, *) {
            grille.containerBackground(for: .widget) { Color(.systemBackground) }
        } else {
            grille.padding().background(Color(.systemBackground))
        }
    }
}

@main
struct GoPeakWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "habitudes", provider: Fournisseur()) { VueWidget(moment: $0) }
            .configurationDisplayName("Mes habitudes")
            .description("Tes habitudes de la semaine, jour par jour.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
