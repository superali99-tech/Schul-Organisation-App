import UIKit
import WebKit

/// Zeigt die Web-Oberfläche aus dem App-Paket an. Alle Daten bleiben im Speicher der App auf dem Gerät.
final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandler {
    private var webView: WKWebView!
    private var loaded = false
    private var pending: [String] = []
    private var downloadURL: URL?

    override func loadView() {
        let config = WKWebViewConfiguration()
        // Eigene Adresse app://schulplan/… – damit bleibt der Speicher (localStorage) dauerhaft erhalten
        config.setURLSchemeHandler(LocalSchemeHandler(), forURLScheme: LocalSchemeHandler.scheme)
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        // Kennzeichen für die Web-Oberfläche: läuft in der iPhone-/iPad-App
        config.userContentController.addUserScript(WKUserScript(source: "window.SCHULPLAN_IOS = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        // Drucken (Designstudio, Listen, Pläne): window.print() öffnet den iOS-Druckdialog
        config.userContentController.add(self, name: "schulplanPrint")
        config.userContentController.addUserScript(WKUserScript(source: "window.print = function () { try { window.webkit.messageHandlers.schulplanPrint.postMessage(document.title || 'Schulplan'); } catch (e) {} };", injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never // Ränder (Notch, Home-Balken) regelt das CSS
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        if #available(iOS 16.4, *) { webView.isInspectable = true }
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        start()
    }

    private func start() {
        webView.load(URLRequest(url: URL(string: "\(LocalSchemeHandler.scheme)://schulplan/index.html")!))
    }

    /// iOS beendet die Oberfläche im Hintergrund, wenn der Speicher knapp wird. Ohne Neustart bliebe der Bildschirm weiß.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loaded = false
        start()
    }

    /// Text (Datei-Inhalt oder Link) an die App geben – wie „Teilen mit“ unter Android.
    func deliver(_ text: String) {
        guard loaded else { pending.append(text); return }
        guard let data = try? JSONEncoder().encode(text), let js = String(data: data, encoding: .utf8) else { return }
        webView.evaluateJavaScript("typeof App !== 'undefined' && App.onIncoming && App.onIncoming(\(js))", completionHandler: nil)
    }

    // MARK: Navigation
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = true
        let queued = pending
        pending.removeAll()
        queued.forEach(deliver)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if navigationAction.shouldPerformDownload { decisionHandler(.download); return }
        guard let url = navigationAction.request.url, let scheme = url.scheme?.lowercased() else { decisionHandler(.cancel); return }
        if [LocalSchemeHandler.scheme, "about", "blob", "data"].contains(scheme) { decisionHandler(.allow); return }
        // Internetseiten, E-Mail (mailto:), Telefon (tel:) und Videoräume öffnen außerhalb der App
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    // window.open(…) und target="_blank"
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { UIApplication.shared.open(url) }
        return nil
    }

    // Kamera für QR-Codes, Mikrofon für Sprachnachrichten – iOS fragt beim ersten Mal selbst nach
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(.grant)
    }

    // MARK: Drucken
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "schulplanPrint" else { return }
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = (message.body as? String) ?? "Schulplan"
        let pc = UIPrintInteractionController.shared
        pc.printInfo = info
        pc.printFormatter = webView.viewPrintFormatter()
        let done: UIPrintInteractionController.CompletionHandler = { [weak self] _, _, _ in
            self?.webView.evaluateJavaScript("window.App && App.onPrintDone && App.onPrintDone()", completionHandler: nil)
        }
        if UIDevice.current.userInterfaceIdiom == .pad {
            pc.present(from: CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1), in: view, animated: true, completionHandler: done)
        } else {
            pc.present(animated: true, completionHandler: done)
        }
    }

    // MARK: Dialoge (alert/confirm/prompt)
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Abbrechen", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Abbrechen", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        present(a, animated: true)
    }

    // MARK: Downloads (Sicherungen, Kalender, CSV, Update-Dateien) → Teilen-Menü
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
                  completionHandler: @escaping (URL?) -> Void) {
        let name = suggestedFilename.isEmpty ? "Schulplan-Datei" : suggestedFilename
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        try? FileManager.default.removeItem(at: url)
        downloadURL = url
        completionHandler(url)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let url = downloadURL else { return }
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(sheet, animated: true)
    }
}
