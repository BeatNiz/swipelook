import SwiftUI
import SwiftData

struct FittingRoom: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Garment.added) private var garments: [Garment]
    @State private var selected: [Category: UUID] = [:]
    @State private var notice: UUID?
    @State private var error: String?

    private func items(_ category: Category) -> [Garment] {
        garments.filter { $0.group == category.rawValue }
    }

    private func current(_ category: Category) -> Garment? {
        let options = items(category)
        return options.first { $0.uuid == selected[category] } ?? options.first
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 10) {
                ForEach(Category.allCases) { category in
                    let options = items(category)
                    let choice = current(category)
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(category.rawValue).font(.headline)
                            Spacer()
                            Text(choice?.note ?? "").lineLimit(1).foregroundStyle(.secondary)
                        }
                        if let choice {
                            TabView(selection: Binding(get: { current(category)?.uuid ?? choice.uuid }, set: { next in
                                guard current(category)?.uuid != next else { return }
                                selected[category] = next
                                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                            })) {
                                ForEach(options) { item in GarmentArt(item: item).tag(item.uuid) }
                            }
                            .tabViewStyle(.page(indexDisplayMode: .never))
                        } else {
                            Text("Agrega una prenda en Mi Clóset").foregroundStyle(.secondary)
                                .frame(maxWidth: .infinity, maxHeight: .infinity)
                        }
                    }
                    .frame(maxHeight: .infinity)
                }
            }
            .padding(.horizontal).padding(.bottom, 8)
            .navigationTitle("Probador").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Aleatorio", systemImage: "shuffle") {
                        withAnimation(.easeInOut) {
                            for category in Category.allCases {
                                if let next = items(category).filter({ $0.uuid != current(category)?.uuid }).randomElement() {
                                    selected[category] = next.uuid
                                }
                            }
                        }
                    }.disabled(garments.isEmpty)
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Guardar look", systemImage: "heart.fill") {
                        guard let a = current(.upper), let b = current(.lower), let c = current(.shoes) else { return }
                        context.insert(Look(a, b, c))
                        do { try context.save(); notice = UUID() }
                        catch { context.rollback(); self.error = error.localizedDescription }
                    }.disabled(Category.allCases.contains { current($0) == nil })
                }
            }
            .overlay(alignment: .bottom) {
                if notice != nil {
                    Label("Look guardado", systemImage: "checkmark.circle.fill")
                        .padding(10).background(.regularMaterial, in: Capsule()).allowsHitTesting(false)
                }
            }
            .task(id: notice) {
                guard notice != nil else { return }
                do { try await Task.sleep(for: .seconds(1.4)); notice = nil } catch {}
            }
            .wardrobeError($error)
        }
    }
}
