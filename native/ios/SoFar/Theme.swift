import SwiftUI
import UIKit

enum Theme {
    static let background = Color(red:21/255,green:23/255,blue:25/255)
    static let surface = Color(red:32/255,green:35/255,blue:39/255)
    static let elevated = Color(red:43/255,green:47/255,blue:52/255)
    static let accent = Color(red:120/255,green:152/255,blue:183/255)
}
@MainActor struct PrimaryButton: View {
    let title: String
    let action: ()->Void
    var body: some View { Button(action:action) { Text(title).fontWeight(.semibold).frame(maxWidth:.infinity,minHeight:48).background(Theme.accent,in:RoundedRectangle(cornerRadius:10)).foregroundStyle(.black) }.buttonStyle(.plain) }
}
@MainActor struct ProjectThumbnail: View {
    let project: MonthlyProject,files: ProjectFiles
    @State private var image: UIImage?
    var body: some View {
        ZStack { Theme.surface; if let image { Image(uiImage:image).resizable().scaledToFit() } else { VStack { Text(project.title).font(.system(size:30,design:.serif)); Text("\(project.year)").font(.caption).foregroundStyle(.secondary) } } }
            .task(id:project) {
                let p = project,f = files
                do { let result = try await Task.detached(priority:.utility) { let renderer = try await SceneRenderer(project:p,files:f); return try renderer.image() }.value; if !Task.isCancelled { image = result } }
                catch { image = nil }
            }
    }
}
