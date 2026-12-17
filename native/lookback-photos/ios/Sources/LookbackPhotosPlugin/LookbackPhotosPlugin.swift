import Foundation
import Capacitor
import Photos
import PhotosUI
import UIKit
import UniformTypeIdentifiers

/// Lookback's bridge to the iPhone photo library.
///
/// - `monthPhotos` lists the photos taken in one month, grouped by the device's local day.
/// - `thumbnails` / `image` read pixels on demand; nothing is copied until the user picks a photo.
/// - `appendFile` writes a large file (video) to the temporary folder in base64 pieces.
/// - `shareFile` hands a finished calendar image or video to the system share sheet.
/// All work stays on the device. No method sends photos anywhere.
@objc(LookbackPhotosPlugin)
public class LookbackPhotosPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LookbackPhotosPlugin"
    public let jsName = "LookbackPhotos"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "monthPhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "thumbnails", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "image", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manageLimited", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appendFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "original", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieCapabilities", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieBegin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieLayer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieRender", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieCancel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieDiscard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "movieShare", returnType: CAPPluginReturnPromise)
    ]

    private let movieQueue = DispatchQueue(label:"app.lookback.video",qos:.userInitiated)
    private let movieLock = NSLock()
    private var movieJobs: [String:LookbackMovieJob] = [:]
    private var backgroundObserver: NSObjectProtocol?
    public override func load() {
        movieQueue.async { self.pruneTemporaryExports() }
        backgroundObserver = NotificationCenter.default.addObserver(forName:UIApplication.didEnterBackgroundNotification,object:nil,queue:nil) { [weak self] _ in
            guard let self else { return }; self.movieLock.lock(); let jobs = Array(self.movieJobs.values); self.movieLock.unlock(); jobs.forEach { $0.cancel() }
        }
    }
    deinit { if let backgroundObserver { NotificationCenter.default.removeObserver(backgroundObserver) } }
    private var exportRoot: URL { FileManager.default.urls(for:.cachesDirectory,in:.userDomainMask)[0].appendingPathComponent("LookbackExports",isDirectory:true) }
    private func movieJob(_ call: CAPPluginCall) throws -> LookbackMovieJob {
        guard let token = call.getString("token"), UUID(uuidString:token) != nil else { throw MovieFailure.invalid }
        movieLock.lock(); let job = movieJobs[token]; movieLock.unlock()
        guard let job else { throw MovieFailure.missing }; return job
    }
    @objc func movieCapabilities(_ call: CAPPluginCall) { call.resolve(["version":1,"nativeVideo":true,"originalPhotos":true]) }
    @objc func movieBegin(_ call: CAPPluginCall) {
        movieQueue.async {
            do { let job = try LookbackMovieJob(root:self.exportRoot); self.movieLock.lock(); self.movieJobs[job.token] = job; self.movieLock.unlock(); call.resolve(["token":job.token]) }
            catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func movieLayer(_ call: CAPPluginCall) {
        guard let name = call.getString("name"), let data = call.getString("data") else { call.reject("사진 데이터를 확인해 주세요."); return }
        movieQueue.async { do { try self.movieJob(call).write(name:name,base64:data); call.resolve() } catch { call.reject(error.localizedDescription) } }
    }
    @objc func movieRender(_ call: CAPPluginCall) {
        guard let object = call.getObject("plan"), let bytes = try? JSONSerialization.data(withJSONObject:object), let plan = try? JSONDecoder().decode(LookbackMoviePlan.self,from:bytes) else { call.reject("영상 설정을 확인해 주세요."); return }
        movieQueue.async {
            do {
                let job = try self.movieJob(call)
                let (url,width,height) = try job.render(plan) { progress in self.notifyListeners("movieProgress",data:["token":job.token,"progress":progress]) }
                call.resolve(["token":job.token,"fileUrl":url.absoluteString,"width":width,"height":height,"frames":plan.frames,"fps":plan.fps])
            } catch MovieFailure.cancelled { call.reject(MovieFailure.cancelled.localizedDescription,"CANCELLED") }
            catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func movieCancel(_ call: CAPPluginCall) { do { try movieJob(call).cancel(); call.resolve() } catch { call.resolve() } }
    @objc func movieDiscard(_ call: CAPPluginCall) {
        movieQueue.async { do { let job = try self.movieJob(call); job.cancel(); try? FileManager.default.removeItem(at:job.directory); self.movieLock.lock(); self.movieJobs.removeValue(forKey:job.token); self.movieLock.unlock(); call.resolve() } catch { call.resolve() } }
    }
    @objc func movieShare(_ call: CAPPluginCall) {
        do { let job = try movieJob(call),url = job.directory.appendingPathComponent("Lookback.mp4"); guard FileManager.default.fileExists(atPath:url.path) else { call.reject("파일을 다시 준비해 주세요.","UNAVAILABLE_FILE"); return }; presentShare(url,call:call) }
        catch { call.reject(error.localizedDescription,"UNAVAILABLE_FILE") }
    }
    private func presentShare(_ url: URL,call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else { call.reject("공유 화면을 열 수 없어요."); return }
            let sheet = UIActivityViewController(activityItems:[url],applicationActivities:nil)
            if let popover = sheet.popoverPresentationController { popover.sourceView = controller.view; popover.sourceRect = CGRect(x:controller.view.bounds.midX,y:controller.view.bounds.maxY-96,width:1,height:1); popover.permittedArrowDirections = [] }
            sheet.completionWithItemsHandler = { _,completed,_,error in if let error { call.reject(error.localizedDescription) } else { call.resolve(["completed":completed]) } }
            controller.present(sheet,animated:true)
        }
    }
    @objc func original(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let asset = PHAsset.fetchAssets(withLocalIdentifiers:[id],options:nil).firstObject else { call.reject("사진을 찾을 수 없어요."); return }
        let options = PHImageRequestOptions(); options.version = .current; options.deliveryMode = .highQualityFormat; options.isNetworkAccessAllowed = true
        imageManager.requestImageDataAndOrientation(for:asset,options:options) { data,type,_,info in
            guard let data else { call.reject("원본 사진을 읽지 못했어요. iCloud 사진이라면 인터넷 연결을 확인해 주세요."); return }
            self.work.async {
                do {
                    guard data.count <= 50 * 1024 * 1024 else { call.reject("50MB 이하의 사진을 선택해 주세요."); return }
                    let format = type.flatMap { UTType($0) },ext = format?.preferredFilenameExtension ?? "img",root = self.exportRoot.appendingPathComponent("originals",isDirectory:true)
                    try FileManager.default.createDirectory(at:root,withIntermediateDirectories:true)
                    let name = UUID().uuidString + "." + ext,url = root.appendingPathComponent(name)
                    try data.write(to:url,options:.atomic)
                    call.resolve(["fileUrl":url.absoluteString,"filename":name,"mimeType":format?.preferredMIMEType ?? "application/octet-stream","bytes":data.count])
                } catch { call.reject("원본 사진을 준비하지 못했어요.") }
            }
        }
    }

    private func pruneTemporaryExports() {
        let root = exportRoot,cutoff = Date().addingTimeInterval(-86400),keys: Set<URLResourceKey> = [.contentModificationDateKey,.isDirectoryKey]
        guard let children = try? FileManager.default.contentsOfDirectory(at:root,includingPropertiesForKeys:Array(keys)) else { return }
        for child in children {
            if child.lastPathComponent == "originals" {
                for original in (try? FileManager.default.contentsOfDirectory(at:child,includingPropertiesForKeys:[.contentModificationDateKey])) ?? [] {
                    if let modified = try? original.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate,modified < cutoff { try? FileManager.default.removeItem(at:original) }
                }
            } else if UUID(uuidString:child.lastPathComponent) != nil,let modified = try? child.resourceValues(forKeys:keys).contentModificationDate,modified < cutoff { try? FileManager.default.removeItem(at:child) }
        }
    }

    private let imageManager = PHCachingImageManager()
    private let work = DispatchQueue(label: "app.lookback.photos", qos: .userInitiated, attributes: .concurrent)

    private func statusName(_ status: PHAuthorizationStatus) -> String {
        switch status {
        case .authorized: return "authorized"
        case .limited: return "limited"
        case .denied: return "denied"
        case .restricted: return "restricted"
        case .notDetermined: return "notDetermined"
        @unknown default: return "denied"
        }
    }

    private func currentStatus() -> String {
        statusName(PHPhotoLibrary.authorizationStatus(for: .readWrite))
    }

    // MARK: Permission

    @objc func status(_ call: CAPPluginCall) {
        call.resolve(["status": currentStatus()])
    }

    @objc func requestAccess(_ call: CAPPluginCall) {
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
            call.resolve(["status": self.statusName(status)])
        }
    }

    @objc func manageLimited(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else {
                call.reject("사진 선택 화면을 열 수 없어요.")
                return
            }
            PHPhotoLibrary.shared().presentLimitedLibraryPicker(from: controller) { _ in
                call.resolve(["status": self.currentStatus()])
            }
        }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else {
                call.resolve(["opened": false])
                return
            }
            UIApplication.shared.open(url, options: [:]) { opened in
                call.resolve(["opened": opened])
            }
        }
    }

    // MARK: Library

    /// Photos (not videos) whose creation date falls in the month, in the device's time zone.
    @objc func monthPhotos(_ call: CAPPluginCall) {
        guard let year = call.getInt("year"), let month = call.getInt("month"), (1900...2200).contains(year), (1...12).contains(month) else {
            call.reject("year and month are required")
            return
        }
        var calendar = Calendar(identifier:.gregorian)
        calendar.timeZone = .current
        guard let start = calendar.date(from: DateComponents(year: year, month: month, day: 1)),
              let end = calendar.date(byAdding: .month, value: 1, to: start) else {
            call.reject("invalid month")
            return
        }
        work.async {
            let options = PHFetchOptions()
            options.predicate = NSPredicate(
                format: "mediaType == %d AND creationDate >= %@ AND creationDate < %@",
                PHAssetMediaType.image.rawValue, start as NSDate, end as NSDate
            )
            options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: true)]
            let result = PHAsset.fetchAssets(with: options)
            var photos: [[String: Any]] = []
            photos.reserveCapacity(result.count)
            result.enumerateObjects { asset, _, _ in
                guard let date = asset.creationDate else { return }
                photos.append([
                    "id": asset.localIdentifier,
                    "day": calendar.component(.day, from: date),
                    "time": Int(date.timeIntervalSince1970 * 1000),
                    "favorite": asset.isFavorite,
                    "screenshot": asset.mediaSubtypes.contains(.photoScreenshot),
                    "width": asset.pixelWidth,
                    "height": asset.pixelHeight
                ])
            }
            call.resolve(["photos": photos, "status": self.currentStatus()])
        }
    }

    /// Small square previews as JPEG data URLs, keyed by photo id.
    @objc func thumbnails(_ call: CAPPluginCall) {
        let ids = (call.getArray("ids") ?? []).compactMap { $0 as? String }
        if ids.isEmpty {
            call.resolve(["items": [String: String]()])
            return
        }
        let side = CGFloat(min(max(call.getInt("size") ?? 360, 64), 800))
        let assets = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
        let options = PHImageRequestOptions()
        options.deliveryMode = .highQualityFormat
        options.resizeMode = .fast
        options.isNetworkAccessAllowed = true
        let group = DispatchGroup()
        let lock = NSLock()
        var items: [String: String] = [:]
        assets.enumerateObjects { asset, _, _ in
            group.enter()
            self.imageManager.requestImage(
                for: asset,
                targetSize: CGSize(width: side, height: side),
                contentMode: .aspectFill,
                options: options
            ) { image, info in
                if (info?[PHImageResultIsDegradedKey] as? Bool) == true { return }
                if let image = image, let data = image.jpegData(compressionQuality: 0.72) {
                    lock.lock()
                    items[asset.localIdentifier] = "data:image/jpeg;base64," + data.base64EncodedString()
                    lock.unlock()
                }
                group.leave()
            }
        }
        group.notify(queue: work) {
            call.resolve(["items": items])
        }
    }

    /// One picked photo, upright, as a JPEG data URL no longer than `maxEdge` pixels.
    @objc func image(_ call: CAPPluginCall) {
        guard let id = call.getString("id"),
              let asset = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject else {
            call.reject("사진을 찾을 수 없어요.")
            return
        }
        let maxEdge = CGFloat(min(max(call.getInt("maxEdge") ?? 3000, 512), 6000))
        let longest = CGFloat(max(asset.pixelWidth, asset.pixelHeight, 1))
        let scale = min(1, maxEdge / longest)
        let target = CGSize(
            width: max(1, (CGFloat(asset.pixelWidth) * scale).rounded()),
            height: max(1, (CGFloat(asset.pixelHeight) * scale).rounded())
        )
        let options = PHImageRequestOptions()
        options.deliveryMode = .highQualityFormat
        options.resizeMode = .exact
        options.version = .current
        options.isNetworkAccessAllowed = true
        imageManager.requestImage(for: asset, targetSize: target, contentMode: .aspectFit, options: options) { image, info in
            if (info?[PHImageResultIsDegradedKey] as? Bool) == true { return }
            guard let image = image else {
                let inCloud = (info?[PHImageResultIsInCloudKey] as? Bool) ?? false
                call.reject(inCloud ? "iCloud에서 사진을 받지 못했어요. 인터넷 연결을 확인해 주세요." : "사진을 열지 못했어요.")
                return
            }
            self.work.async {
                let pixels = CGSize(width: image.size.width * image.scale, height: image.size.height * image.scale)
                let format = UIGraphicsImageRendererFormat()
                format.scale = 1
                format.opaque = true
                format.preferredRange = .standard
                // Redraw so the JPEG is upright with no orientation flag for the web view to interpret.
                let upright = UIGraphicsImageRenderer(size: pixels, format: format).image { _ in
                    image.draw(in: CGRect(origin: .zero, size: pixels))
                }
                guard let data = upright.jpegData(compressionQuality: 0.9) else {
                    call.reject("사진을 변환하지 못했어요.")
                    return
                }
                call.resolve([
                    "dataUrl": "data:image/jpeg;base64," + data.base64EncodedString(),
                    "width": Int(pixels.width),
                    "height": Int(pixels.height)
                ])
            }
        }
    }

    // MARK: Share

    private func shareURL(_ call: CAPPluginCall) -> URL {
        let rawName = call.getString("filename") ?? "Lookback"
        let name = rawName.replacingOccurrences(of: "/", with: "-").replacingOccurrences(of: ":", with: "-")
        return FileManager.default.temporaryDirectory.appendingPathComponent(name)
    }

    /// Appends one base64 piece to a file in the temporary folder (`reset` starts a new file).
    /// Large videos go through here so no single bridge message holds the whole file.
    @objc func appendFile(_ call: CAPPluginCall) {
        guard let base64 = call.getString("data"), let data = Data(base64Encoded: base64) else {
            call.reject("파일 조각이 비어 있어요.")
            return
        }
        let url = shareURL(call)
        do {
            if call.getBool("reset") ?? false {
                try? FileManager.default.removeItem(at: url)
            }
            if FileManager.default.fileExists(atPath: url.path) {
                let handle = try FileHandle(forWritingTo: url)
                defer { try? handle.close() }
                try handle.seekToEnd()
                try handle.write(contentsOf: data)
            } else {
                try data.write(to: url)
            }
            let size = ((try? FileManager.default.attributesOfItem(atPath: url.path))?[.size] as? NSNumber)?.intValue ?? 0
            call.resolve(["size": size,"fileUrl":url.absoluteString])
        } catch {
            call.reject("파일을 준비하지 못했어요.")
        }
    }

    /// Writes the file to the app's temporary folder (or uses the one `appendFile` built)
    /// and opens the share sheet (Save Image / Save Video / Instagram ...).
    @objc func shareFile(_ call: CAPPluginCall) {
        let url = shareURL(call)
        if let base64 = call.getString("data") {
            guard let data = Data(base64Encoded: base64) else {
                call.reject("공유할 파일이 없어요.")
                return
            }
            do {
                try? FileManager.default.removeItem(at: url)
                try data.write(to: url, options: .atomic)
            } catch {
                call.reject("파일을 준비하지 못했어요.")
                return
            }
        } else if !FileManager.default.fileExists(atPath: url.path) {
            call.reject("공유할 파일이 없어요.")
            return
        }
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else {
                call.reject("공유 화면을 열 수 없어요.")
                return
            }
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            if let popover = sheet.popoverPresentationController {
                popover.sourceView = controller.view
                popover.sourceRect = CGRect(x: controller.view.bounds.midX, y: controller.view.bounds.maxY - 96, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            sheet.completionWithItemsHandler = { _, completed, _, _ in
                call.resolve(["completed": completed])
            }
            controller.present(sheet, animated: true)
        }
    }
}
