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

private func bar(_ s: IslandAttributes.ContentState) -> some View {
    ProgressView(timerInterval: s.start...s.end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        .tint(shade(s.kind).mid)
}

// The system bar fills by itself; the mask cuts it into five blocks.
private struct Blocks: View {
    let s: IslandAttributes.ContentState

    var body: some View {
        ZStack {
            shade(s.kind).mid.opacity(0.3)
            bar(s).scaleEffect(x: 1, y: 6)
        }
        .frame(height: 18)
        .mask(HStack(spacing: 4) { ForEach(0..<5, id: \.self) { _ in RoundedRectangle(cornerRadius: 5) } })
    }
}

private struct Card: View {
    let s: IslandAttributes.ContentState

    // Countdown text takes all the width it is offered, so size it from a hidden sample.
    private var sample: String {
        let t = s.end.timeIntervalSince(s.start)
        return t >= 3600 ? "0:00:00" : t >= 600 ? "00:00" : "0:00"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .lastTextBaseline, spacing: 6) {
                Text(sample).font(title(60)).monospacedDigit().lineLimit(1).hidden()
                    .overlay(alignment: .trailing) {
                        countdown(s).font(title(60)).monospacedDigit().lineLimit(1)
                            .multilineTextAlignment(.trailing).foregroundStyle(shade(s.kind).soft)
                    }
                Text("left").font(title(22)).foregroundStyle(shade(s.kind).soft)
                Spacer(minLength: 8)
                Text(s.name).font(title(22)).foregroundStyle(.white).lineLimit(2)
                    .multilineTextAlignment(.trailing)
            }
            Blocks(s: s)
            if !s.timer && !s.next.isEmpty {
                Text("Next: " + s.next).font(sans(13)).foregroundStyle(shade(s.kind).soft)
            }
        }
    }
}


struct IslandLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: IslandAttributes.self) { context in
            Card(s: context.state).padding(16).activityBackgroundTint(.black)
                .widgetURL(lineup)
        } dynamicIsland: { context in
            let s = context.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) { Card(s: s).padding(.horizontal, 4) }
            } compactLeading: {
                // A timer puts its name and countdown on the wings; a block shows its bar and what is next.
                if s.timer {
                    Text(s.name).font(sans(13)).foregroundStyle(shade(s.kind).soft)
                        .lineLimit(1).frame(maxWidth: 70, alignment: .leading)
                } else {
                    bar(s).frame(width: 44)
                }
            } compactTrailing: {
                if s.timer || s.next.isEmpty {
                    countdown(s).font(sans(14)).monospacedDigit().multilineTextAlignment(.trailing)
                        .foregroundStyle(shade(s.kind).soft).frame(width: 54)
                } else {
                    Text(s.next.prefix(1).uppercased() + s.next.dropFirst()).font(sans(13))
                        .foregroundStyle(shade(s.kind).soft).lineLimit(1).frame(maxWidth: 70, alignment: .trailing)
                }
            } minimal: {
                Circle().fill(shade(s.kind).mid).frame(width: 12, height: 12)
            }
            .widgetURL(lineup)
        }
    }
}

private let lineup = URL(string: "island://lineup")
