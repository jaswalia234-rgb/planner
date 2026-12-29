import SwiftUI
import UserNotifications

@main
struct IslandApp: App {
    var body: some Scene {
        WindowGroup { Main() }
    }
}

struct Main: View {
    @State private var timer = false
    @ObservedObject private var web = Web.shared
    @Environment(\.scenePhase) private var phase

    var body: some View {
        WebScreen()
            .background(Color.black.ignoresSafeArea())
            .overlay(alignment: .bottomTrailing) {
                if !web.sheetOpen { Button { timer = true } label: {
                    Image(systemName: "timer").font(.system(size: 17, weight: .semibold))
                        .frame(width: 40, height: 40).background(.ultraThinMaterial, in: Circle())
                }
                .tint(.primary).accessibilityLabel("Timer")
                .padding(.trailing, 12).padding(.bottom, 84) }
            }
            .sheet(isPresented: $timer) { Home { timer = false; Web.shared.show("focus") }.presentationDragIndicator(.visible) }
            // A tap on the island opens island://lineup: show the planner.
            .onOpenURL { _ in timer = false; Web.shared.showPlanner() }
            .onChange(of: phase) { if phase == .active { Web.shared.refresh() } }
            .task {
                _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])
                await IslandStore.remindBeforeExpiry()
            }
    }
}

struct Home: View {
    var started: () -> Void = {}
    @State private var name = ""
    @State private var minutes = 25
    @State private var kind = "study"
    @State private var problem = ""
    private let kinds = ["uni", "study", "self", "social", "meals", "career", "exercise", "rest", "travel", "other"]

    var body: some View {
        VStack(spacing: 16) {
            Text("Timer").font(title(40))
            TextField("Name", text: $name)
                .padding(12).background(shade(kind).mid.opacity(0.2), in: RoundedRectangle(cornerRadius: 14))
            Stepper("\(minutes) min", value: $minutes, in: 1...480, step: minutes < 10 ? 1 : 5)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 5), spacing: 10) {
                ForEach(kinds, id: \.self) { k in
                    Button { kind = k } label: {
                        VStack(spacing: 4) {
                            Circle().fill(shade(k).mid).frame(width: 28, height: 28)
                                .overlay(Circle().stroke(.primary, lineWidth: k == kind ? 2 : 0))
                            Text(k).font(sans(12)).foregroundStyle(.primary)
                        }
                    }
                }
            }
            Button("Start") { start() }.buttonStyle(.borderedProminent)
            Button("Stop timer") {
                Task {
                    do { try await Planner.focus(["a": "cancel"]); try await IslandStore.stopTimer() }
                    catch { problem = "\(error)" }
                }
            }
            Text(problem).font(sans(14))
        }
        .padding(24)
        .font(sans(17))
        .tint(shade(kind).mid)
    }

    private func start() {
        Task {
            let now = Date()
            do {
                let n = name.isEmpty ? "Timer" : name
                try await Planner.focus(["a": "start", "id": "t\(Int(now.timeIntervalSince1970 * 1000))", "n": n, "tot": minutes * 60])
                try await IslandStore.show(.init(name: n, start: now,
                    end: now.addingTimeInterval(Double(minutes) * 60), kind: kind, next: "", timer: true))
                problem = ""
                name = ""
                started()
            } catch { problem = error.localizedDescription }
        }
    }
}
