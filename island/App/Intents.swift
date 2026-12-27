import ActivityKit
import AppIntents
import UserNotifications

enum IslandStore {
    // One activity: a timer takes the island over, and the block comes back when it is stopped.
    static func show(_ state: IslandAttributes.ContentState) async throws {
        if !state.timer {
            UserDefaults.standard.set(try? JSONEncoder().encode(state), forKey: "block")
            if let t = current, t.timer, t.end > Date() { return }
        }
        try await put(state)
    }

    static func stopTimer() async throws {
        guard current?.timer == true else { return }
        if let data = UserDefaults.standard.data(forKey: "block"),
           let block = try? JSONDecoder().decode(IslandAttributes.ContentState.self, from: data),
           block.end > Date() {
            try await put(block)
        } else {
            await end()
        }
    }

    static func clear() async {
        UserDefaults.standard.removeObject(forKey: "block")
        await end()
    }

    static var current: IslandAttributes.ContentState? {
        Activity<IslandAttributes>.activities.first(where: { $0.activityState != .ended && $0.activityState != .dismissed })?.content.state
    }

    private static func put(_ state: IslandAttributes.ContentState) async throws {
        let content = ActivityContent(state: state, staleDate: state.end)
        if let live = Activity<IslandAttributes>.activities.first(where: { $0.activityState == .active || $0.activityState == .stale }) {
            await live.update(content)
        } else {
            _ = try Activity.request(attributes: IslandAttributes(), content: content)
        }
        await remindBeforeExpiry()
    }

    private static func end() async {
        for live in Activity<IslandAttributes>.activities {
            await live.end(nil, dismissalPolicy: .immediate)
        }
    }

    // Free signing lasts 7 days: warn 2 days early in case the automatic renewal has not run.
    static func remindBeforeExpiry() async {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url),
              let text = String(data: data, encoding: .isoLatin1),
              let from = text.range(of: "<plist"), let to = text.range(of: "</plist>"),
              let plist = try? PropertyListSerialization.propertyList(
                from: Data(text[from.lowerBound..<to.upperBound].utf8), format: nil) as? [String: Any],
              let expiry = plist["ExpirationDate"] as? Date else { return }
        let wait = expiry.timeIntervalSinceNow - 2 * 86400
        let note = UNMutableNotificationContent()
        note.title = "Island"
        note.body = "Renew before " + expiry.formatted(date: .abbreviated, time: .shortened)
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(wait, 60), repeats: false)
        try? await UNUserNotificationCenter.current().add(
            UNNotificationRequest(identifier: "renew", content: note, trigger: trigger))
    }
}

struct ShowOnIsland: LiveActivityIntent {
    static var title: LocalizedStringResource = "Show on island"

    @Parameter(title: "Name") var name: String
    @Parameter(title: "Minutes", default: 25) var minutes: Int
    @Parameter(title: "Kind", default: "study") var kind: String
    @Parameter(title: "Next", default: "") var next: String

    func perform() async throws -> some IntentResult {
        let now = Date()
        try await IslandStore.show(.init(name: name, start: now,
            end: now.addingTimeInterval(Double(max(minutes, 1)) * 60), kind: kind, next: next))
        return .result()
    }
}

struct ClearIsland: LiveActivityIntent {
    static var title: LocalizedStringResource = "Clear island"

    func perform() async throws -> some IntentResult {
        await IslandStore.clear()
        return .result()
    }
}

struct StartTimer: LiveActivityIntent {
    static var title: LocalizedStringResource = "Start island timer"

    @Parameter(title: "Name") var name: String
    @Parameter(title: "Minutes") var minutes: Int
    @Parameter(title: "Kind", default: "study") var kind: String

    func perform() async throws -> some IntentResult {
        let now = Date()
        try await IslandStore.show(.init(name: name, start: now,
            end: now.addingTimeInterval(Double(max(minutes, 1)) * 60), kind: kind, next: "", timer: true))
        return .result()
    }
}

struct StopTimer: LiveActivityIntent {
    static var title: LocalizedStringResource = "Stop island timer"

    func perform() async throws -> some IntentResult {
        try await IslandStore.stopTimer()
        return .result()
    }
}
