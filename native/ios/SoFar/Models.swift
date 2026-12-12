import Foundation

enum CanvasFormat: String, Codable, CaseIterable, Identifiable, Sendable {
    case portrait, landscape, wide, feed, square
    var id: String { rawValue }
    var width: Int { switch self { case .landscape: return 1620; case .wide: return 1920; default: return 1080 } }
    var height: Int { switch self { case .portrait: return 1920; case .feed: return 1350; default: return 1080 } }
    var label: String { switch self { case .portrait: return "세로 9:16"; case .landscape: return "가로 3:2"; case .wide: return "가로 16:9"; case .feed: return "4:5"; case .square: return "1:1" } }
}
enum PhotoShape: String, Codable, CaseIterable, Identifiable, Sendable {
    case square, circle, rounded, stamp, circularStamp
    var id: String { rawValue }
    var label: String { switch self { case .square: return "사각"; case .circle: return "원형"; case .rounded: return "라운드"; case .stamp: return "사각 우표"; case .circularStamp: return "원형 우표" } }
}
enum CropAspect: String, Codable, CaseIterable, Sendable { case square = "1:1", portrait = "3:4", landscape = "4:3"
    var ratio: Double { switch self { case .square: return 1; case .portrait: return 0.75; case .landscape: return 4/3 } }
}
struct PhotoCrop: Codable, Equatable, Sendable {
    var zoom = 1.0, dx = 0.0, dy = 0.0
    var shape = PhotoShape.square
    var aspect = CropAspect.square
    var effectiveRatio: Double { shape == .circle || shape == .circularStamp ? 1 : aspect.ratio }
    mutating func clamp(sourceWidth: Double, sourceHeight: Double) {
        zoom = max(1,min(5,zoom.isFinite ? zoom : 1))
        let w = effectiveRatio, h = 1.0, cover = max(w/max(1,sourceWidth),h/max(1,sourceHeight))*zoom
        let mx = max(0,(sourceWidth*cover-w)/(2*w)), my = max(0,(sourceHeight*cover-h)/(2*h))
        dx = max(-mx,min(mx,dx.isFinite ? dx : 0)); dy = max(-my,min(my,dy.isFinite ? dy : 0))
    }
}
struct PhotoAsset: Identifiable, Codable, Equatable, Sendable {
    var id: UUID
    var filename: String
    var captureDateKey: String?
    var assignedDay: Int?
    var importedTimeZone: String
    var captureOffset: String?
}
struct PhotoPlacement: Identifiable, Codable, Equatable, Sendable {
    var id: Int { day }
    var day: Int
    var assetID: UUID
    var crop: PhotoCrop
    var editedCrop = false
}
enum MotionEffect: String, Codable, CaseIterable, Sendable { case oneByOne, softFade, allAtOnce
    var label: String { switch self { case .oneByOne: return "하나씩 등장"; case .softFade: return "부드럽게 등장"; case .allAtOnce: return "동시에 등장" } }
}
struct MonthlyProject: Identifiable, Codable, Equatable, Sendable {
    var schemaVersion = 1
    var id = UUID()
    var year: Int, month: Int // 1-based Gregorian month.
    var assets: [PhotoAsset] = []
    var placements: [PhotoPlacement] = []
    var format = CanvasFormat.portrait
    var shape = PhotoShape.square
    var title: String
    var showDates = true, showWeekdays = true
    var backgroundFilename: String?
    var backgroundIsVideo = false
    var dim = 0.22
    var motion = MotionEffect.oneByOne
    var duration = 10
    var updatedAt = Date()
    static func new(year: Int, month: Int) -> MonthlyProject { MonthlyProject(year:year,month:month,title:CalendarMath.shortMonths[max(0,min(11,month-1))]) }
    func asset(_ id: UUID) -> PhotoAsset? { assets.first { $0.id == id } }
    func placement(_ day: Int) -> PhotoPlacement? { placements.first { $0.day == day } }
    func validated() throws -> MonthlyProject {
        guard schemaVersion == 1, (1900...2200).contains(year), (1...12).contains(month), [5,10,15,30].contains(duration), dim.isFinite, (0...0.75).contains(dim), title.count <= 40 else { throw AppFailure.message("프로젝트 형식을 읽을 수 없습니다.") }
        let ids = Set(assets.map(\.id)); guard ids.count == assets.count, Set(placements.map(\.day)).count == placements.count else { throw AppFailure.message("프로젝트의 사진/날짜가 중복되었습니다.") }
        for a in assets { guard ProjectFiles.isSafeFilename(a.filename), a.assignedDay == nil || (1...CalendarMath.dayCount(year,month)).contains(a.assignedDay!) else { throw AppFailure.message("사진 참조를 확인해 주세요.") } }
        if let name = backgroundFilename { guard ProjectFiles.isSafeFilename(name) else { throw AppFailure.message("배경 참조가 올바르지 않습니다.") } }
        for p in placements { guard ids.contains(p.assetID), (1...CalendarMath.dayCount(year,month)).contains(p.day), [p.crop.zoom,p.crop.dx,p.crop.dy].allSatisfy(\.isFinite), (1...5).contains(p.crop.zoom) else { throw AppFailure.message("사진 배치가 올바르지 않습니다.") } }
        return self
    }
}
enum AppFailure: LocalizedError { case message(String)
    var errorDescription: String? { switch self { case .message(let value): return value } }
}
enum CalendarMath {
    static let shortMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
    static let fullMonths = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"]
    static var currentYear: Int { var c = Calendar(identifier:.gregorian); c.timeZone = .current; return c.component(.year,from:Date()) }
    static var currentMonth: Int { var c = Calendar(identifier:.gregorian); c.timeZone = .current; return c.component(.month,from:Date()) }
    static var gregorian: Calendar { var c = Calendar(identifier:.gregorian); c.timeZone = TimeZone(secondsFromGMT:0)!; return c }
    static func dayCount(_ year: Int,_ month: Int) -> Int { guard let d = gregorian.date(from:DateComponents(year:year,month:month,day:1)) else { return 0 }; return gregorian.range(of:.day,in:.month,for:d)?.count ?? 0 }
    static func offset(_ year: Int,_ month: Int) -> Int { guard let d = gregorian.date(from:DateComponents(year:year,month:month,day:1)) else { return 0 }; return (gregorian.component(.weekday,from:d)-2+7)%7 }
    static func dateParts(_ key: String) -> (year:Int,month:Int,day:Int)? {
        let fields = key.split(separator:"-",omittingEmptySubsequences:false)
        guard fields.count == 3,fields[0].count == 4,fields[1].count == 2,fields[2].count == 2,let year = Int(fields[0]),let month = Int(fields[1]),let day = Int(fields[2]),(1900...2200).contains(year),(1...12).contains(month),(1...dayCount(year,month)).contains(day) else { return nil }
        return (year,month,day)
    }
}

