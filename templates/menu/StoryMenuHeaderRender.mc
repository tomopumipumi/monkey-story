import Toybox.Graphics;
import Toybox.Lang;

(:story)
module StoryMenuHeaderProps {
    const TITLE = 0;
    const KICKER = 1;
    const KICKER_IS_PATH = 2;
    const MARQUEE_TICK = 3;
}

(:story)
module StoryMenuHeaderRender {
    function render(dc as Graphics.Dc, props as Array) as Boolean {
        var title = props[StoryMenuHeaderProps.TITLE] as String;
        var kicker = props[StoryMenuHeaderProps.KICKER] as String;
        var kickerIsPath = props[StoryMenuHeaderProps.KICKER_IS_PATH] as Boolean;
        var marqueeTick = props[StoryMenuHeaderProps.MARQUEE_TICK] as Number;

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;

        StoryTheme.enableAA(dc);
        dc.setColor(StoryTheme.BG_CANVAS, StoryTheme.BG_CANVAS);
        dc.clear();

        var bottomY = h - 8;
        var lineGap = 2;

        var initialTitleH = dc.getFontHeight(Graphics.FONT_TINY);
        var initialMaxW = StoryTheme.getSafeLineWidth(w, bottomY - initialTitleH);
        var titleFont = StoryTheme.fitFont(
            dc,
            title,
            Graphics.FONT_TINY,
            Graphics.FONT_XTINY,
            initialMaxW
        );

        var titleH = dc.getFontHeight(titleFont);
        var titleTop = bottomY - titleH;
        var titleMaxW = StoryTheme.getSafeLineWidth(w, titleTop);

        var kickerFont = Graphics.FONT_XTINY;
        var kickerH = dc.getFontHeight(kickerFont);
        var kickerTop = titleTop - lineGap - kickerH;
        var kickerMaxW = StoryTheme.getSafeLineWidth(w, kickerTop);
        var minKickerW = (w * 25) / 100;

        if (kickerTop >= 4 && kickerMaxW >= minKickerW) {
            var kickerText = kickerIsPath
                ? StoryTheme.truncateStart(dc, kicker, kickerFont, kickerMaxW)
                : StoryTheme.truncateText(dc, kicker, kickerFont, kickerMaxW);

            dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
            dc.drawText(
                cx,
                kickerTop + kickerH / 2,
                kickerFont,
                kickerText,
                Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
            );
        }

        dc.setColor(StoryTheme.TEXT_PRIMARY, Graphics.COLOR_TRANSPARENT);
        var titleOverflow = StoryTheme.drawMarqueeText(
            dc,
            title,
            titleFont,
            cx - titleMaxW / 2,
            titleTop + titleH / 2,
            titleMaxW,
            marqueeTick,
            true
        );

        dc.setColor(StoryTheme.ACCENT, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(cx - 16, h - 4, 32, 3, 2);
        return titleOverflow;
    }
}