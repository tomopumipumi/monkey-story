import Toybox.Graphics;
import Toybox.Lang;

(:story)
module StoryHostMode {
    const DARK = 0;
    const GUIDE = 1;
    const LIGHT = 2;
    const COUNT = 3;
}

(:story)
module StoryHostProps {
    const LABEL = 0;
    const INDEX = 1;
    const COUNT = 2;
    const MODE = 3;
    const SHOW_OVERLAY = 4;
    const MARQUEE_TICK = 5;
}

(:story)
module StoryHostRender {
    function renderBackground(dc as Graphics.Dc, mode as Number) as Void {
        var bg = mode == StoryHostMode.LIGHT ? Graphics.COLOR_WHITE : StoryTheme.BG_CANVAS;
        dc.setColor(bg, bg);
        dc.clear();
    }

    function render(dc as Graphics.Dc, props as Array) as Boolean {
        var label = props[StoryHostProps.LABEL] as String;
        var index = props[StoryHostProps.INDEX] as Number;
        var count = props[StoryHostProps.COUNT] as Number;
        var mode = props[StoryHostProps.MODE] as Number;
        var showOverlay = props[StoryHostProps.SHOW_OVERLAY] as Boolean;
        var marqueeTick = props[StoryHostProps.MARQUEE_TICK] as Number;

        if (mode == StoryHostMode.GUIDE) {
            _drawGuides(dc);
        }

        if (showOverlay) {
            return _drawOverlay(dc, label, index, count, mode, marqueeTick);
        }
        return false;
    }

    function _drawGuides(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = h / 2;
        var minDim = w < h ? w : h;
        var outerR = (minDim * 45) / 100;
        var innerR = (minDim * 25) / 100;

        StoryTheme.enableAA(dc);
        dc.setPenWidth(1);

        dc.setColor(StoryTheme.BORDER, Graphics.COLOR_TRANSPARENT);
        dc.drawLine(0, cy, w, cy);
        dc.drawLine(cx, 0, cx, h);
        dc.drawCircle(cx, cy, outerR);
        dc.drawCircle(cx, cy, innerR);

        dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
        dc.drawLine(cx - 8, cy, cx + 8, cy);
        dc.drawLine(cx, cy - 8, cx, cy + 8);
    }

    function _drawOverlay(
        dc as Graphics.Dc,
        label as String,
        index as Number,
        count as Number,
        mode as Number,
        marqueeTick as Number
    ) as Boolean {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var font = Graphics.FONT_XTINY;
        var lineH = dc.getFontHeight(font);

        StoryTheme.enableAA(dc);
        dc.setPenWidth(1);

        var topY = (h * 12) / 100;
        var padX = 16;
        var padY = 8;
        var useDots = count <= 7;
        var topRowH = useDots ? 10 : lineH;
        var rowGap = 4;

        var counterText = (index + 1).toString() + " / " + count.toString();
        var topRowW = useDots
            ? (14 + (count - 1) * 10)
            : dc.getTextWidthInPixels(counterText, font);

        var maxBoxW = StoryTheme.getSafeLineWidth(w, topY);
        var capW = (w * 78) / 100;
        if (maxBoxW > capW) {
            maxBoxW = capW;
        }

        var maxLabelW = maxBoxW - padX * 2;
        var rawLabelW = dc.getTextWidthInPixels(label, font);
        var clampedLabelW = rawLabelW > maxLabelW ? maxLabelW : rawLabelW;

        var contentW = clampedLabelW > topRowW ? clampedLabelW : topRowW;
        var boxW = contentW + padX * 2;
        if (boxW > maxBoxW) {
            boxW = maxBoxW;
        }
        var boxH = padY * 2 + topRowH + rowGap + lineH;
        var boxX = cx - boxW / 2;

        dc.setColor(StoryTheme.SURFACE, StoryTheme.SURFACE);
        dc.fillRoundedRectangle(boxX, topY, boxW, boxH, 14);

        dc.setColor(StoryTheme.BORDER, Graphics.COLOR_TRANSPARENT);
        dc.drawRoundedRectangle(boxX, topY, boxW, boxH, 14);

        var topCenterY = topY + padY + topRowH / 2;
        if (useDots) {
            _drawPageDots(dc, cx, topCenterY, index, count);
        } else {
            dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
            dc.drawText(
                cx,
                topCenterY,
                font,
                counterText,
                Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
            );
        }

        dc.setColor(StoryTheme.TEXT_PRIMARY, Graphics.COLOR_TRANSPARENT);
        var labelOverflow = StoryTheme.drawMarqueeText(
            dc,
            label,
            font,
            boxX + padX,
            topY + padY + topRowH + rowGap + lineH / 2,
            boxW - padX * 2,
            marqueeTick,
            true
        );

        if (count > 1) {
            _drawScrollArc(dc, w, h, index, count);
        }

        if (mode != StoryHostMode.DARK) {
            _drawModeBadge(dc, w, h, font, lineH, mode);
        }
        return labelOverflow;
    }

