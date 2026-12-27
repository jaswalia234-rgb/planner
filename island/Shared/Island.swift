import ActivityKit
import SwiftUI

struct IslandAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var name: String
        var start: Date
        var end: Date
        var kind: String
        var next: String
        var timer = false
    }
}

// Mid and soft tints from the life app spec (dark mode).
func shade(_ kind: String) -> (mid: Color, soft: Color) {
    let t: [String: (UInt, UInt)] = [
        "uni": (0x907269, 0xEADAD5), "study": (0x8C86D8, 0xDAD9FF), "self": (0xE08DB2, 0xFBD0E2),
        "social": (0xD17276, 0xFFD0D0), "meals": (0xC6A576, 0xECDBC5), "career": (0x5674AB, 0xCFDFFC),
        "exercise": (0x8BBEAB, 0xCDE4DB), "rest": (0x68AA77, 0xC9E8CE), "travel": (0x00A4BF, 0xB4E8F5),
        "other": (0x82878C, 0xDCDEE1)]
    let c = t[kind.lowercased()] ?? t["other"]!
    return (Color(hex: c.0), Color(hex: c.1))
}

extension Color {
    init(hex: UInt) {
        self.init(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255)
    }
}

func sans(_ size: CGFloat) -> Font { .custom("Schibsted Grotesk", size: size).weight(.semibold) }
func title(_ size: CGFloat) -> Font { .custom("Gloock-Regular", size: size) }
