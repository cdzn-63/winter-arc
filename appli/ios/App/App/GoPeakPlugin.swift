import AuthenticationServices
import Capacitor
import UIKit
import UserNotifications
import WidgetKit

/// Fonctions iPhone appelées par natif.js.
@objc(GoPeakPlugin)
public class GoPeakPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "GoPeakPlugin"
    public let jsName = "GoPeak"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "widget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "repos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reposStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "partager", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connexion", returnType: CAPPluginReturnPromise)
    ]

    private let reposId = "gopeak.repos"
    private var reposNumero = 0
    private var session: ASWebAuthenticationSession?

    /// Garde les habitudes de la semaine pour le widget, puis le redessine. Texte vide : efface.
    @objc func widget(_ call: CAPPluginCall) {
        Semaine.enregistrer(call.getString("data") ?? "")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    /// Prévient à la fin du repos, même écran verrouillé.
    @objc func repos(_ call: CAPPluginCall) {
        let secondes = call.getDouble("secondes") ?? 0
        DispatchQueue.main.async {
            self.reposNumero += 1
            let numero = self.reposNumero
            let centre = UNUserNotificationCenter.current()
            centre.removePendingNotificationRequests(withIdentifiers: [self.reposId])
            guard secondes >= 1 else { call.resolve(); return }
            let fin = Date().addingTimeInterval(secondes)
            centre.requestAuthorization(options: [.alert, .sound]) { accord, _ in
                DispatchQueue.main.async {
                    // le repos a pu être arrêté ou changé pendant la demande d'autorisation
                    let reste = fin.timeIntervalSinceNow
                    guard accord, numero == self.reposNumero, reste >= 1 else { call.resolve(); return }
                    let contenu = UNMutableNotificationContent()
                    contenu.title = "Repos terminé"
                    contenu.body = "C'est reparti pour la série suivante."
                    contenu.sound = .default
                    let quand = UNTimeIntervalNotificationTrigger(timeInterval: reste, repeats: false)
                    centre.add(UNNotificationRequest(identifier: self.reposId, content: contenu, trigger: quand)) { _ in call.resolve() }
                }
            }
        }
    }

    @objc func reposStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.reposNumero += 1
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [self.reposId])
            call.resolve()
        }
    }

    @objc func partager(_ call: CAPPluginCall) {
        guard let nom = call.getString("nom"), let texte = call.getString("texte") else { call.reject("vide"); return }
        let fichier = FileManager.default.temporaryDirectory.appendingPathComponent((nom as NSString).lastPathComponent)
        do { try texte.write(to: fichier, atomically: true, encoding: .utf8) } catch { call.reject("ecriture"); return }
        DispatchQueue.main.async {
            guard let vue = self.bridge?.viewController else { call.reject("vue"); return }
            let feuille = UIActivityViewController(activityItems: [fichier], applicationActivities: nil)
            feuille.popoverPresentationController?.sourceView = vue.view
            feuille.popoverPresentationController?.sourceRect = CGRect(x: vue.view.bounds.midX, y: vue.view.bounds.midY, width: 0, height: 0)
            feuille.popoverPresentationController?.permittedArrowDirections = []
            feuille.completionWithItemsHandler = { _, fait, _, _ in
                try? FileManager.default.removeItem(at: fichier)
                call.resolve(["fait": fait])
            }
            vue.present(feuille, animated: true)
        }
    }

    /// Google refuse de se connecter dans la page de l'appli : on passe par la fenêtre sécurisée d'Apple.
    @objc func connexion(_ call: CAPPluginCall) {
        guard let texte = call.getString("url"), let url = URL(string: texte), url.scheme == "https",
              let schema = call.getString("schema") else { call.reject("adresse"); return }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: schema) { retour, erreur in
                self.session = nil
                if let retour = retour { call.resolve(["url": retour.absoluteString]) } else { call.reject(erreur?.localizedDescription ?? "annule") }
            }
            session.presentationContextProvider = self
            self.session = session
            if !session.start() { self.session = nil; call.reject("ouverture") }
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }
}
