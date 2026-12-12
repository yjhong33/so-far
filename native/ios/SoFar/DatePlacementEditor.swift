import SwiftUI

@MainActor struct DatePlacementEditor: View {
    let projectID: UUID,assetID: UUID
    @EnvironmentObject private var store: ProjectStore
    @Environment(\.dismiss) private var dismiss
    @State private var day: Int
    init(projectID: UUID,assetID: UUID,initialDay: Int) { self.projectID = projectID; self.assetID = assetID; _day = State(initialValue:initialDay) }
    var body: some View {
        Group {
            if let p = store.project(projectID),let asset = p.asset(assetID) {
                let first = CalendarMath.gregorian.date(from:DateComponents(year:p.year,month:p.month,day:1))!
                let last = CalendarMath.gregorian.date(from:DateComponents(year:p.year,month:p.month,day:CalendarMath.dayCount(p.year,p.month)))!
                ScrollView {
                    VStack(spacing:20) {
                        AssetThumbnail(asset:asset,files:store.files).frame(width:88,height:88).clipShape(RoundedRectangle(cornerRadius:8))
                        VStack(spacing:6) { Text("촬영일 \(asset.captureDateKey ?? "정보 없음")").font(.subheadline).foregroundStyle(.secondary); Text("배치 \(p.month)월 \(day)일").font(.headline) }
                        DatePicker("배치할 날짜",selection:Binding(get:{ CalendarMath.gregorian.date(from:DateComponents(year:p.year,month:p.month,day:day)) ?? first },set:{ day = CalendarMath.gregorian.component(.day,from:$0) }),in:first...last,displayedComponents:.date)
                            .datePickerStyle(.graphical).environment(\.calendar,CalendarMath.gregorian).environment(\.timeZone,TimeZone(secondsFromGMT:0)!).environment(\.locale,Locale(identifier:"ko_KR"))
                        let others = p.assets.filter { $0.id != assetID && $0.assignedDay == day }.count
                        Text(others>0 ? "이 날짜의 사진 \(others)장도 함께 보관하고, 선택한 사진을 대표로 보여줍니다." : "선택한 사진이 이 날짜에 보입니다.").font(.subheadline).foregroundStyle(.secondary).multilineTextAlignment(.center)
                        if let key = asset.captureDateKey,let original = CalendarMath.dateParts(key),original.year == p.year,original.month == p.month {
                            Button("촬영한 날짜로 되돌리기") { day = original.day }.frame(minHeight:44)
                        }
                        Text("사진 앱의 원본과 촬영일은 바뀌지 않습니다.").font(.caption).foregroundStyle(.secondary)
                    }.padding(20)
                }.background(Theme.background)
            } else { ContentUnavailableView("사진을 찾을 수 없습니다",systemImage:"photo") }
        }.navigationTitle("배치할 날짜").navigationBarTitleDisplayMode(.inline).navigationBarBackButtonHidden(true)
            .toolbar { ToolbarItem(placement:.cancellationAction) { Button("취소") { dismiss() } }; ToolbarItem(placement:.confirmationAction) { Button("적용") { store.assign(assetID,day:day,projectID:projectID); dismiss() } } }
    }
}
