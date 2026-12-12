import Foundation

final class ProjectFiles: @unchecked Sendable {
    let root: URL, projectsURL: URL, assetsURL: URL, exportsURL: URL
    init(root: URL) throws {
        self.root = root; projectsURL = root.appendingPathComponent("Projects",isDirectory:true); assetsURL = root.appendingPathComponent("Photos",isDirectory:true); exportsURL = root.appendingPathComponent("Exports",isDirectory:true)
        for url in [root,projectsURL,assetsURL,exportsURL] { try FileManager.default.createDirectory(at:url,withIntermediateDirectories:true) }
        #if os(iOS)
        for url in [root,projectsURL,assetsURL,exportsURL] { try FileManager.default.setAttributes([.protectionKey:FileProtectionType.completeUntilFirstUserAuthentication],ofItemAtPath:url.path) }
        #endif
    }
    static func isSafeFilename(_ s: String) -> Bool { !s.isEmpty && s != "." && s != ".." && s == URL(fileURLWithPath:s).lastPathComponent && !s.contains("/") && !s.contains("\\") }
    func assetURL(_ filename: String) throws -> URL { guard Self.isSafeFilename(filename) else { throw AppFailure.message("파일 참조가 올바르지 않습니다.") }; return assetsURL.appendingPathComponent(filename) }
    func writeAsset(_ data: Data,owner: UUID,ext: String = "img") throws -> String { let name = owner.uuidString+"-"+UUID().uuidString+"."+ext; try data.write(to:try assetURL(name),options:.atomic); return name }
    func save(_ project: MonthlyProject) throws { let valid = try project.validated(); try JSONEncoder().encode(valid).write(to:projectsURL.appendingPathComponent(valid.id.uuidString+".json"),options:.atomic) }
    func load() throws -> (projects:[MonthlyProject],errors:[String]) {
        var projects: [MonthlyProject] = [],errors: [String] = []
        for url in try FileManager.default.contentsOfDirectory(at:projectsURL,includingPropertiesForKeys:nil) where url.pathExtension == "json" {
            do { let p = try JSONDecoder().decode(MonthlyProject.self,from:Data(contentsOf:url)).validated(); guard url.deletingPathExtension().lastPathComponent == p.id.uuidString else { throw AppFailure.message("프로젝트 ID 불일치") }; projects.append(p) }
            catch { errors.append("\(url.lastPathComponent): \(error.localizedDescription)") }
        }
        return (projects.sorted { $0.updatedAt > $1.updatedAt },errors)
    }
    func pruneExports(now: Date = Date()) {
        guard let urls = try? FileManager.default.contentsOfDirectory(at:exportsURL,includingPropertiesForKeys:nil) else { return }
        for url in urls {
            let parts = url.lastPathComponent.split(separator:"-")
            guard parts.count>2,parts[0] == "export",let seconds = Double(parts[1]),now.timeIntervalSince1970-seconds>86400 else { continue }
            try? FileManager.default.removeItem(at:url)
        }
    }
    func remove(_ project: MonthlyProject,remaining: [MonthlyProject]) throws {
        try FileManager.default.removeItem(at:projectsURL.appendingPathComponent(project.id.uuidString+".json"))
        let protected = Set(remaining.flatMap { $0.assets.map(\.filename)+[$0.backgroundFilename].compactMap { $0 } })
        let ownedURLs = (try? FileManager.default.contentsOfDirectory(at:assetsURL,includingPropertiesForKeys:nil)) ?? []
        let owned = ownedURLs.map(\.lastPathComponent).filter { $0.hasPrefix(project.id.uuidString+"-") }
        for name in Set(owned+project.assets.map(\.filename)+[project.backgroundFilename].compactMap({ $0 })) where !protected.contains(name) { try? FileManager.default.removeItem(at:assetURL(name)) }
    }
}
