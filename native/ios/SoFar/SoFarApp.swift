import SwiftUI

@main @MainActor struct SoFarApp: App {
    var body: some Scene { WindowGroup { StartupView().preferredColorScheme(.dark).tint(Theme.accent) } }
}
@MainActor struct StartupView: View {
    @State private var store: ProjectStore?
    @State private var error: String?
    var body: some View {
        Group {
            if let store { RootView().environmentObject(store) }
            else if let error { VStack(spacing:20) { Text("기록을 열지 못했습니다.").font(.headline); Text(error).font(.caption); Button("다시 시도") { start() } }.padding(24) }
            else { ProgressView("So Far") }
        }.frame(maxWidth:.infinity,maxHeight:.infinity).background(Theme.background)
            .task { if store == nil { start() } }
    }
    private func start() {
        do {
            let root = try FileManager.default.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true).appendingPathComponent("SoFar",isDirectory:true)
            let files = try ProjectFiles(root:root); store = ProjectStore(files:files); error = nil
        } catch { self.error = error.localizedDescription }
    }
}
@MainActor struct RootView: View {
    @EnvironmentObject private var store: ProjectStore
    @State private var tab = 0
    @State private var path: [UUID] = []
    @State private var showCreate = false
    var body: some View {
        TabView(selection:$tab) {
            NavigationStack(path:$path) {
                HomeView(onOpen:{ path.append($0) },onCreate:{ showCreate = true })
                    .navigationDestination(for:UUID.self) { StudioView(projectID:$0) }
            }.tabItem { Label("홈",systemImage:"house") }.tag(0)
            NavigationStack { NewProjectView { id in tab = 0; path.append(id) } }.tabItem { Label("만들기",systemImage:"plus.circle") }.tag(1)
            NavigationStack { RecordsView(onOpen:{ id in tab = 0; path.append(id) }) }.tabItem { Label("기록",systemImage:"photo.on.rectangle") }.tag(2)
        }
        .sheet(isPresented:$showCreate) { NavigationStack { NewProjectView { id in showCreate = false; tab = 0; path.append(id) }.toolbar { ToolbarItem(placement:.cancellationAction) { Button("닫기") { showCreate = false } } } } }
        .alert("확인이 필요합니다",isPresented:Binding(get:{ store.issue != nil },set:{ if !$0 { store.issue = nil } })) { Button("확인",role:.cancel) { store.issue = nil } } message: { Text(store.issue ?? "") }
    }
}
@MainActor struct HomeView: View {
    @EnvironmentObject private var store: ProjectStore
    let onOpen: (UUID)->Void,onCreate: ()->Void
    var body: some View {
        ScrollView {
            VStack(alignment:.leading,spacing:20) {
                Text("So Far").font(.system(size:30,design:.serif))
                Group {
                    if let first = store.projects.first { Button { onOpen(first.id) } label: { ProjectThumbnail(project:first,files:store.files).frame(height:200).clipShape(RoundedRectangle(cornerRadius:12)) }.buttonStyle(.plain) }
                    else { VStack(alignment:.leading,spacing:16) { Text("당신의 한 달을,\n하나의 풍경으로.").font(.system(size:27,design:.serif)); Text("사진을 고르면 날짜에 맞춰 모아드려요.").font(.subheadline).foregroundStyle(.secondary) }.frame(maxWidth:.infinity,minHeight:200,alignment:.leading).padding(.horizontal,16).background(Theme.surface,in:RoundedRectangle(cornerRadius:12)) }
                }
                PrimaryButton(title:"이번 달 캘린더 만들기",action:onCreate)
                HStack { Text("최근 기록").font(.headline); Spacer(); Text("\(store.projects.count)개").font(.caption).foregroundStyle(.secondary) }
                if store.projects.isEmpty { Text("첫 번째 달을 만들어 보세요.").foregroundStyle(.secondary).padding(.vertical,24) }
                ForEach(store.projects.sorted { $0.updatedAt > $1.updatedAt }.prefix(4)) { p in
                    Button { onOpen(p.id) } label: { HStack(spacing:16) { ProjectThumbnail(project:p,files:store.files).frame(width:76,height:100).clipShape(RoundedRectangle(cornerRadius:10)); VStack(alignment:.leading,spacing:6) { Text("\(CalendarMath.shortMonths[p.month-1]) \(String(p.year))").font(.headline); Text("사진 \(p.assets.count)장 · \(p.placements.count)일").font(.caption).foregroundStyle(.secondary) }; Spacer(); Image(systemName:"chevron.right").foregroundStyle(.secondary) } }.buttonStyle(.plain)
                }
            }.padding(20)
        }.background(Theme.background).toolbar { ToolbarItem(placement:.topBarTrailing) { NavigationLink { SettingsView() } label: { Image(systemName:"gearshape").frame(minWidth:44,minHeight:44) }.accessibilityLabel("설정") } }
    }
}
@MainActor struct NewProjectView: View {
    @EnvironmentObject private var store: ProjectStore
    let onCreate: (UUID)->Void
    @State private var year = CalendarMath.currentYear
    @State private var month = CalendarMath.currentMonth
    var body: some View {
        VStack(spacing:24) {
            HStack { Button { year = max(1900,year-1) } label: { Image(systemName:"chevron.left").frame(width:44,height:44) }; Spacer(); Text(String(year)).font(.title2); Spacer(); Button { year = min(2200,year+1) } label: { Image(systemName:"chevron.right").frame(width:44,height:44) } }
            LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:8),count:3),spacing:8) {
                ForEach(1...12,id:\.self) { m in Button { month = m } label: { Text("\(m)월").frame(maxWidth:.infinity,minHeight:48).background(Theme.surface,in:RoundedRectangle(cornerRadius:10)).overlay(RoundedRectangle(cornerRadius:10).stroke(month == m ? Theme.accent : .clear,lineWidth:1.5)) }.buttonStyle(.plain).accessibilityAddTraits(month == m ? .isSelected : []) }
            }
            Text("촬영일이 없는 사진이나 다른 달 사진은 날짜를 직접 지정할 수 있어요.").font(.subheadline).foregroundStyle(.secondary)
            Spacer()
            PrimaryButton(title:"캘린더 만들기") { onCreate(store.create(year:year,month:month)) }
        }.padding(20).background(Theme.background).navigationTitle("한 달 만들기").navigationBarTitleDisplayMode(.inline)
    }
}
@MainActor struct RecordsView: View {
    @EnvironmentObject private var store: ProjectStore
    let onOpen: (UUID)->Void
    @State private var deleting: MonthlyProject?
    var body: some View {
        ScrollView {
            if store.projects.isEmpty { ContentUnavailableView("아직 기록이 없어요",systemImage:"photo.on.rectangle",description:Text("만들기에서 첫 달을 시작해 보세요.")) }
            LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:10),count:3),spacing:20) {
                ForEach(store.projects.sorted { $0.updatedAt > $1.updatedAt }) { p in
                    Button { onOpen(p.id) } label: { VStack(alignment:.leading,spacing:8) { ProjectThumbnail(project:p,files:store.files).aspectRatio(4/5,contentMode:.fit).clipShape(RoundedRectangle(cornerRadius:10)); Text("\(String(p.year)) · \(p.month)월").font(.caption); Text("\(p.assets.count)장").font(.caption).foregroundStyle(.secondary) } }.buttonStyle(.plain).contextMenu { Button("기록 삭제",role:.destructive) { deleting = p } }
                }
            }.padding(20)
        }.background(Theme.background).navigationTitle("기록")
            .confirmationDialog("이 기록을 삭제할까요? 사진 앱의 원본은 삭제하지 않습니다.",isPresented:Binding(get:{ deleting != nil },set:{ if !$0 { deleting = nil } }),titleVisibility:.visible) { Button("기록 삭제",role:.destructive) { if let p = deleting { store.delete(p.id) }; deleting = nil }; Button("취소",role:.cancel) { deleting = nil } }
    }
}
@MainActor struct SettingsView: View {
    @Environment(\.openURL) private var openURL
    var body: some View {
        Form {
            Section("사진과 개인정보") { Text("선택한 사진의 사본과 캘린더는 이 기기에 보관합니다. 계정이나 외부 사진 업로드는 사용하지 않습니다."); Button("사진 저장 권한 설정") { if let url = URL(string:UIApplication.openSettingsURLString) { openURL(url) } } }
            Section { LabeledContent("언어",value:"한국어"); LabeledContent("So Far",value:"개발 버전") }
        }.scrollContentBackground(.hidden).background(Theme.background).navigationTitle("설정")
    }
}
