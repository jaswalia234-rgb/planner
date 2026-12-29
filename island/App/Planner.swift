import ActivityKit
import AppIntents
import Foundation

// Puts the planner's current block on the island, using the web app's own /api/day.
enum Planner {
    static let site = URL(string: "https://jasmine-life.jaswalia234.workers.dev/")!

    enum Problem: Error, CustomLocalizedStringResourceConvertible {
        case signedOut, server
        var localizedStringResource: LocalizedStringResource {
            self == .signedOut ? "Open Life and sign in first." : "Life could not reach the planner."
        }
    }

    private struct Row: Decodable {
        var id: String?, title: String?, start: String?, end: String?, kind: String?, preset: String?
        var source: String?, course: String?, type: String?, cat: String?, date: String?
        var len: Double?
    }
    private struct Day: Decodable {
        var blocks: [Row], classes: [Row], events: [Row]?, todos: [Row]?, hidden: [String]?
    }
    private struct Item {
        var name: String, start: Date, end: Date, kind: String, rank: Int
    }

    // The same timer the web app and Mac use, so a name or kind chosen here shows everywhere.
    @discardableResult
    static func focus(_ body: [String: Any]? = nil) async throws -> [String: Any]? {
        guard let cookie = UserDefaults.standard.string(forKey: "session") else { throw Problem.signedOut }
        var request = URLRequest(url: URL(string: "api/focus", relativeTo: site)!,
                                 cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.setValue("s=" + cookie, forHTTPHeaderField: "Cookie")
        request.httpShouldHandleCookies = false
        if let body {
            request.httpMethod = "POST"
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode
        if status == 401 { throw Problem.signedOut }
        guard status == 200 else { throw Problem.server }
        return (try JSONSerialization.jsonObject(with: data) as? [String: Any])?["tm"] as? [String: Any]
    }

    // A timer started or stopped anywhere else takes over, or leaves, the island.
    static func syncTimer() async throws {
        let t = try await focus()
        if let t, t["run"] as? Int == 1, let left = t["left"] as? Double, left > 0, let tot = t["tot"] as? Double {
            let start = Date().addingTimeInterval(left - tot)
            let old = IslandStore.current
            try await IslandStore.show(.init(name: t["n"] as? String ?? "Timer", start: start,
                end: start.addingTimeInterval(tot), kind: old?.timer == true && old?.name == t["n"] as? String ? old!.kind : "study",
                next: "", timer: true))
        } else {
            try await IslandStore.stopTimer()
        }
    }

    static func update() async throws {
        guard let cookie = UserDefaults.standard.string(forKey: "session") else { throw Problem.signedOut }
        let now = Date()
        var request = URLRequest(url: URL(string: "api/day?d=" + ukDay(now), relativeTo: site)!,
                                 cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.setValue("s=" + cookie, forHTTPHeaderField: "Cookie")
        request.httpShouldHandleCookies = false
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode
        if status == 401 { throw Problem.signedOut }
        guard status == 200 else { throw Problem.server }
        let items = items(try JSONDecoder().decode(Day.self, from: data))

        let current = items.filter { $0.start <= now && now < $0.end }
            .min { $0.rank != $1.rank ? $0.rank < $1.rank : $0.start > $1.start }
        guard let c = current else {
            UserDefaults.standard.removeObject(forKey: "block")
            if let t = IslandStore.current, t.timer, t.end > now { return }
            await IslandStore.clear()
            return
        }
        let next = items.filter { $0.start >= c.end && ukDay($0.start) == ukDay(now) }
            .min { $0.start != $1.start ? $0.start < $1.start : $0.rank < $1.rank }
        try await IslandStore.show(.init(name: c.name, start: c.start, end: c.end, kind: c.kind, next: next?.name ?? ""))
    }

    private static func items(_ day: Day) -> [Item] {
        var out: [Item] = []
        func add(_ r: Row, _ name: String, _ kind: String, _ rank: Int, start: String? = nil) {
            guard let s = date(start ?? r.start) else { return }
            var e = date(r.end) ?? s.addingTimeInterval((r.len ?? 60) * 60)
            if e <= s || e.timeIntervalSince(s) > 86400 { e = s.addingTimeInterval(3600) }
            out.append(Item(name: name, start: s, end: e, kind: kind, rank: rank))
        }
        for b in day.blocks {
            add(b, b.title ?? "", kinds[b.kind ?? ""] ?? kindOf((b.title ?? "") + " " + (b.preset ?? "")), 0)
        }
        // A class already copied into the planner, or hidden, is skipped.
        let seen = Set(day.blocks.compactMap { b -> String? in
            guard let s = b.source, s.hasPrefix("tt:") else { return nil }
            return s.dropFirst(3).prefix { $0 != "|" }.replacingOccurrences(of: "-", with: "")
        })
        let hidden = Set(day.hidden ?? [])
        for c in day.classes {
            let id = (c.id ?? "").replacingOccurrences(of: "-", with: "")
            guard !seen.contains(id), let s = date(c.start),
                  !hidden.contains(id + "|all"), !hidden.contains(id + "|" + ukDay(s)) else { continue }
            let name = [c.course, c.type].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " ")
            add(c, name.isEmpty ? c.title ?? "class" : name, "uni", 1)
        }
        for e in day.events ?? [] { add(e, e.title ?? "event", "social", 2) }
        for t in day.todos ?? [] where (t.date?.count ?? 0) > 10 {
            add(t, t.title ?? "", ["uni": "uni", "career": "career", "tutoring": "study"][t.cat ?? ""] ?? "self", 3, start: t.date)
        }
        return out
    }

    // The same names and word rules as the web app.
    private static let kinds = ["Self": "self", "Uni": "uni", "Career": "career", "Tutoring": "study", "Meals": "meals",
                                "Social": "social", "Rest": "rest", "Travel": "travel", "Exercise": "exercise", "Other": "other"]

    private static func kindOf(_ text: String) -> String {
        let rules = [("study|revision|library|brain|lecture|class|seminar|uni\\b", "uni"), ("lunch|dinner|breakfast|meal", "meals"),
                     ("gym|walk|run\\b", "exercise"), ("family|friend|social", "social"), ("wind|rest|break|sleep|bed", "rest"),
                     ("bus|train|travel", "travel"), ("career|intern|apply", "career"), ("tutor", "study")]
        return rules.first { text.lowercased().range(of: $0.0, options: .regularExpression) != nil }?.1 ?? "self"
    }

    private static func date(_ text: String?) -> Date? {
        guard let text, text.count > 10 else { return nil }
        let iso = ISO8601DateFormatter()
        if let d = iso.date(from: text) { return d }
        iso.formatOptions.insert(.withFractionalSeconds)
        if let d = iso.date(from: text) { return d }
        let plain = DateFormatter()
        plain.locale = Locale(identifier: "en_US_POSIX")
        plain.timeZone = TimeZone(identifier: "Europe/London")
        for format in ["yyyy-MM-dd'T'HH:mm:ss.SSS", "yyyy-MM-dd'T'HH:mm:ss", "yyyy-MM-dd'T'HH:mm"] {
            plain.dateFormat = format
            if let d = plain.date(from: text) { return d }
        }
        return nil
    }

    private static func ukDay(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "Europe/London")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: date)
    }
}

struct UpdateFromPlanner: LiveActivityIntent {
    static var title: LocalizedStringResource = "Update island from planner"

    func perform() async throws -> some IntentResult {
        try await Planner.update()
        return .result()
    }
}
