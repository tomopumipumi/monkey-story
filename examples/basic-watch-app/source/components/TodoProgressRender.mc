import Toybox.Graphics;
import Toybox.Lang;

module TodoProgressProps {
    enum {
        TITLE,
        DONE,
        TOTAL,
        DATA_SIZE
    }
}

module TodoProgressRender {
    function render(dc as Graphics.Dc, props as Array) as Void {
        var title = props[TodoProgressProps.TITLE] as String;
        var done = props[TodoProgressProps.DONE] as Number;
        var total = props[TodoProgressProps.TOTAL] as Number;

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = h / 2;
        var minDim = w < h ? w : h;
        var radius = (minDim * 32) / 100;

        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        dc.setPenWidth(10);
        dc.setColor(0x21262D, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(cx, cy, radius);

        var isComplete = total > 0 && done >= total;
        var ringColor = isComplete ? 0x22C55E : 0x38BDF8;
        if (total > 0 && done > 0) {
            dc.setColor(ringColor, Graphics.COLOR_TRANSPARENT);
            if (isComplete) {
                dc.drawCircle(cx, cy, radius);
            } else {
                var sweep = (done * 360) / total;
                if (sweep > 0) {
                    var endDeg = 90 - sweep;
                    if (endDeg < 0) {
                        endDeg += 360;
                    }
                    dc.drawArc(cx, cy, radius, Graphics.ARC_CLOCKWISE, 90, endDeg);
                }
            }
        }
        dc.setPenWidth(1);

        var ratioText = done.toString() + " / " + total.toString();
        dc.setColor(0xF0F6FC, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            cx,
            cy - 10,
            Graphics.FONT_MEDIUM,
            ratioText,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );

        dc.setColor(isComplete ? 0x22C55E : 0x8B949E, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            cx,
            cy + 24,
            Graphics.FONT_XTINY,
            title,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }

    function renderEmpty(dc as Graphics.Dc) as Void {
        var props = new [TodoProgressProps.DATA_SIZE];
        props[TodoProgressProps.TITLE] = "NO TASKS";
        props[TodoProgressProps.DONE] = 0;
        props[TodoProgressProps.TOTAL] = 0;

        render(dc, props);
    }
}