import ActivityKit
import SwiftUI
import WidgetKit

@main
struct IslandBundle: WidgetBundle {
    var body: some Widget { IslandLive() }
}

private func countdown(_ s: IslandAttributes.ContentState) -> Text {
    Text(timerInterval: s.start...s.end, countsDown: true)
}

private func dot(_ s: IslandAttributes.ContentState) -> some View {
    Circle().fill(shade(s.kind).mid).frame(width: 12, height: 12)
}

private struct Card: View {
    let s: IslandAttributes.ContentState

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                Text(s.name).font(title(22)).foregroundStyle(.white).lineLimit(1)
                Spacer()
                countdown(s).font(sans(22)).monospacedDigit()
                    .foregroundStyle(shade(s.kind).soft).multilineTextAlignment(.trailing).frame(width: 84)
            }
            ProgressView(timerInterval: s.start...s.end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                .tint(shade(s.kind).mid)
            if !s.next.isEmpty {
                Text(s.next).font(sans(14)).foregroundStyle(shade(s.kind).soft)
            }
        }
    }
}


struct IslandLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: IslandAttributes.self) { context in
            Card(s: context.state).padding(16).activityBackgroundTint(.black)
        } dynamicIsland: { context in
            let s = context.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) { Card(s: s).padding(.horizontal, 4) }
            } compactLeading: {
                HStack(spacing: 5) {
                    dot(s)
                    Text(s.name).font(sans(13)).lineLimit(1).frame(maxWidth: 62, alignment: .leading)
                }
            } compactTrailing: {
                countdown(s).font(sans(14)).monospacedDigit()
                    .foregroundStyle(shade(s.kind).soft).frame(width: 46)
            } minimal: {
                dot(s)
            }
        }
    }
}
