import SwiftUI
import UIKit

@MainActor struct CropEditor: View {
    let image: UIImage
    let initial: PhotoCrop
    let onSave: (PhotoCrop)->Void
    @Environment(\.dismiss) private var dismiss
    @State private var crop: PhotoCrop
    @GestureState private var drag = CGSize.zero
    @GestureState private var magnification = 1.0
    init(image: UIImage,crop: PhotoCrop,onSave: @escaping (PhotoCrop)->Void) { self.image = image; self.initial = crop; self.onSave = onSave; _crop = State(initialValue:crop) }
    private func preview(size: CGSize) -> PhotoCrop {
        var value = crop; value.zoom *= magnification
        let w = min(size.width,size.height*CGFloat(value.effectiveRatio)),h = w/CGFloat(value.effectiveRatio)
        value.dx += Double(drag.width/max(1,w)); value.dy += Double(drag.height/max(1,h))
        value.clamp(sourceWidth:Double(image.size.width),sourceHeight:Double(image.size.height)); return value
    }
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing:20) {
                    Text("사진을 움직이고 확대해 원하는 부분을 맞추세요.").font(.subheadline).foregroundStyle(.secondary)
                    GeometryReader { g in
                        let size = CGSize(width:g.size.width,height:g.size.width)
                        Image(uiImage:SceneRenderer.tile(image,crop:preview(size:size),size:size)).resizable().frame(width:size.width,height:size.height)
                            .background(Theme.surface).contentShape(Rectangle())
                            .gesture(DragGesture().updating($drag) { value,state,_ in state = value.translation }.onEnded { value in
                                let w = min(size.width,size.height*CGFloat(crop.effectiveRatio)),h = w/CGFloat(crop.effectiveRatio)
                                crop.dx += Double(value.translation.width/max(1,w)); crop.dy += Double(value.translation.height/max(1,h)); clamp()
                            })
                            .simultaneousGesture(MagnificationGesture().updating($magnification) { value,state,_ in state = value }.onEnded { value in crop.zoom *= Double(value); clamp() })
                            .accessibilityLabel("사진 크롭 미리보기").accessibilityHint("아래 확대 조절과 초기화 버튼을 사용할 수 있습니다.")
                    }.aspectRatio(1,contentMode:.fit)
                    HStack { Text("확대"); Slider(value:$crop.zoom,in:1...5,onEditingChanged:{ _ in clamp() }).accessibilityLabel("사진 확대"); Text(String(format:"%.1f×",crop.zoom)).monospacedDigit().frame(width:44) }
                    ScrollView(.horizontal,showsIndicators:false) {
                        HStack { ForEach(PhotoShape.allCases) { shape in
                            Button { crop.shape = shape; clamp() } label: { VStack { Image(uiImage:SceneRenderer.tile(image,crop:PhotoCrop(shape:shape),size:CGSize(width:48,height:48))).resizable().frame(width:48,height:48); Text(shape.label).font(.caption) }.padding(8).overlay(RoundedRectangle(cornerRadius:10).stroke(crop.shape == shape ? Theme.accent : .clear,lineWidth:1.5)) }.buttonStyle(.plain).accessibilityAddTraits(crop.shape == shape ? .isSelected : [])
                        } }
                    }
                    Picker("자르기 비율",selection:$crop.aspect) { ForEach(CropAspect.allCases,id:\.self) { Text($0.rawValue) } }.pickerStyle(.segmented).disabled(crop.shape == .circle || crop.shape == .circularStamp)
                        .onChange(of:crop.aspect) { _,_ in clamp() }
                    Button("초기화") { crop.zoom = 1; crop.dx = 0; crop.dy = 0 }.frame(minHeight:44)
                    Text("사진 원본은 바뀌지 않습니다.").font(.caption).foregroundStyle(.secondary)
                }.padding(20)
            }.background(Theme.background)
                .navigationTitle("사진 자르기").navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement:.cancellationAction) { Button("취소") { dismiss() } }; ToolbarItem(placement:.confirmationAction) { Button("완료") { clamp(); onSave(crop); dismiss() } } }
        }.preferredColorScheme(.dark)
    }
    private func clamp() { crop.clamp(sourceWidth:Double(image.size.width),sourceHeight:Double(image.size.height)) }
}
