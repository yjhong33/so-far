import SwiftUI
import PhotosUI
import UniformTypeIdentifiers
import AVFoundation

struct EditorSheet: Identifiable { let id: String }
@MainActor struct StudioView: View {
    let projectID: UUID
    @EnvironmentObject private var store: ProjectStore
    @State private var sheet: EditorSheet?
    var body: some View {
        Group {
            if let p = store.project(projectID) {
                VStack(spacing:0) {
                    HStack {
                        if store.unsaved.contains(p.id) { Button("저장 재시도") { store.retrySave(p.id) }.foregroundStyle(.orange) }
                        else { Text("저장됨").foregroundStyle(.secondary) }
                        Spacer(); Text("\(p.assets.count)장 · \(p.placements.count)일").foregroundStyle(.secondary)
                    }.font(.caption).padding(.horizontal,20).padding(.vertical,8)
                    HStack(spacing:8) {
                        ForEach([CanvasFormat.portrait,.landscape]) { f in Button(f == .portrait ? "세로 모드" : "가로 모드") { store.mutate(p.id) { $0.format = f } }.frame(maxWidth:.infinity,minHeight:44).background((f == .portrait ? p.format.width<=p.format.height : p.format.width>p.format.height) ? Theme.elevated : Theme.surface,in:RoundedRectangle(cornerRadius:10)) }
                    }.buttonStyle(.plain).font(.caption).padding(.horizontal,20)
                    CanvasPreview(project:p,files:store.files,onDay:{ sheet = EditorSheet(id:"day-\($0)") }).padding(.vertical,12)
                    if store.importing { VStack { ProgressView(value:store.importProgress); Button("사진 가져오기 취소") { store.cancelImport() } }.padding(.horizontal,20) }
                    HStack { Text(p.format.label).font(.caption).foregroundStyle(.secondary); Spacer(); Button { sheet = EditorSheet(id:"preview") } label: { Image(systemName:"arrow.up.left.and.arrow.down.right").frame(width:44,height:44) }.accessibilityLabel("전체 화면 미리보기") }.padding(.horizontal,20)
                    ScrollView(.horizontal,showsIndicators:false) {
                        HStack(spacing:4) { ForEach([(name:"사진",icon:"photo",id:"photos"),(name:"형태",icon:"circle.square",id:"shape"),(name:"배경",icon:"photo.on.rectangle",id:"background"),(name:"텍스트",icon:"textformat",id:"text"),(name:"모션",icon:"play.circle",id:"motion"),(name:"비율",icon:"aspectratio",id:"format")],id:\.id) { tool in
                            Button { sheet = EditorSheet(id:tool.id) } label: { VStack(spacing:6) { Image(systemName:tool.icon).font(.system(size:20)); Text(tool.name).font(.caption2) }.frame(width:56,height:56) }
                        } }.padding(.horizontal,12)
                    }.background(Theme.surface).disabled(store.importing)
                }.background(Theme.background)
                    .navigationTitle("\(CalendarMath.shortMonths[p.month-1]) \(String(p.year))").navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItemGroup(placement:.topBarTrailing) {
                            Button { store.undo(p.id) } label: { Image(systemName:"arrow.uturn.backward") }.disabled(!store.canUndo(p.id) || store.importing).accessibilityLabel("실행 취소")
                            Button { store.redo(p.id) } label: { Image(systemName:"arrow.uturn.forward") }.disabled(!store.canRedo(p.id) || store.importing).accessibilityLabel("다시 실행")
                            Button { sheet = EditorSheet(id:"export") } label: { Image(systemName:"square.and.arrow.up") }.disabled(store.importing).accessibilityLabel("내보내기")
                        }
                    }
                    .sheet(item:$sheet) { tool in NavigationStack { ToolView(projectID:p.id,tool:tool.id) } }
            } else { ContentUnavailableView("기록을 찾을 수 없습니다",systemImage:"photo") }
        }
    }
}
@MainActor struct CanvasPreview: View {
    let project: MonthlyProject,files: ProjectFiles
    var onDay: ((Int)->Void)? = nil
    @State private var image: UIImage?
    @State private var error: String?
    var body: some View {
        GeometryReader { g in
            let W = Double(project.format.width),H = Double(project.format.height),fit = min(g.size.width/W,g.size.height/H)
            let left = (g.size.width-W*fit)/2,top = (g.size.height-H*fit)/2
            ZStack(alignment:.topLeading) {
                if let image { Image(uiImage:image).resizable().frame(width:W*fit,height:H*fit).offset(x:left,y:top).accessibilityHidden(true) }
                else if let error { Text(error).font(.caption).foregroundStyle(.secondary).frame(width:g.size.width,height:g.size.height).multilineTextAlignment(.center) }
                else { ProgressView().frame(width:g.size.width,height:g.size.height) }
                if let onDay,let l = try? MonthSceneLayout.make(year:project.year,month:project.month,width:W,height:H,filled:Set(project.placements.map(\.day))) {
                    ForEach(l.days,id:\.day) { slot in
                        let r = slot.photo,x = left+(W*(1-l.scale)/2+(r.x+r.width/2)*l.scale)*fit,y = top+(l.top+(r.y+r.height/2)*l.scale)*fit
                        Button { onDay(slot.day) } label: { Color.clear.frame(width:max(44,r.width*l.scale*fit),height:max(44,r.height*l.scale*fit)).contentShape(Rectangle()) }.buttonStyle(.plain).position(x:x,y:y).accessibilityLabel("\(project.month)월 \(slot.day)일, \(project.placement(slot.day) == nil ? "사진 추가" : "사진 편집")")
                    }
                }
            }
        }.task(id:project) {
            let p = project,f = files
            do { let rendered = try await Task.detached(priority:.userInitiated) { let renderer = try await SceneRenderer(project:p,files:f); return try renderer.image() }.value; if !Task.isCancelled { image = rendered; error = nil } }
            catch { if !Task.isCancelled { self.error = error.localizedDescription; image = nil } }
        }
    }
}
@MainActor struct AssetThumbnail: View {
    let asset: PhotoAsset,files: ProjectFiles
    @State private var image: UIImage?
    var body: some View {
        Group { if let image { Image(uiImage:image).resizable().scaledToFill() } else { ZStack { Theme.surface; Image(systemName:"photo").foregroundStyle(.secondary) } } }
            .clipped().task(id:asset.filename) { let a = asset,f = files; let result = await Task.detached(priority:.utility) { () -> UIImage? in guard let url = try? f.assetURL(a.filename) else { return nil }; return PhotoImport.image(url:url,maxPixel:256) }.value; if !Task.isCancelled { image = result } }
    }
}
@MainActor struct ImportPhotosButton: View {
    let projectID: UUID
    var targetDay: Int? = nil
    @EnvironmentObject private var store: ProjectStore
    @State private var items: [PhotosPickerItem] = []
    var body: some View {
        PhotosPicker(selection:$items,maxSelectionCount:200,matching:.images,preferredItemEncoding:.current) { Label(targetDay == nil ? "사진 추가" : "이 날짜에 사진 추가",systemImage:"plus").frame(maxWidth:.infinity,minHeight:48) }.disabled(store.importing)
            .onChange(of:items) { _,value in if !value.isEmpty { store.beginImport(value,projectID:projectID,targetDay:targetDay); items = [] } }
    }
}
