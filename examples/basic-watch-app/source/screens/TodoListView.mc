import Toybox.Graphics;
import Toybox.Lang;
import Toybox.WatchUi;
import TodoListDelegate;

class TodoListView extends WatchUi.View {
    private var _headerTitle as String;
    private var _selectedIndex as Number = 0;

    function initialize(headerTitle as String?) {
        View.initialize();
        _headerTitle = headerTitle != null ? headerTitle : "TODO";
    }

    function moveSelection(delta as Number) as Void {
        var count = TodoStore.getItems().size();
        if (count <= 0) {
            return;
        }
        _selectedIndex = (_selectedIndex + delta + count) % count;
        WatchUi.requestUpdate();
    }

    function toggleSelected() as Void {
        var count = TodoStore.getItems().size();
        if (count <= 0) {
            return;
        }
        if (_selectedIndex >= count) {
            _selectedIndex = count - 1;
        }
        TodoStore.toggleAt(_selectedIndex);
        WatchUi.requestUpdate();
    }

    function addSampleTask() as Void {
        TodoStore.addQuickTask();
        _selectedIndex = TodoStore.getItems().size() - 1;
        WatchUi.requestUpdate();
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;

        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        dc.setColor(0x000000, 0x000000);
        dc.clear();

        var items = TodoStore.getItems();
        var count = items.size();
        var doneCount = TodoStore.getDoneCount();

        if (count == 0) {
            _selectedIndex = 0;
        } else if (_selectedIndex >= count) {
            _selectedIndex = count - 1;
        }

        var headerY = (h * 15) / 100;
        dc.setColor(0x38BDF8, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            cx,
            headerY,
            Graphics.FONT_XTINY,
            _headerTitle + "  " + doneCount.toString() + "/" + count.toString(),
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );

        var barW = (w * 46) / 100;
        var barX = cx - barW / 2;
        var barY = headerY + 18;
        dc.setColor(0x21262D, 0x21262D);
        dc.fillRoundedRectangle(barX, barY, barW, 4, 2);
        if (count > 0 && doneCount > 0) {
            var fillW = (barW * doneCount) / count;
            if (fillW < 4) {
                fillW = 4;
            }
            dc.setColor(doneCount == count ? 0x22C55E : 0x38BDF8, 0x38BDF8);
            dc.fillRoundedRectangle(barX, barY, fillW, 4, 2);
        }

        if (count == 0) {
            dc.setColor(0x8B949E, Graphics.COLOR_TRANSPARENT);
            dc.drawText(
                cx,
                h / 2,
                Graphics.FONT_TINY,
                "No tasks yet",
                Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
            );
            drawFooterHint(dc, w, h, "MENU: Add task");
            return;
        }

        var maxVisible = 3;
        var startIdx = _selectedIndex - 1;
        if (startIdx < 0) {
            startIdx = 0;
        }
        if (count > maxVisible && startIdx > count - maxVisible) {
            startIdx = count - maxVisible;
        }

        var rowH = (h * 16) / 100;
        if (rowH < 44) {
            rowH = 44;
        }
        var rowGap = 6;
        var visibleCount = count - startIdx;
        if (visibleCount > maxVisible) {
            visibleCount = maxVisible;
        }
        var listH = visibleCount * rowH + (visibleCount - 1) * rowGap;
        var listTop = (h - listH) / 2 + 8;
        var rowW = (w * 80) / 100;
        var rowX = cx - rowW / 2;

        for (var i = 0; i < visibleCount; i++) {
            var idx = startIdx + i;
            var item = items[idx];
            var rowY = listTop + i * (rowH + rowGap);
            drawRow(dc, rowX, rowY, rowW, rowH, item, idx == _selectedIndex);
        }

        drawFooterHint(dc, w, h, "SEL: Toggle / MENU: +1");
    }

    private function drawRow(
        dc as Graphics.Dc,
        x as Number,
        y as Number,
        w as Number,
        h as Number,
        item as TodoItem,
        selected as Boolean
    ) as Void {
        var cy = y + h / 2;

        if (selected) {
            dc.setColor(0x161B22, 0x161B22);
            dc.fillRoundedRectangle(x, y, w, h, 10);
            dc.setColor(0x38BDF8, Graphics.COLOR_TRANSPARENT);
            dc.drawRoundedRectangle(x, y, w, h, 10);
        }

        var checkX = x + 20;
        if (item.done) {
            dc.setColor(0x22C55E, 0x22C55E);
            dc.fillCircle(checkX, cy, 8);
            dc.setColor(0x000000, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(2);
            dc.drawLine(checkX - 4, cy, checkX - 1, cy + 3);
            dc.drawLine(checkX - 1, cy + 3, checkX + 4, cy - 3);
            dc.setPenWidth(1);
        } else {
            dc.setColor(item.highPriority ? 0xF59E0B : 0x8B949E, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(2);
            dc.drawCircle(checkX, cy, 8);
            dc.setPenWidth(1);
        }

        dc.setColor(
            item.done ? 0x6E7681 : (selected ? 0xF0F6FC : 0x8B949E),
            Graphics.COLOR_TRANSPARENT
        );
        dc.drawText(
            checkX + 18,
            cy,
            Graphics.FONT_XTINY,
            item.title,
            Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }

    private function drawFooterHint(
        dc as Graphics.Dc,
        w as Number,
        h as Number,
        hint as String
    ) as Void {
        dc.setColor(0x6E7681, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            w / 2,
            h - (h * 11) / 100,
            Graphics.FONT_XTINY,
            hint,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }
}

