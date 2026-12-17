// Schulplan für iPhone und iPad – dünne Hülle um die Web-Oberfläche (www).
// Dieselbe Datei dient für „Schulplan“ und „Schulplan Kids“; welche App es ist,
// steht in www/js/edition-flag.js (wird beim Bauen von ios/prepare-www.sh gesetzt).
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    private let web = WebViewController()

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = web
        window?.makeKeyAndVisible()
        return true
    }

    // Dateien, die mit „Öffnen in …“ an die App gegeben werden (Updates, Team-Dateien, Sicherungen)
    func application(_ app: UIApplication, open url: URL,
                     options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        if url.isFileURL {
            let scoped = url.startAccessingSecurityScopedResource()
            defer { if scoped { url.stopAccessingSecurityScopedResource() } }
            guard let data = try? Data(contentsOf: url), let text = String(data: data, encoding: .utf8) else { return false }
            web.deliver(text)
            return true
        }
        // Links wie schulorga://… bzw. schulplankids://…
        web.deliver(url.absoluteString)
        return true
    }
}
