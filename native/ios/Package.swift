// swift-tools-version: 5.9
import PackageDescription
let package = Package(name:"SoFarCore",platforms:[.macOS(.v13),.iOS(.v17)],products:[.library(name:"SoFarCore",targets:["SoFarCore"])],targets:[
    .target(name:"SoFarCore",path:"SoFar",exclude:["PrivacyInfo.xcprivacy","CropEditor.swift","DatePlacementEditor.swift","ExportView.swift","Exporter.swift","PhotoImport.swift","ProjectStore.swift","Renderer.swift","SoFarApp.swift","StudioView.swift","Theme.swift","ToolViews.swift"],sources:["Models.swift","ProjectFiles.swift","SceneLayout.swift"]),
    .testTarget(name:"SoFarCoreTests",dependencies:["SoFarCore"],path:"Tests")
])
