import SwiftUI
import SwiftData

struct Closet: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Garment.added, order: .reverse) private var garments: [Garment]
    @Query private var looks: [Look]
    @State private var filter: Category?
    @State private var adding = false
    @State private var removing: Garment?
    @State private var error: String?

    var body: some View {
        NavigationStack {
            VStack {
                Picker("Categoría", selection: $filter) {
                    Text("Todas").tag(nil as Category?)
                    ForEach(Category.allCases) { Text($0.rawValue).tag(Optional($0)) }
                }.pickerStyle(.segmented).padding(.horizontal)
                let visible = garments.filter { filter == nil || $0.group == filter?.rawValue }
                if visible.isEmpty {
                    ContentUnavailableView("Sin prendas", systemImage: "tshirt", description: Text("Toca + para agregar una foto."))
                } else {
                    ScrollView {
                        LazyVGrid(columns: [.init(.flexible()), .init(.flexible())], spacing: 16) {
                            ForEach(visible) { item in
                                VStack(alignment: .leading) {
                                    GarmentArt(item: item).aspectRatio(1, contentMode: .fit)
                                    Text(item.note.isEmpty ? item.group : item.note).font(.subheadline).lineLimit(1)
                                }
                                .contextMenu {
                                    Button("Eliminar prenda", systemImage: "trash", role: .destructive) { removing = item }
                                }
                            }
                        }.padding()
                    }
                }
            }
            .navigationTitle("Mi Clóset")
            .toolbar { Button("Agregar prenda", systemImage: "plus") { adding = true } }
            .sheet(isPresented: $adding) { AddGarment() }
            .alert("¿Eliminar la prenda?", isPresented: Binding(get: { removing != nil }, set: { if !$0 { removing = nil } }), presenting: removing) { item in
                Button("Cancelar", role: .cancel) {}
                Button("Eliminar", role: .destructive) {
                    for look in looks where [look.upper, look.lower, look.shoes].contains(where: { $0?.uuid == item.uuid }) {
                        context.delete(look)
                    }
                    context.delete(item)
                    do { try context.save() }
                    catch { context.rollback(); self.error = error.localizedDescription }
                }
            } message: { _ in Text("También se eliminarán los looks que la incluyen.") }
            .wardrobeError($error)
        }
    }
}
