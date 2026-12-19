import Toybox.Graphics;
import Toybox.Lang;

(:story)
module StoryMenuItemProps {
    const LABEL = 0;
    const IS_FOLDER = 1;
    const COUNT_LABEL = 2;
    const FOCUSED = 3;
    const MARQUEE_TICK = 4;
}

(:story)
module StoryMenuItemRender {
    function render(dc as Graphics.Dc, props as Array) as Boolean {
        var label = props[StoryMenuItemProps.LABEL] as String;
        var isFolder = props[StoryMenuItemProps.IS_FOLDER] as Boolean;
        var countLabel = props[StoryMenuItemProps.COUNT_LABEL] as String;
        var focused = props[StoryMenuItemProps.FOCUSED] as Boolean;
        var marqueeTick = props[StoryMenuItemProps.MARQUEE_TICK] as Number;

        var w = dc.getWidth();
        var h = dc.getHeight();
        var cy = h / 2;

        StoryTheme.enableAA(dc);
        dc.setPenWidth(1);
        dc.setColor(StoryTheme.BG_CANVAS, StoryTheme.BG_CANVAS);
        dc.clear();

        var padX = (w * 7) / 100;
        var cardW = w - padX * 2;
        var accentColor = isFolder ? StoryTheme.FOLDER_TINT : StoryTheme.ACCENT;

        if (focused) {
            dc.setColor(StoryTheme.SURFACE, StoryTheme.SURFACE);
            dc.fillRoundedRectangle(padX, 3, cardW, h - 6, 12);

            dc.setColor(StoryTheme.BORDER, Graphics.COLOR_TRANSPARENT);
            dc.drawRoundedRectangle(padX, 3, cardW, h - 6, 12);

            dc.setColor(accentColor, Graphics.COLOR_TRANSPARENT);
            dc.fillRoundedRectangle(padX + 4, 11, 3, h - 22, 2);
        } else {
            dc.setColor(StoryTheme.DIVIDER, Graphics.COLOR_TRANSPARENT);
            dc.drawLine(padX + 10, h - 1, w - padX - 10, h - 1);
        }

        var iconX = padX + 14;
        if (isFolder) {
            _drawFolderIcon(dc, iconX, cy, focused);
        } else {
            _drawStoryIcon(dc, iconX, cy, focused);
        }

        var rightLimit = w - padX - 10;
        if (isFolder) {
            rightLimit = _drawFolderAccessory(dc, w, padX, cy, countLabel, focused);
        }

        var labelFont = Graphics.FONT_TINY;
        var textX = iconX + 25;
        var maxTextW = rightLimit - textX;

        dc.setColor(
            focused ? StoryTheme.TEXT_PRIMARY : StoryTheme.TEXT_MUTED,
            Graphics.COLOR_TRANSPARENT
        );

        if (focused) {
            return StoryTheme.drawMarqueeText(
                dc,
                label,
                labelFont,
                textX,
                cy,
                maxTextW,
                marqueeTick,
                false
            );
        }

        var displayLabel = StoryTheme.truncateText(dc, label, labelFont, maxTextW);
        dc.drawText(
            textX,
            cy,
            labelFont,
            displayLabel,
            Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER
        );
        return false;
    }

    function _drawFolderAccessory(
        dc as Graphics.Dc,
        w as Number,
        padX as Number,
        cy as Number,
        countLabel as String,
        focused as Boolean
    ) as Number {
        var chevX = w - padX - 14;
        dc.setColor(
            focused ? StoryTheme.TEXT_PRIMARY : StoryTheme.TEXT_MUTED,
            Graphics.COLOR_TRANSPARENT
        );
        dc.setPenWidth(2);
        dc.drawLine(chevX - 3, cy - 5, chevX + 2, cy);
        dc.drawLine(chevX + 2, cy, chevX - 3, cy + 5);
        dc.setPenWidth(1);

        var badgeFont = Graphics.FONT_XTINY;
        var countW = dc.getTextWidthInPixels(countLabel, badgeFont);
        var pillW = countW + 12;
        if (pillW < 22) {
            pillW = 22;
        }
        var pillH = dc.getFontHeight(badgeFont) + 2;
        var pillX = chevX - 10 - pillW;
        var pillY = cy - pillH / 2;

        dc.setColor(StoryTheme.SURFACE_ALT, StoryTheme.SURFACE_ALT);
        dc.fillRoundedRectangle(pillX, pillY, pillW, pillH, pillH / 2);

        dc.setColor(
            focused ? StoryTheme.TEXT_PRIMARY : StoryTheme.TEXT_MUTED,
            Graphics.COLOR_TRANSPARENT
        );
        dc.drawText(
            pillX + pillW / 2,
            cy,
            badgeFont,
            countLabel,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );

        return pillX - 8;
    }

    function _drawFolderIcon(
        dc as Graphics.Dc,
        x as Number,
        cy as Number,
        focused as Boolean
    ) as Void {
        dc.setColor(
            focused ? StoryTheme.FOLDER_TINT : StoryTheme.FOLDER_DIM,
            Graphics.COLOR_TRANSPARENT
        );
        dc.fillRoundedRectangle(x, cy - 8, 9, 4, 1);
        dc.fillRoundedRectangle(x, cy - 5, 18, 13, 3);

        dc.setColor(
            focused ? StoryTheme.SURFACE : StoryTheme.BG_CANVAS,
            Graphics.COLOR_TRANSPARENT
        );
        dc.drawLine(x + 3, cy - 1, x + 14, cy - 1);
    }

    function _drawStoryIcon(
        dc as Graphics.Dc,
        x as Number,
        cy as Number,
        focused as Boolean
    ) as Void {
        dc.setColor(
            focused ? StoryTheme.ACCENT : StoryTheme.ACCENT_DIM,
            Graphics.COLOR_TRANSPARENT
        );
        dc.drawRoundedRectangle(x, cy - 8, 18, 16, 3);
        dc.drawLine(x + 1, cy - 3, x + 16, cy - 3);
        dc.fillRectangle(x + 4, cy + 1, 10, 4);
    }
}

(:story)
module StoryMenuEmptyRender {
    function render(dc as Graphics.Dc) as Void {
        dc.setColor(StoryTheme.BG_CANVAS, StoryTheme.BG_CANVAS);
        dc.clear();
        dc.setColor(StoryTheme.TEXT_MUTED, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            dc.getWidth() / 2,
            dc.getHeight() / 2,
            Graphics.FONT_TINY,
            "No stories",
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }
}