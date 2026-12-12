import UIKit
import AVFoundation

final class BackgroundSource: @unchecked Sendable {
    let still: UIImage?
    let generator: AVAssetImageGenerator?
    let duration: Double
    init(project: MonthlyProject,files: ProjectFiles) async throws {
        guard let name = project.backgroundFilename else { still = nil; generator = nil; duration = 0; return }
        let url = try files.assetURL(name)
        if project.backgroundIsVideo {
            let asset = AVURLAsset(url:url), seconds = try await asset.load(.duration).seconds
            guard seconds.isFinite,seconds>0 else { throw AppFailure.message("배경 영상을 읽을 수 없습니다.") }
            let g = AVAssetImageGenerator(asset:asset); g.appliesPreferredTrackTransform = true; g.maximumSize = CGSize(width:1920,height:1920)
            generator = g; duration = seconds; still = nil
        } else {
            guard let image = PhotoImport.image(url:url,maxPixel:2048) else { throw AppFailure.message("배경 사진을 읽을 수 없습니다. 다시 선택해 주세요.") }
            still = image; generator = nil; duration = 0
        }
    }
    func frame(_ t: Double) throws -> UIImage? {
        if let g = generator { return UIImage(cgImage:try g.copyCGImage(at:CMTime(seconds:t.truncatingRemainder(dividingBy:duration),preferredTimescale:600),actualTime:nil)) }
        return still
    }
}
final class SceneRenderer: @unchecked Sendable {
    let project: MonthlyProject,layout: MonthSceneLayout
    let tiles: [Int:UIImage],background: BackgroundSource
    init(project: MonthlyProject,files: ProjectFiles) async throws {
        self.project = try project.validated()
        layout = try MonthSceneLayout.make(year:project.year,month:project.month,width:Double(project.format.width),height:Double(project.format.height),filled:Set(project.placements.map(\.day)))
        var cache: [Int:UIImage] = [:]
        for placement in project.placements {
            guard let asset = project.asset(placement.assetID),let image = PhotoImport.image(url:try files.assetURL(asset.filename),maxPixel:768) else { throw AppFailure.message("\(placement.day)일 사진을 읽을 수 없습니다. 사진을 다시 선택해 주세요.") }
            let r = layout.days[placement.day-1].photo; var crop = placement.crop
            if !placement.editedCrop { crop.aspect = layout.landscape ? .landscape : .square }
            cache[placement.day] = Self.tile(image,crop:crop,size:CGSize(width:r.width,height:r.height))
        }
        tiles = cache; background = try await BackgroundSource(project:project,files:files)
    }
    static func cover(_ image: UIImage,in rect: CGRect) {
        let scale = max(rect.width/image.size.width,rect.height/image.size.height)
        let size = CGSize(width:image.size.width*scale,height:image.size.height*scale)
        image.draw(in:CGRect(x:rect.midX-size.width/2,y:rect.midY-size.height/2,width:size.width,height:size.height))
    }
    static func tile(_ image: UIImage,crop original: PhotoCrop,size: CGSize) -> UIImage {
        var crop = original; crop.clamp(sourceWidth:Double(image.size.width),sourceHeight:Double(image.size.height))
        let ratio = CGFloat(crop.effectiveRatio),w = min(size.width,size.height*ratio),h = w/ratio
        let r = CGRect(x:(size.width-w)/2,y:(size.height-h)/2,width:w,height:h)
        let format = UIGraphicsImageRendererFormat(); format.scale = 1; format.opaque = false
        return UIGraphicsImageRenderer(size:size,format:format).image { c in
            let ctx = c.cgContext
            switch crop.shape {
            case .circle,.circularStamp: UIBezierPath(ovalIn:r).addClip()
            case .rounded: UIBezierPath(roundedRect:r,cornerRadius:0.12*min(w,h)).addClip()
            default: UIBezierPath(rect:r).addClip()
            }
            let cover = max(w/image.size.width,h/image.size.height)*CGFloat(crop.zoom)
            let iw = image.size.width*cover,ih = image.size.height*cover
            image.draw(in:CGRect(x:r.midX-iw/2+CGFloat(crop.dx)*w,y:r.midY-ih/2+CGFloat(crop.dy)*h,width:iw,height:ih))
            func hole(_ x: CGFloat,_ y: CGFloat,_ radius: CGFloat) { ctx.saveGState(); ctx.addEllipse(in:CGRect(x:x-radius,y:y-radius,width:2*radius,height:2*radius)); ctx.clip(); ctx.clear(r); ctx.restoreGState() }
            if crop.shape == .stamp {
                for edge in 0..<4 {
                    let L = edge%2 == 0 ? w : h,n = max(3,Int((L/(0.14*min(w,h))).rounded())),pitch = L/CGFloat(n),radius = min(0.28*pitch,0.045*min(w,h))
                    for i in 0..<n { let p = (CGFloat(i)+0.5)*pitch
                        switch edge { case 0: hole(r.minX+p,r.minY,radius); case 1: hole(r.maxX,r.minY+p,radius); case 2: hole(r.minX+p,r.maxY,radius); default: hole(r.minX,r.minY+p,radius) }
                    }
                }
            }
            if crop.shape == .circularStamp { let R = w/2; for i in 0..<24 { let a = 2*CGFloat.pi*CGFloat(i)/24; hole(r.midX+R*cos(a),r.midY+R*sin(a),0.05*R) } }
        }
    }
    func image(time: Double? = nil) throws -> UIImage {
        let bg = try background.frame(time ?? 0),W = CGFloat(project.format.width),H = CGFloat(project.format.height)
        let format = UIGraphicsImageRendererFormat(); format.scale = 1; format.opaque = true
        return UIGraphicsImageRenderer(size:CGSize(width:W,height:H),format:format).image { c in
            UIColor(red:0.075,green:0.11,blue:0.14,alpha:1).setFill(); c.fill(CGRect(x:0,y:0,width:W,height:H))
            if let bg { Self.cover(bg,in:CGRect(x:0,y:0,width:W,height:H)) }
            UIColor.black.withAlphaComponent(project.dim).setFill(); c.fill(CGRect(x:0,y:0,width:W,height:H))
            let ctx = c.cgContext,scale = CGFloat(layout.scale); ctx.translateBy(x:W*(1-scale)/2,y:CGFloat(layout.top)); ctx.scaleBy(x:scale,y:scale)
            func text(_ run: LayoutText,value: String? = nil) {
                let size = CGFloat(run.size),base = UIFont.systemFont(ofSize:size)
                let font = run.serif ? UIFont(descriptor:base.fontDescriptor.withDesign(.serif) ?? base.fontDescriptor,size:size) : base
                let attrs: [NSAttributedString.Key:Any] = [.font:font,.foregroundColor:UIColor.white],value = value ?? run.value
                let width = (value as NSString).size(withAttributes:attrs).width
                (value as NSString).draw(at:CGPoint(x:CGFloat(run.x)-(run.centered ? width/2 : 0),y:CGFloat(run.baseline)-font.ascender),withAttributes:attrs)
            }
            let title = layout.landscape ? (project.title == CalendarMath.shortMonths[project.month-1] ? CalendarMath.fullMonths[project.month-1] : project.title.uppercased()) : project.title
            text(layout.title,value:title)
            if project.showWeekdays { layout.weekdays.forEach { text($0) } }
            let ordered = project.placements.sorted { $0.day < $1.day }
            for slot in layout.days {
                if project.showDates,let date = slot.date { text(date) }
                guard let image = tiles[slot.day],let index = ordered.firstIndex(where:{$0.day == slot.day}) else { continue }
                var alpha = 1.0,photoScale = 1.0
                if let t = time {
                    let available = Double(project.duration)-1.5,fade = min(0.30,available/2)
                    let start = project.motion == .allAtOnce ? 0 : Double(index)*(available-fade)/Double(max(1,ordered.count-1))
                    let v = max(0,min(1,(t-start)/fade)); alpha = v*v*(3-2*v)
                    photoScale = project.motion == .oneByOne ? 0.96+0.04*alpha : 1
                }
                let r = slot.photo
                image.draw(in:CGRect(x:r.x+r.width*(1-photoScale)/2,y:r.y+r.height*(1-photoScale)/2,width:r.width*photoScale,height:r.height*photoScale),blendMode:.normal,alpha:CGFloat(alpha))
            }
        }
    }
}
