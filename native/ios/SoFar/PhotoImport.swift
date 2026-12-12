import Foundation
import ImageIO
import UIKit

enum PhotoImport {
    static func decodeAsset(_ data: Data,project: MonthlyProject,files: ProjectFiles) throws -> PhotoAsset {
        guard data.count <= 50*1024*1024, let source = CGImageSourceCreateWithData(data as CFData,nil), CGImageSourceGetCount(source)>0, CGImageSourceCreateThumbnailAtIndex(source,0,[kCGImageSourceCreateThumbnailFromImageAlways as String:true,kCGImageSourceCreateThumbnailWithTransform as String:true,kCGImageSourceThumbnailMaxPixelSize as String:64] as CFDictionary) != nil else { throw AppFailure.message("읽을 수 없는 사진이거나 50MB를 초과했습니다.") }
        let properties = CGImageSourceCopyPropertiesAtIndex(source,0,nil) as? [String:Any]
        let exif = properties?[kCGImagePropertyExifDictionary as String] as? [String:Any]
        let original = exif?[kCGImagePropertyExifDateTimeOriginal as String] as? String
        let key = original.map { String($0.prefix(10)).replacingOccurrences(of:":",with:"-") }
        let parsed = key.flatMap(CalendarMath.dateParts)
        let validKey = parsed == nil ? nil : key
        let day = parsed.flatMap { $0.year == project.year && $0.month == project.month ? $0.day : nil }
        let filename = try files.writeAsset(data,owner:project.id)
        return PhotoAsset(id:UUID(),filename:filename,captureDateKey:validKey,assignedDay:day,importedTimeZone:TimeZone.current.identifier,captureOffset:exif?["OffsetTimeOriginal"] as? String)
    }
    static func image(url: URL,maxPixel: Int) -> UIImage? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL,nil),let cg = CGImageSourceCreateThumbnailAtIndex(source,0,[kCGImageSourceCreateThumbnailFromImageAlways as String:true,kCGImageSourceCreateThumbnailWithTransform as String:true,kCGImageSourceThumbnailMaxPixelSize as String:maxPixel,kCGImageSourceShouldCacheImmediately as String:true] as CFDictionary) else { return nil }
        return UIImage(cgImage:cg)
    }
}
