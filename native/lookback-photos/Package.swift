// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "LookbackPhotos",
    platforms: [.iOS(.v16)],
    products: [
        .library(name: "LookbackPhotos", targets: ["LookbackPhotosPlugin"])
    ],
    dependencies: [
        .package(name: "capacitor-ios", path: "../../ios/App/CapApp-SPM/symlinks/capacitor-ios")
    ],
    targets: [
        .target(
            name: "LookbackPhotosPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-ios")
            ],
            path: "ios/Sources/LookbackPhotosPlugin"
        )
    ]
)
