import SwiftUI
import WebKit

// The life web app, full screen. Cookies are kept, so she signs in once.
final class Web: NSObject, WKNavigationDelegate, WKUIDelegate {
    static let shared = Web()

    lazy var view: WKWebView = {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .black
        web.allowsBackForwardNavigationGestures = true
        web.load(URLRequest(url: Planner.site))
        return web
    }()

    func showPlanner() {
        if view.url?.host == Planner.site.host && !view.isLoading {
            view.evaluateJavaScript("location.hash='planner'")
        } else {
            view.load(URLRequest(url: URL(string: "#planner", relativeTo: Planner.site)!))
        }
    }

    // Keep the sign-in cookie for the planner feed, which runs without the web view.
    func refresh() {
        view.configuration.websiteDataStore.httpCookieStore.getAllCookies { cookies in
            let session = cookies.first { $0.name == "s" && $0.domain == Planner.site.host }?.value
            UserDefaults.standard.set(session, forKey: "session")
            if session != nil { Task { try? await Planner.update() } }
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { refresh() }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.allow) }
        let web = url.scheme == "https" || url.scheme == "http"
        let outside = web && url.host != Planner.site.host && (action.navigationType == .linkActivated || action.targetFrame == nil)
        let otherApp = !web && !["about", "blob", "data"].contains(url.scheme ?? "")
        if outside || otherApp {
            UIApplication.shared.open(url)
            return decisionHandler(.cancel)
        }
        decisionHandler(.allow)
    }

    // New windows: outside links were already sent to Safari above.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if action.request.url?.host == Planner.site.host { webView.load(action.request) }
        return nil
    }

    private func present(_ alert: UIAlertController) -> Bool {
        var top = view.window?.rootViewController
        while let next = top?.presentedViewController { top = next }
        top?.present(alert, animated: true)
        return top != nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        if !present(alert) { completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        if !present(alert) { completionHandler(false) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        alert.addTextField { $0.text = defaultText }
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(alert.textFields?.first?.text) })
        if !present(alert) { completionHandler(nil) }
    }
}

struct WebScreen: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView { Web.shared.view }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
