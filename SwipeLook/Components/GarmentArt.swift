import SwiftUI

struct GarmentArt: View {
    let item: Garment
    @State private var thumbnail: UIImage?
    private let colors: [Color] = [.teal, .indigo, .orange]

    var body: some View {
        let color = colors[item.tint]
        ZStack {
            RoundedRectangle(cornerRadius: 18)
                .fill(item.photo == nil ? color.opacity(0.12) : Color(uiColor: .secondarySystemGroupedBackground))
            if let thumbnail {
                Image(uiImage: thumbnail).resizable().scaledToFit().padding(6)
            } else if item.photo == nil {
                Image(systemName: Category(rawValue: item.group)?.symbol ?? "tshirt")
                    .resizable().scaledToFit().foregroundStyle(color).padding(18)
            } else {
                ProgressView()
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .task(id: item.uuid) { thumbnail = item.photo.flatMap { UIImage(data: $0) } }
        .accessibilityLabel(item.note.isEmpty ? item.group : item.note)
    }
}

extension View {
    func wardrobeError(_ message: Binding<String?>) -> some View {
        alert("No se pudo completar", isPresented: Binding(
            get: { message.wrappedValue != nil },
            set: { if !$0 { message.wrappedValue = nil } }
        )) { Button("Aceptar") { message.wrappedValue = nil } }
        message: { Text(message.wrappedValue ?? "") }
    }
}