extension MonthlyProject {
    /// Changes only the calendar assignment, never the photo's capture metadata.
    @discardableResult mutating func placePhoto(_ assetID: UUID,on day: Int,makeRepresentative: Bool = true) throws -> Bool {
        guard (1...CalendarMath.dayCount(year,month)).contains(day),let index = assets.firstIndex(where:{$0.id == assetID}) else { throw AppFailure.message("이 달 안의 날짜와 사진을 선택해 주세요.") }
        let oldDay = assets[index].assignedDay,oldPlacement = placements.first { $0.assetID == assetID }
        if oldDay == day && (!makeRepresentative || placement(day)?.assetID == assetID) { return false }
        assets[index].assignedDay = day
        placements.removeAll { $0.assetID == assetID }
        if let oldDay,oldDay != day,oldPlacement != nil,placement(oldDay) == nil,let other = assets.first(where:{$0.assignedDay == oldDay}) {
            placements.append(PhotoPlacement(day:oldDay,assetID:other.id,crop:PhotoCrop(shape:shape)))
        }
        if makeRepresentative || placement(day) == nil {
            placements.removeAll { $0.day == day }
            var next = oldPlacement ?? PhotoPlacement(day:day,assetID:assetID,crop:PhotoCrop(shape:shape))
            next.day = day; placements.append(next)
        }
        return true
    }
}
