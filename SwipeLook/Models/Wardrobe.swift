import SwiftUI
import SwiftData

enum Category: String, CaseIterable, Identifiable {
    case upper = "Superior", lower = "Inferior", shoes = "Calzado"
    var id: Self { self }
    var symbol: String {
        switch self {
        case .upper: return "tshirt.fill"
        case .lower: return "figure.walk"
        case .shoes: return "shoe.fill"
        }
    }
}

@Model
final class Garment {
    @Attribute(.unique) var uuid: UUID
    var group: String
    var note: String
    var tint: Int
    var added: Date
    @Attribute(.externalStorage) var photo: Data?

    init(_ category: Category, note: String, tint: Int = 0, photo: Data? = nil) {
        uuid = UUID()
        group = category.rawValue
        self.note = note
        self.tint = tint
        self.photo = photo
        added = Date()
    }
}

@Model
final class Look {
    var saved: Date
    var upper: Garment?
    var lower: Garment?
    var shoes: Garment?

    init(_ upper: Garment, _ lower: Garment, _ shoes: Garment) {
        saved = Date()
        self.upper = upper
        self.lower = lower
        self.shoes = shoes
    }
}

// The marker and the garments are committed in the same transaction.
@Model
final class InitialSetup {
    var completed: Bool = true
    init() {}
}

@MainActor
func seedIfNeeded(_ context: ModelContext) throws {
    guard try context.fetchCount(FetchDescriptor<InitialSetup>()) == 0 else { return }
    if try context.fetchCount(FetchDescriptor<Garment>()) == 0 {
        let samples: [(Category, [String])] = [
            (.upper, ["Playera", "Camisa", "Chamarra"]),
            (.lower, ["Pantalón", "Falda", "Shorts"]),
            (.shoes, ["Tenis", "Zapatos", "Botas"])
        ]
        for (category, names) in samples {
            for (index, name) in names.enumerated() {
                context.insert(Garment(category, note: name, tint: index))
            }
        }
    }
    context.insert(InitialSetup())
    try context.save()
}
