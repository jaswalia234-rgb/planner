import SwiftUI
import UserNotifications

@main
struct IslandApp: App {
    var body: some Scene {
        WindowGroup { Home() }
    }
}

struct Home: View {
    @State private var problem = ""

    var body: some View {
        VStack(spacing: 16) {
            Text("Island").font(title(40))
            Button("Start 25 minutes") {
                Task {
                    let now = Date()
                    do {
                        try await IslandStore.show(.init(name: "ST206 study", start: now,
                            end: now.addingTimeInterval(1500), kind: "study", next: "Break"))
                        problem = ""
                    } catch { problem = error.localizedDescription }
                }
            }
            .buttonStyle(.borderedProminent)
            Button("Clear") { Task { await IslandStore.clear() } }
            Text(problem).font(sans(14))
        }
        .font(sans(17))
        .tint(shade("self").mid)
        .task {
            _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])
            await IslandStore.remindBeforeExpiry()
        }
    }
}
