import SwiftUI
import SwiftData

@main
struct SwipeLookApp: App {
    var body: some Scene {
        WindowGroup { RootView() }
            .modelContainer(for: [Garment.self, Look.self, InitialSetup.self])
    }
}

struct RootView: View {
    @Environment(\.modelContext) private var context
    @State private var error: String?

    var body: some View {
        TabView {
            FittingRoom().tabItem { Label("Probador", systemImage: "rectangle.3.group") }
            Closet().tabItem { Label("Mi Clóset", systemImage: "tshirt") }
            SavedLooks().tabItem { Label("Mis Looks", systemImage: "heart") }
        }
        .task {
            do { try seedIfNeeded(context) }
            catch { context.rollback(); self.error = error.localizedDescription }
        }
        .wardrobeError($error)
    }
}