    function _drawPageDots(
        dc as Graphics.Dc,
        cx as Number,
        cy as Number,
        index as Number,
        count as Number
    ) as Void {
        var totalW = 14 + (count - 1) * 10;
        var x = cx - totalW / 2;

        for (var i = 0; i < count; i++) {
            if (i == index) {
                dc.setColor(StoryTheme.ACCENT, StoryTheme.ACCENT);
                dc.fillRoundedRectangle(x, cy - 2, 14, 5, 2);
                x += 20;
            } else {
                dc.setColor(StoryTheme.TEXT_MUTED, StoryTheme.TEXT_MUTED);
                dc.fillCircle(x + 2, cy, 2);
                x += 10;
            }
        }
    }

    function _drawScrollArc(
        dc as Graphics.Dc,
        w as Number,
        h as Number,
        index as Number,
        count as Number
    ) as Void {
        var cx = w / 2;
        var cy = h / 2;
        var minDim = w < h ? w : h;
        var r = minDim / 2 - 4;

        dc.setPenWidth(3);
        dc.setColor(StoryTheme.BORDER, Graphics.COLOR_TRANSPARENT);
        dc.drawArc(cx, cy, r, Graphics.ARC_CLOCKWISE, 24, 336);

        var startDeg = _normalizeDeg(24 - (index * 48) / count);
        var endDeg = _normalizeDeg(24 - ((index + 1) * 48) / count);
        if (startDeg == endDeg) {
            endDeg = _normalizeDeg(startDeg - 2);
        }

        dc.setPenWidth(4);
        dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
        dc.drawArc(cx, cy, r, Graphics.ARC_CLOCKWISE, startDeg, endDeg);
        dc.setPenWidth(1);
    }

    function _drawModeBadge(
        dc as Graphics.Dc,
        w as Number,
        h as Number,
        font as Graphics.FontType,
        lineH as Number,
        mode as Number
    ) as Void {
        var tag = mode == StoryHostMode.GUIDE ? "GUIDE" : "LIGHT";
        var tagW = dc.getTextWidthInPixels(tag, font);
        var chipW = tagW + 20;
        var chipH = lineH + 6;
        var chipX = (w - chipW) / 2;
        var chipY = h - (h * 12) / 100 - chipH;

        dc.setColor(StoryTheme.SURFACE, StoryTheme.SURFACE);
        dc.fillRoundedRectangle(chipX, chipY, chipW, chipH, chipH / 2);

        dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
        dc.drawRoundedRectangle(chipX, chipY, chipW, chipH, chipH / 2);

        dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            w / 2,
            chipY + chipH / 2,
            font,
            tag,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }

    function _normalizeDeg(deg as Number) as Number {
        var d = deg % 360;
        return d < 0 ? d + 360 : d;
    }
}