import Foundation

// Pure scene geometry. No UIKit / PhotoKit / AVFoundation dependency.
// Coordinates and typography mirror the approved browser prototype.
struct LayoutRect: Codable {
    let x: Double, y: Double, width: Double, height: Double
}
struct LayoutText: Codable {
    let value: String, x: Double, baseline: Double, size: Double
    let centered: Bool, serif: Bool
}
struct LayoutDay: Codable {
    let day: Int, column: Int, row: Int
    let photo: LayoutRect
    let date: LayoutText?
}
struct MonthSceneLayout: Codable {
    let width: Double, height: Double, landscape: Bool, rows: Int
    let scale: Double, top: Double, title: LayoutText, weekdays: [LayoutText], days: [LayoutDay]
    static func make(year: Int, month: Int, width W: Double, height H: Double, filled: Set<Int>) throws -> MonthSceneLayout {
        guard W.isFinite, H.isFinite, W > 0, H > 0, (1...9999).contains(year), (1...12).contains(month) else { throw LayoutFailure.invalidInput }
        var cal = Calendar(identifier:.gregorian); cal.timeZone = TimeZone(secondsFromGMT:0)!
        guard let first = cal.date(from:DateComponents(year:year,month:month,day:1)), let range = cal.range(of:.day,in:.month,for:first) else { throw LayoutFailure.invalidInput }
        let offset = (cal.component(.weekday,from:first)-2+7)%7, rows = Int(ceil(Double(offset+range.count)/7))
        let landscape = W > H, gridWidth = (landscape ? 0.76 : 0.92)*W, cell = gridWidth/7
        let rowH = (landscape ? 0.95 : 1.67)*cell, titleH = (landscape ? 0.036 : 0.13)*W
        let gap = (landscape ? 0.023 : 0.10)*W, weekdayH = (landscape ? 0.026 : 0.065)*W
        let gridGap = (landscape ? 0.008 : 0.07)*W, B = titleH+gap+weekdayH+gridGap+Double(rows)*rowH
        let scale = min(1,(landscape ? 0.82 : 0.88)*H/B), top = landscape ? (H-B*scale)/2 : 0.055*H
        let x0 = (W-gridWidth)/2, y0 = titleH+gap, dy = y0+weekdayH+gridGap
        let short = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
        let full = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"]
        let names = landscape ? ["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY","SUNDAY"] : ["MON","TUE","WED","THU","FRI","SAT","SUN"]
        let title = LayoutText(value:landscape ? full[month-1] : short[month-1],x:W/2,baseline:titleH*0.8,size:(landscape ? 0.027 : 0.12)*W,centered:true,serif:!landscape)
        let weekdays = names.enumerated().map { LayoutText(value:$0.element,x:x0+(Double($0.offset)+0.5)*cell,baseline:y0+weekdayH*0.65,size:(landscape ? 0.014 : 0.026)*W,centered:true,serif:false) }
        let days = range.map { day -> LayoutDay in
            let idx = offset+day-1, col = idx%7, row = idx/7, x = x0+Double(col)*cell, y = dy+Double(row)*rowH
            let pw = (landscape ? 0.90 : 0.82)*cell, ph = landscape ? pw*0.75 : pw
            let rect = LayoutRect(x:x+(cell-pw)/2,y:y+(landscape ? 0 : 0.38*cell),width:pw,height:ph)
            let date: LayoutText? = (!landscape || !filled.contains(day)) ? LayoutText(value:String(day),x:landscape ? x+0.04*cell : x+0.5*cell,baseline:y+(landscape ? 0.18 : 0.20)*cell,size:(landscape ? 0.014 : 0.027)*W,centered:!landscape,serif:false) : nil
            return LayoutDay(day:day,column:col,row:row,photo:rect,date:date)
        }
        return MonthSceneLayout(width:W,height:H,landscape:landscape,rows:rows,scale:scale,top:top,title:title,weekdays:weekdays,days:days)
    }
    enum LayoutFailure: Error { case invalidInput }
}
