import SwiftUI
import PhotosUI
import ImageIO
import AVFoundation
import UniformTypeIdentifiers

@MainActor struct ToolView: View {
    let projectID: UUID,tool: String
    @EnvironmentObject private var store: ProjectStore
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        if let p = store.project(projectID) {
            if tool == "photos" { PhotosPanel(projectID:p.id) }
            else if tool.hasPrefix("day-"),let day = Int(tool.dropFirst(4)) { DayDetails(projectID:p.id,day:day) }
            else if tool == "export" { ExportView(projectID:p.id) }
            else if tool == "preview" { CanvasPreview(project:p,files:store.files).background(.black).navigationTitle("미리보기").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement:.confirmationAction) { Button("닫기") { dismiss() } } } }
            else { DraftTools(project:p,files:store.files,tool:tool) { edited in store.mutate(p.id) { $0 = edited } } }
        } else { Text("기록을 찾을 수 없습니다.") }
    }
}
@MainActor struct PhotosPanel: View {
    let projectID: UUID
    @EnvironmentObject private var store: ProjectStore
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        Group {
            if let p = store.project(projectID) {
                List {
                    Section { ImportPhotosButton(projectID:p.id); if store.importing { ProgressView(value:store.importProgress); Button("가져오기 취소") { store.cancelImport() } } }
                    if p.assets.isEmpty { Text("사진을 추가하면 촬영일에 맞춰 날짜별로 배치합니다.").foregroundStyle(.secondary) }
                    if p.assets.contains(where:{$0.assignedDay == nil}) { Section { Text("촬영일이 없거나 다른 달에 찍은 사진은 날짜를 직접 지정해 주세요.").font(.caption).foregroundStyle(.secondary) } }
                    ForEach(p.assets) { asset in
                        HStack(spacing:12) {
                            AssetThumbnail(asset:asset,files:store.files).frame(width:64,height:64).clipShape(RoundedRectangle(cornerRadius:8))
                            VStack(alignment:.leading) { Text(asset.captureDateKey ?? "촬영일 없음").font(.caption).foregroundStyle(.secondary)
                                Picker("배치 날짜",selection:Binding(get:{ asset.assignedDay ?? 0 },set:{ day in if day>0 { store.assign(asset.id,day:day,projectID:p.id) } else { store.unassign(asset.id,projectID:p.id) } })) {
                                    Text("날짜 선택").tag(0); ForEach(1...CalendarMath.dayCount(p.year,p.month),id:\.self) { Text("\($0)일").tag($0) }
                                }.pickerStyle(.menu)
                            }
                        }
                    }
                }.scrollContentBackground(.hidden).background(Theme.background)
            }
        }.navigationTitle("사진 선택").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement:.confirmationAction) { Button("완료") { dismiss() } } }
    }
}
struct CropRequest: Identifiable { var id = UUID(); let image: UIImage; let crop: PhotoCrop }
@MainActor struct DayDetails: View {
    let projectID: UUID,day: Int
    @EnvironmentObject private var store: ProjectStore
    @Environment(\.dismiss) private var dismiss
    @State private var cropRequest: CropRequest?
    var body: some View {
        Group {
            if let p = store.project(projectID) {
                List {
                    Section { ImportPhotosButton(projectID:p.id,targetDay:day); Text("다른 달에 찍은 사진도 이 날짜에 넣을 수 있어요.").font(.caption).foregroundStyle(.secondary); Text("같은 날짜의 사진은 모두 보관하고, 한 장을 대표로 사용합니다.").font(.caption).foregroundStyle(.secondary) }
                    ForEach(p.assets.filter { $0.assignedDay == day }) { asset in
                        Button { store.representative(asset.id,day:day,projectID:p.id) } label: {
                            HStack { AssetThumbnail(asset:asset,files:store.files).frame(width:80,height:80).clipShape(RoundedRectangle(cornerRadius:8)); Text(p.placement(day)?.assetID == asset.id ? "대표 사진" : "대표로 선택"); Spacer(); if p.placement(day)?.assetID == asset.id { Image(systemName:"checkmark.circle.fill") } }
                        }.buttonStyle(.plain)
                    }
                    if let placement = p.placement(day),let asset = p.asset(placement.assetID) {
                        Section {
                            Button("원하는 부분 자르기") {
                                guard let image = store.image(asset,maxPixel:1600) else { store.issue = "사진을 읽을 수 없습니다. 사진 선택에서 다시 추가해 주세요."; return }
                                var crop = placement.crop; if !placement.editedCrop { crop.aspect = p.format.width>p.format.height ? .landscape : .square }
                                cropRequest = CropRequest(image:image,crop:crop)
                            }
                            NavigationLink("날짜 바꾸기") { DatePlacementEditor(projectID:p.id,assetID:asset.id,initialDay:day) }
                            Button("캘린더에서 사진 빼기",role:.destructive) { store.removeDay(day,projectID:p.id) }
                        }
                    }
                    Section { NavigationLink("다른 사진의 날짜 지정") { PhotosPanel(projectID:p.id) }; Text("사진 앱 원본과 가져온 사진 목록은 삭제하지 않습니다.").font(.caption).foregroundStyle(.secondary) }
                }.scrollContentBackground(.hidden).background(Theme.background)
            }
        }.navigationTitle("\(day)일 사진").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement:.confirmationAction) { Button("완료") { dismiss() } } }
            .sheet(item:$cropRequest) { request in CropEditor(image:request.image,crop:request.crop) { value in store.mutate(projectID) { p in if let index = p.placements.firstIndex(where:{$0.day == day}) { p.placements[index].crop = value; p.placements[index].editedCrop = true } } } }
    }
}
@MainActor struct DraftTools: View {
    let files: ProjectFiles,tool: String,onSave: (MonthlyProject)->Void
    @Environment(\.dismiss) private var dismiss
    @State private var draft: MonthlyProject
    @State private var backgroundItem: PhotosPickerItem?
    @State private var videoImporter = false
    @State private var loading = false
    @State private var error: String?
    init(project: MonthlyProject,files: ProjectFiles,tool: String,onSave: @escaping (MonthlyProject)->Void) { self.files = files; self.tool = tool; self.onSave = onSave; _draft = State(initialValue:project) }
    var title: String { ["shape":"사진 형태","background":"배경","text":"텍스트","motion":"모션","format":"모드와 비율"][tool] ?? "편집" }
    var body: some View {
        Form {
            Section { ProjectThumbnail(project:draft,files:files).frame(height:220).listRowInsets(EdgeInsets()) }
            if tool == "shape" {
                Section { ForEach(PhotoShape.allCases) { shape in Button { draft.shape = shape; for i in draft.placements.indices { draft.placements[i].crop.shape = shape } } label: { HStack { Text(shape.label); Spacer(); if draft.shape == shape { Image(systemName:"checkmark") } }.frame(minHeight:44) }.buttonStyle(.plain) }; Text("전체 사진에 적용합니다. 개별 크롭은 날짜를 눌러 편집할 수 있어요.").font(.caption).foregroundStyle(.secondary) }
            }
            if tool == "background" {
                Section {
                    PhotosPicker(selection:$backgroundItem,matching:.images,preferredItemEncoding:.current) { Label("자연 풍경 사진 선택",systemImage:"photo") }.disabled(loading)
                    Button { videoImporter = true } label: { Label("움직이는 배경 영상 선택",systemImage:"video") }.disabled(loading)
                    if draft.backgroundFilename != nil { Button("배경 제거") { draft.backgroundFilename = nil; draft.backgroundIsVideo = false } }
                    if loading { ProgressView("배경 읽는 중") }
                }
                Section("배경 어둡기") { Slider(value:$draft.dim,in:0...0.75).accessibilityLabel("배경 어둡기"); Text("날짜가 잘 보이도록 조절하세요.").font(.caption).foregroundStyle(.secondary) }
            }
            if tool == "text" {
                Section { TextField("제목",text:$draft.title).onChange(of:draft.title) { _,new in if new.count>40 { draft.title = String(new.prefix(40)) } }; Toggle("날짜 표시",isOn:$draft.showDates); Toggle("요일 표시",isOn:$draft.showWeekdays) }
            }
            if tool == "format" { Section { ForEach(CanvasFormat.allCases) { format in Button { draft.format = format } label: { HStack { Text(format.label); Spacer(); if draft.format == format { Image(systemName:"checkmark") } } }.buttonStyle(.plain) } } }
            if tool == "motion" {
                Section("사진 등장") { Picker("효과",selection:$draft.motion) { ForEach(MotionEffect.allCases,id:\.self) { Text($0.label) } }.pickerStyle(.inline) }
                Section("길이") { Picker("영상 길이",selection:$draft.duration) { ForEach([5,10,15,30],id:\.self) { Text("\($0)초").tag($0) } }.pickerStyle(.segmented); Text("마지막 1.5초는 완성된 달력을 유지합니다. 내보내기에서 영상을 만들고 재생할 수 있어요.").font(.caption).foregroundStyle(.secondary) }
            }
        }.scrollContentBackground(.hidden).background(Theme.background)
            .navigationTitle(title).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement:.cancellationAction) { Button("취소") { dismiss() } }; ToolbarItem(placement:.confirmationAction) { Button("완료") { onSave(draft); dismiss() }.disabled(loading) } }
            .onChange(of:backgroundItem) { _,item in guard let item else { return }; loading = true
                Task { defer { loading = false; backgroundItem = nil }; do { guard let data = try await item.loadTransferable(type:Data.self) else { throw AppFailure.message("사진을 읽을 수 없습니다.") }; let id = draft.id,f = files; let name = try await Task.detached { () throws -> String in guard data.count<=50*1024*1024,CGImageSourceCreateWithData(data as CFData,nil) != nil else { throw AppFailure.message("배경 사진을 읽을 수 없습니다.") }; return try f.writeAsset(data,owner:id) }.value; draft.backgroundFilename = name; draft.backgroundIsVideo = false } catch { self.error = error.localizedDescription } }
            }
            .fileImporter(isPresented:$videoImporter,allowedContentTypes:[.movie]) { result in
                do { let source = try result.get(); loading = true; let id = draft.id,f = files
                    Task { defer { loading = false }; do { let name = try await Task.detached { () async throws -> String in
                        let access = source.startAccessingSecurityScopedResource(); defer { if access { source.stopAccessingSecurityScopedResource() } }
                        let size = try source.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0; guard size<=500*1024*1024 else { throw AppFailure.message("500MB 이하의 영상을 선택해 주세요.") }
                        let asset = AVURLAsset(url:source),duration = try await asset.load(.duration).seconds
                        guard duration.isFinite,duration>0,!(try await asset.loadTracks(withMediaType:.video)).isEmpty else { throw AppFailure.message("재생할 수 없는 영상입니다.") }
                        let ext = source.pathExtension.isEmpty ? "mov" : source.pathExtension,name = id.uuidString+"-"+UUID().uuidString+"."+ext
                        try FileManager.default.copyItem(at:source,to:f.assetURL(name)); return name
                    }.value; draft.backgroundFilename = name; draft.backgroundIsVideo = true } catch { self.error = error.localizedDescription } }
                } catch { let e = error as NSError; if !(e.domain == NSCocoaErrorDomain && e.code == NSUserCancelledError) { self.error = error.localizedDescription } }
            }
            .alert("배경을 읽지 못했습니다",isPresented:Binding(get:{ error != nil },set:{ if !$0 { error = nil } })) { Button("확인",role:.cancel) { error = nil } } message: { Text(error ?? "") }
    }
}
