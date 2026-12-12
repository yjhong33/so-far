import SwiftUI
import AVKit

@MainActor struct ExportView: View {
    let projectID: UUID
    @EnvironmentObject private var store: ProjectStore
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @State private var kind = ExportKind.image
    @State private var progress = 0.0
    @State private var working = false
    @State private var saving = false
    @State private var output: ExportedFile?
    @State private var player: AVPlayer?
    @State private var error: String?
    @State private var photoSaved = false
    @State private var task: Task<Void,Never>?
    @State private var cancellation = ExportCancellation()
    var body: some View {
        Group {
            if let p = store.project(projectID) {
                ScrollView {
                    VStack(spacing:20) {
                        if let player { VideoPlayer(player:player).frame(height:300) }
                        else { ProjectThumbnail(project:p,files:store.files).frame(height:280) }
                        Picker("출력 형식",selection:$kind) { ForEach(ExportKind.allCases,id:\.self) { Text($0.label) } }.pickerStyle(.segmented).disabled(working || saving)
                        Picker("비율",selection:Binding(get:{ p.format },set:{ format in resetOutput(); store.mutate(p.id) { $0.format = format } })) { ForEach(CanvasFormat.allCases) { Text($0.label).tag($0) } }.disabled(working || saving)
                        if kind == .video {
                            Picker("영상 길이",selection:Binding(get:{ p.duration },set:{ duration in resetOutput(); store.mutate(p.id) { $0.duration = duration } })) { ForEach([5,10,15,30],id:\.self) { Text("\($0)초").tag($0) } }.pickerStyle(.segmented).disabled(working || saving)
                        }
                        Text("\(p.format.width) × \(p.format.height)\(kind == .video ? " · 무음" : "")").font(.caption).foregroundStyle(.secondary)
                        if working { ProgressView(value:progress); Text("\(Int(progress*100))%").monospacedDigit(); Button("취소",role:.destructive) { cancellation.cancel() } }
                        else if let output {
                            Text("파일이 준비됐어요").font(.headline)
                            PrimaryButton(title:saving ? "사진 앱에 저장 중…" : "사진 앱에 저장") {
                                saving = true
                                Task { defer { saving = false }; do { try await MonthlyExporter.saveToPhotos(output); photoSaved = true } catch { self.error = error.localizedDescription } }
                            }.disabled(saving)
                            ShareLink(item:output.url) { Label("공유 / 파일에 저장",systemImage:"square.and.arrow.up").frame(maxWidth:.infinity,minHeight:48) }.disabled(saving)
                            Button("다시 만들기") { start(p) }.disabled(saving)
                        } else { PrimaryButton(title:kind == .image ? "이미지 만들기" : "영상 만들기") { start(p) } }
                        if let error { Text(error).font(.subheadline).foregroundStyle(.orange).textSelection(.enabled) }
                        Text("편집 화면과 버튼은 결과물에 들어가지 않습니다.").font(.caption).foregroundStyle(.secondary)
                    }.padding(20)
                }.background(Theme.background)
            }
        }.navigationTitle("내보내기").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement:.confirmationAction) { Button("닫기") { cancellation.cancel(); dismiss() }.disabled(saving) } }
            .onChange(of:kind) { _,_ in resetOutput() }
            .onChange(of:scenePhase) { _,phase in if phase == .background && working { cancellation.cancel() } }
            .onDisappear { cancellation.cancel(); player?.pause() }
            .alert("사진 앱에 저장했습니다",isPresented:$photoSaved) { Button("확인",role:.cancel) { } }
    }
    private func resetOutput() { player?.pause(); player = nil; output = nil; error = nil }
    private func start(_ snapshot: MonthlyProject) {
        resetOutput(); working = true; progress = 0; cancellation = ExportCancellation()
        let token = cancellation,files = store.files,selectedKind = kind
        task = Task {
            defer { working = false; task = nil }
            do {
                let result = try await Task.detached(priority:.userInitiated) {
                    try await MonthlyExporter.run(project:snapshot,files:files,kind:selectedKind,cancellation:token) { value in Task { @MainActor in progress = value } }
                }.value
                output = result; if result.isVideo { player = AVPlayer(url:result.url) }
            } catch is CancellationError { error = "출력을 취소했습니다. 편집 내용은 유지됩니다." }
            catch { self.error = "저장하지 못했습니다. 다시 시도해 주세요.\n"+error.localizedDescription }
        }
    }
}
