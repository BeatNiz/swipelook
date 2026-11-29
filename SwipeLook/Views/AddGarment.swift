import SwiftUI
import SwiftData
import PhotosUI
import AVFoundation
import ImageIO

struct AddGarment: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @State private var selection: PhotosPickerItem?
    @State private var category: Category?
    @State private var note = ""
    @State private var photo: Data?
    @State private var camera = false
    @State private var busy = false
    @State private var error: String?

    var body: some View {
        NavigationStack {
            Form {
                Section("Foto") {
                    if let photo, let preview = UIImage(data: photo) {
                        Image(uiImage: preview).resizable().scaledToFit().frame(maxWidth: .infinity)
                            .frame(height: 180).clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                    PhotosPicker(selection: $selection, matching: .images) {
                        Label("Elegir de la galería", systemImage: "photo")
                    }.disabled(busy)
                    Button("Tomar foto", systemImage: "camera") {
                        Task {
                            if await AVCaptureDevice.requestAccess(for: .video) { camera = true }
                            else { error = "Para tomar fotos, permite el acceso a la cámara en Configuración." }
                        }
                    }.disabled(busy || !UIImagePickerController.isSourceTypeAvailable(.camera))
                    if busy { ProgressView("Preparando foto…") }
                }
                Section {
                    Picker("Categoría", selection: $category) {
                        Text("Selecciona").tag(nil as Category?)
                        ForEach(Category.allCases) { Text($0.rawValue).tag(Optional($0)) }
                    }
                    TextField("Nota o estilo (opcional)", text: $note)
                }
            }
            .navigationTitle("Nueva prenda").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar") {
                        guard let category, let photo else { return }
                        context.insert(Garment(category, note: note.trimmingCharacters(in: .whitespacesAndNewlines), photo: photo))
                        do { try context.save(); dismiss() }
                        catch { context.rollback(); self.error = error.localizedDescription }
                    }.disabled(category == nil || photo == nil || busy)
                }
            }
            .fullScreenCover(isPresented: $camera) {
                CameraPicker { image in
                    camera = false
                    if let image {
                        if let data = image.jpegData(compressionQuality: 0.9), let reduced = Self.thumbnail(data) { photo = reduced }
                        else { error = "No se pudo procesar la foto." }
                    }
                }.ignoresSafeArea()
            }
            .task(id: selection) {
                guard let selection else { return }
                busy = true
                defer { busy = false }
                do {
                    guard let data = try await selection.loadTransferable(type: Data.self),
                          let reduced = await Task.detached(priority: .userInitiated, operation: { Self.thumbnail(data) }).value
                    else { throw CocoaError(.fileReadCorruptFile) }
                    try Task.checkCancellation()
                    photo = reduced
                } catch {
                    if !Task.isCancelled { self.error = "No se pudo leer la foto. Intenta con otra imagen." }
                }
            }
            .wardrobeError($error)
        }
    }

    nonisolated private static func thumbnail(_ data: Data) -> Data? {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 1280
        ]
        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        return UIImage(cgImage: image).jpegData(compressionQuality: 0.85)
    }
}
