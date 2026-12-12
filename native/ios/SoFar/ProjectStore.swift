import Foundation
import SwiftUI
import PhotosUI
import ImageIO

@MainActor final class ProjectStore: ObservableObject {
    @Published private(set) var projects: [MonthlyProject] = []
    @Published var issue: String?
    @Published private(set) var unsaved = Set<UUID>()
    @Published var importing = false
    @Published var importProgress = 0.0
    let files: ProjectFiles
    private var importTask: Task<Void,Never>?
    private var past: [UUID:[MonthlyProject]] = [:], future: [UUID:[MonthlyProject]] = [:]
    init(files: ProjectFiles) {
        self.files = files; files.pruneExports()
        do { let loaded = try files.load(); projects = loaded.projects; if !loaded.errors.isEmpty { issue = "일부 기록을 읽지 못했습니다. 원본 파일은 유지했습니다.\n"+loaded.errors.joined(separator:"\n") } }
        catch { issue = "기록 읽기 실패: \(error.localizedDescription)" }
    }
    func project(_ id: UUID) -> MonthlyProject? { projects.first { $0.id == id } }
    @discardableResult func create(year: Int,month: Int) -> UUID {
        let p = MonthlyProject.new(year:year,month:month); projects.insert(p,at:0); save(p); return p.id
    }
    func mutate(_ id: UUID,_ edit: (inout MonthlyProject)->Void) {
        guard let index = projects.firstIndex(where:{ $0.id == id }) else { return }
        let old = projects[index]; var next = old; edit(&next); next.updatedAt = Date()
        do { _ = try next.validated() } catch { issue = error.localizedDescription; return }
        past[id,default:[]].append(old); if past[id]!.count > 50 { past[id]!.removeFirst() }; future[id] = []
        projects[index] = next; save(next)
    }
    func canUndo(_ id: UUID) -> Bool { !(past[id]?.isEmpty ?? true) }
    func canRedo(_ id: UUID) -> Bool { !(future[id]?.isEmpty ?? true) }
    func undo(_ id: UUID) { guard let i = projects.firstIndex(where:{$0.id == id}),let next = past[id]?.popLast() else { return }; future[id,default:[]].append(projects[i]); projects[i] = next; save(next) }
    func redo(_ id: UUID) { guard let i = projects.firstIndex(where:{$0.id == id}),let next = future[id]?.popLast() else { return }; past[id,default:[]].append(projects[i]); projects[i] = next; save(next) }
    func retrySave(_ id: UUID) { if let p = project(id) { save(p) } }
    private func save(_ p: MonthlyProject) { do { try files.save(p); unsaved.remove(p.id) } catch { unsaved.insert(p.id); issue = "저장 실패. 현재 편집은 유지됩니다. 저장 공간을 확인한 뒤 다시 시도하세요.\n"+error.localizedDescription } }
    func delete(_ id: UUID) {
        guard let p = project(id) else { return }
        do { try files.remove(p,remaining:projects.filter { $0.id != id }); projects.removeAll { $0.id == id }; past[id] = nil; future[id] = nil }
        catch { issue = "기록 삭제 실패: \(error.localizedDescription)" }
    }
    func image(_ asset: PhotoAsset,maxPixel: Int = 256) -> UIImage? { guard let url = try? files.assetURL(asset.filename) else { return nil }; return PhotoImport.image(url:url,maxPixel:maxPixel) }
    func beginImport(_ items: [PhotosPickerItem],projectID: UUID,targetDay: Int? = nil) {
        guard !importing,!items.isEmpty else { return }
        importTask = Task {
            defer { importTask = nil }
            do { try await importPhotos(items,projectID:projectID,targetDay:targetDay) }
            catch is CancellationError { }
            catch { issue = error.localizedDescription }
        }
    }
    func cancelImport() { importTask?.cancel() }
    func importPhotos(_ items: [PhotosPickerItem],projectID: UUID,targetDay: Int? = nil) async throws {
        guard !importing,let snapshot = project(projectID) else { return }
        if let targetDay,!(1...CalendarMath.dayCount(snapshot.year,snapshot.month)).contains(targetDay) { throw AppFailure.message("이 달 안의 날짜를 선택해 주세요.") }
        importing = true; importProgress = 0; var collected: [PhotoAsset] = []; var failures = 0
        defer { importing = false }
        do {
            for (i,item) in items.enumerated() {
                try Task.checkCancellation()
                do {
                    guard let data = try await item.loadTransferable(type:Data.self) else { throw AppFailure.message("사진 데이터가 없습니다.") }
                    let files = self.files
                    var asset = try await Task.detached(priority:.userInitiated) { try PhotoImport.decodeAsset(data,project:snapshot,files:files) }.value
                    if let targetDay { asset.assignedDay = targetDay }; collected.append(asset); try Task.checkCancellation()
                } catch is CancellationError { throw CancellationError() } catch { failures += 1 }
                importProgress = Double(i+1)/Double(max(1,items.count))
            }
            guard project(projectID) != nil else { throw CancellationError() }
            mutate(projectID) { p in
                p.assets.append(contentsOf:collected)
                for a in collected { if let day = a.assignedDay,p.placement(day) == nil { p.placements.append(PhotoPlacement(day:day,assetID:a.id,crop:PhotoCrop(shape:p.shape))) } }; if let targetDay,let first = collected.first { _ = try? p.placePhoto(first.id,on:targetDay) }
            }
            if failures>0 { issue = "\(failures)장의 사진을 읽지 못했습니다. 나머지 \(collected.count)장은 유지했습니다. iCloud 연결 또는 파일 형식을 확인하세요." }
        } catch {
            for a in collected { if let url = try? files.assetURL(a.filename) { try? FileManager.default.removeItem(at:url) } }
            throw error
        }
    }
    func assign(_ assetID: UUID,day: Int,projectID: UUID) {
        guard var next = project(projectID) else { return }
        do { if try next.placePhoto(assetID,on:day) { mutate(projectID) { $0 = next } } }
        catch { issue = error.localizedDescription }
    }
    func unassign(_ assetID: UUID,projectID: UUID) {
        mutate(projectID) { p in
            guard let i = p.assets.firstIndex(where:{$0.id == assetID}) else { return }
            let old = p.assets[i].assignedDay; p.assets[i].assignedDay = nil; p.placements.removeAll { $0.assetID == assetID }
            if let old,p.placement(old) == nil,let other = p.assets.first(where:{$0.assignedDay == old}) { p.placements.append(PhotoPlacement(day:old,assetID:other.id,crop:PhotoCrop(shape:p.shape))) }
        }
    }
    func representative(_ assetID: UUID,day: Int,projectID: UUID) {
        mutate(projectID) { p in
            guard p.assets.contains(where:{$0.id == assetID && $0.assignedDay == day}) else { return }
            p.placements.removeAll { $0.day == day }; p.placements.append(PhotoPlacement(day:day,assetID:assetID,crop:PhotoCrop(shape:p.shape)))
        }
    }
    func removeDay(_ day: Int,projectID: UUID) { mutate(projectID) { $0.placements.removeAll { $0.day == day } } }
    func setBackground(_ data: Data,projectID: UUID) async throws {
        let files = self.files
        let name = try await Task.detached { () throws -> String in
            guard data.count<=50*1024*1024, CGImageSourceCreateWithData(data as CFData,nil) != nil else { throw AppFailure.message("배경 사진을 읽을 수 없습니다.") }
            return try files.writeAsset(data,owner:projectID)
        }.value
        mutate(projectID) { $0.backgroundFilename = name; $0.backgroundIsVideo = false }
    }
}
