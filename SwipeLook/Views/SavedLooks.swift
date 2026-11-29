import SwiftUI
import SwiftData

struct SavedLooks: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Look.saved, order: .reverse) private var looks: [Look]
    @State private var error: String?

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVStack(spacing: 20) {
                    ForEach(looks) { look in
                        VStack(spacing: 4) {
                            HStack {
                                Text(look.saved, format: .dateTime.day().month().year()).font(.headline)
                                Spacer()
                                Button("Eliminar look", systemImage: "trash", role: .destructive) {
                                    context.delete(look)
                                    do { try context.save() }
                                    catch { context.rollback(); self.error = error.localizedDescription }
                                }.labelStyle(.iconOnly)
                            }.padding(.bottom, 6)
                            ForEach([look.upper, look.lower, look.shoes].compactMap { $0 }) { item in
                                GarmentArt(item: item).frame(height: 88)
                            }
                        }.padding().background(.thinMaterial, in: RoundedRectangle(cornerRadius: 22))
                    }
                }.padding()
            }
            .overlay {
                if looks.isEmpty {
                    ContentUnavailableView("Sin looks guardados", systemImage: "heart", description: Text("Guarda una combinación con el corazón del Probador."))
                }
            }
            .navigationTitle("Mis Looks").wardrobeError($error)
        }
    }
}
