import XCTest
@testable import SoFarCore

final class CoreTests: XCTestCase {
    func testGregorianDates() {
        XCTAssertEqual(CalendarMath.offset(2026,10),3)
        XCTAssertEqual(CalendarMath.offset(2026,11),6)
        XCTAssertEqual(CalendarMath.dayCount(2024,2),29)
        XCTAssertEqual(CalendarMath.dayCount(2100,2),28)
        XCTAssertNil(CalendarMath.dateParts("2026-02-30"))
        XCTAssertNil(CalendarMath.dateParts("2026-01-01-extra"))
        XCTAssertNil(CalendarMath.dateParts("2026-1-1"))
    }
    func testModesAndSixWeekMonth() throws {
        for format in CanvasFormat.allCases {
            for month in [10,11] {
                let layout = try MonthSceneLayout.make(year:2026,month:month,width:Double(format.width),height:Double(format.height),filled:[1,2,3])
                XCTAssertEqual(layout.days.count,CalendarMath.dayCount(2026,month))
                XCTAssertEqual(layout.days[0].column,CalendarMath.offset(2026,month))
                XCTAssertEqual(layout.title.value,format.width>format.height ? CalendarMath.fullMonths[month-1] : CalendarMath.shortMonths[month-1])
                XCTAssertEqual(layout.days[0].date == nil,format.width>format.height)
                for d in layout.days {
                    let r = d.photo,s = layout.scale,x = Double(format.width)*(1-s)/2+r.x*s,y = layout.top+r.y*s
                    XCTAssertGreaterThanOrEqual(x,0); XCTAssertGreaterThanOrEqual(y,0)
                    XCTAssertLessThanOrEqual(x+r.width*s,Double(format.width)+0.001)
                    XCTAssertLessThanOrEqual(y+r.height*s,Double(format.height)+0.001)
                }
            }
        }
    }
    func testCropClampDoesNotExposeEmptyPixels() {
        for shape in PhotoShape.allCases {
            for aspect in CropAspect.allCases {
                var crop = PhotoCrop(zoom:4,dx:999,dy:-999,shape:shape,aspect:aspect)
                crop.clamp(sourceWidth:300,sourceHeight:200)
                let w = crop.effectiveRatio,h = 1.0,cover = max(w/300,h/200)*crop.zoom
                XCTAssertLessThanOrEqual(abs(crop.dx),(300*cover-w)/(2*w)+1e-9)
                XCTAssertLessThanOrEqual(abs(crop.dy),(200*cover-h)/(2*h)+1e-9)
                if shape == .circle || shape == .circularStamp { XCTAssertEqual(crop.effectiveRatio,1) }
            }
        }
        var bad = PhotoCrop(zoom:.nan,dx:.infinity,dy:-.infinity); bad.clamp(sourceWidth:300,sourceHeight:200)
        XCTAssertTrue(bad.zoom.isFinite && bad.dx.isFinite && bad.dy.isFinite)
    }
    func testAtomicRoundTripAndCorruptFilePreservation() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at:root) }
        let files = try ProjectFiles(root:root)
        var p = MonthlyProject.new(year:2026,month:10)
        let original = Data([0,1,2,3]),filename = try files.writeAsset(original,owner:p.id)
        let a = PhotoAsset(id:UUID(),filename:filename,captureDateKey:"2026-10-01",assignedDay:1,importedTimeZone:"Asia/Seoul",captureOffset:"+09:00")
        p.assets = [a]; p.placements = [PhotoPlacement(day:1,assetID:a.id,crop:PhotoCrop())]; try files.save(p)
        let corrupt = files.projectsURL.appendingPathComponent(UUID().uuidString+".json"),bad = Data("invalid JSON".utf8)
        try bad.write(to:corrupt)
        let loaded = try files.load()
        XCTAssertEqual(loaded.projects.count,1); XCTAssertEqual(loaded.errors.count,1)
        XCTAssertEqual(loaded.projects[0].placements,p.placements)
        XCTAssertEqual(try Data(contentsOf:files.assetURL(filename)),original)
        XCTAssertEqual(try Data(contentsOf:corrupt),bad)
    }
    func testInvalidReferencesAndDuplicateDateRejected() throws {
        var p = MonthlyProject.new(year:2026,month:10)
        p.placements = [PhotoPlacement(day:1,assetID:UUID(),crop:PhotoCrop())]
        XCTAssertThrowsError(try p.validated())
        let a = PhotoAsset(id:UUID(),filename:"copy.img",captureDateKey:nil,assignedDay:1,importedTimeZone:"UTC",captureOffset:nil)
        p.assets = [a]; p.placements = [PhotoPlacement(day:1,assetID:a.id,crop:PhotoCrop()),PhotoPlacement(day:1,assetID:a.id,crop:PhotoCrop())]
        XCTAssertThrowsError(try p.validated())
        XCTAssertFalse(ProjectFiles.isSafeFilename("../original.jpg")); XCTAssertFalse(ProjectFiles.isSafeFilename(".."))
    }
    func testOnlyExpiredAppExportFilesArePruned() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at:root) }
        let files = try ProjectFiles(root:root)
        for name in ["export-1-old.png","export-99990-new.png","keep.png"] { try Data([0]).write(to:files.exportsURL.appendingPathComponent(name)) }
        files.pruneExports(now:Date(timeIntervalSince1970:100000))
        XCTAssertFalse(FileManager.default.fileExists(atPath:files.exportsURL.appendingPathComponent("export-1-old.png").path))
        XCTAssertTrue(FileManager.default.fileExists(atPath:files.exportsURL.appendingPathComponent("export-99990-new.png").path))
        XCTAssertTrue(FileManager.default.fileExists(atPath:files.exportsURL.appendingPathComponent("keep.png").path))
    }
    func testDeleteKeepsSharedAndExternalOriginal() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at:root) }
        let files = try ProjectFiles(root:root.appendingPathComponent("app"))
        let original = root.appendingPathComponent("original.jpg"),data = Data([5,6,7]); try data.write(to:original)
        var a = MonthlyProject.new(year:2026,month:10),b = MonthlyProject.new(year:2026,month:11)
        let filename = try files.writeAsset(data,owner:a.id)
        let asset = PhotoAsset(id:UUID(),filename:filename,captureDateKey:nil,assignedDay:nil,importedTimeZone:"UTC",captureOffset:nil)
        a.assets = [asset]; b.assets = [asset]; try files.save(a); try files.save(b)
        try files.remove(a,remaining:[b])
        XCTAssertEqual(try Data(contentsOf:original),data)
        XCTAssertEqual(try Data(contentsOf:files.assetURL(filename)),data)
        XCTAssertEqual(try files.load().projects.count,1)
    }
    func testFreePlacementKeepsCaptureMetadataCropAndCompanions() throws {
        var p = MonthlyProject.new(year:2026,month:12)
        let a = PhotoAsset(id:UUID(),filename:"a.img",captureDateKey:"2026-11-07",assignedDay:3,importedTimeZone:"Asia/Seoul",captureOffset:"+09:00")
        let b = PhotoAsset(id:UUID(),filename:"b.img",captureDateKey:"2026-12-03",assignedDay:3,importedTimeZone:"Asia/Seoul",captureOffset:nil)
        let c = PhotoAsset(id:UUID(),filename:"c.img",captureDateKey:"2026-12-10",assignedDay:10,importedTimeZone:"Asia/Seoul",captureOffset:nil)
        p.assets = [a,b,c]; p.placements = [PhotoPlacement(day:3,assetID:a.id,crop:PhotoCrop(zoom:2),editedCrop:true),PhotoPlacement(day:10,assetID:c.id,crop:PhotoCrop())]
        XCTAssertTrue(try p.placePhoto(a.id,on:10)); XCTAssertEqual(p.assets.count,3)
        XCTAssertEqual(p.assets[0].captureDateKey,"2026-11-07"); XCTAssertEqual(p.assets[0].captureOffset,"+09:00")
        XCTAssertEqual(p.assets.filter { $0.assignedDay == 10 }.count,2)
        XCTAssertEqual(p.placement(3)?.assetID,b.id); XCTAssertEqual(p.placement(10)?.assetID,a.id)
        XCTAssertEqual(p.placement(10)?.crop.zoom,2); XCTAssertEqual(p.placement(10)?.editedCrop,true)
        let before = p; XCTAssertFalse(try p.placePhoto(a.id,on:10)); XCTAssertEqual(p,before)
        let restored = try JSONDecoder().decode(MonthlyProject.self,from:JSONEncoder().encode(p))
        XCTAssertEqual(restored.assets[0].assignedDay,10); XCTAssertEqual(restored.assets[0].captureDateKey,a.captureDateKey)
    }
    func testInvalidFreePlacementDoesNotMutateProject() throws {
        var p = MonthlyProject.new(year:2026,month:2)
        let a = PhotoAsset(id:UUID(),filename:"a.img",captureDateKey:nil,assignedDay:1,importedTimeZone:"UTC",captureOffset:nil)
        p.assets = [a]; let before = p
        XCTAssertThrowsError(try p.placePhoto(a.id,on:29)); XCTAssertThrowsError(try p.placePhoto(UUID(),on:1)); XCTAssertEqual(p,before)
    }

}
