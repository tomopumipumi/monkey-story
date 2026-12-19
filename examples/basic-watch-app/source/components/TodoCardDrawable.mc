import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Timer;
import Toybox.WatchUi;

class TodoCardDrawable extends WatchUi.Drawable {
    private const PULSE_INTERVAL_MS = 160;
    private const PULSE_STEPS = 6;

    private var _title as String;
    private var _done as Boolean;
    private var _highPriority as Boolean;
    private var _focused as Boolean;
    private var _pulseStep as Number = 0;
    private var _pulseTimer as Timer.Timer?;

    function initialize(params as Dictionary) {
        Drawable.initialize({});

        var rawTitle = params.get(:title);
        _title = (rawTitle instanceof Lang.String) ? (rawTitle as String) : "Untitled";

        var rawDone = params.get(:done);
        _done = (rawDone instanceof Lang.Boolean) ? (rawDone as Boolean) : false;

        var rawHigh = params.get(:highPriority);
        _highPriority = (rawHigh instanceof Lang.Boolean) ? (rawHigh as Boolean) : false;

        var rawFocused = params.get(:focused);
        _focused = (rawFocused instanceof Lang.Boolean) ? (rawFocused as Boolean) : true;
    }

    function start() as Void {
        if (!_highPriority || _done || _pulseTimer != null) {
            return;
        }
        var timer = new Timer.Timer();
        _pulseTimer = timer;
        timer.start(method(:onPulseTick), PULSE_INTERVAL_MS, true);
    }

    function stop() as Void {
        var timer = _pulseTimer;
        if (timer != null) {
            timer.stop();
            _pulseTimer = null;
        }
    }

    function onPulseTick() as Void {
        _pulseStep = (_pulseStep + 1) % PULSE_STEPS;
        WatchUi.requestUpdate();
    }

    function draw(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = h / 2;

        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        var cardW = (w * 82) / 100;
        var cardH = 68;
        var cardX = cx - cardW / 2;
        var cardY = cy - cardH / 2;

        dc.setColor(_focused ? 0x161B22 : 0x0D1117, 0x161B22);
        dc.fillRoundedRectangle(cardX, cardY, cardW, cardH, 14);

        dc.setColor(_focused ? 0x38BDF8 : 0x30363D, Graphics.COLOR_TRANSPARENT);
        dc.drawRoundedRectangle(cardX, cardY, cardW, cardH, 14);

        var boxSize = 22;
        var boxX = cardX + 16;
        var boxY = cy - boxSize / 2;
        if (_done) {
            dc.setColor(0x22C55E, 0x22C55E);
            dc.fillRoundedRectangle(boxX, boxY, boxSize, boxSize, 6);
            dc.setColor(0x000000, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(2);
            dc.drawLine(boxX + 5, cy, boxX + 9, cy + 5);
            dc.drawLine(boxX + 9, cy + 5, boxX + 17, cy - 5);
            dc.setPenWidth(1);
        } else {
            dc.setColor(0x8B949E, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(2);
            dc.drawRoundedRectangle(boxX, boxY, boxSize, boxSize, 6);
            dc.setPenWidth(1);
        }

        if (_highPriority && !_done) {
            var dotX = cardX + cardW - 20;
            drawPriorityPulse(dc, dotX, cy);
        }

        var textX = boxX + boxSize + 14;
        var font = Graphics.FONT_TINY;
        dc.setColor(_done ? 0x8B949E : 0xF0F6FC, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            textX,
            cy,
            font,
            _title,
            Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER
        );

        if (_done) {
            var tw = dc.getTextWidthInPixels(_title, font);
            var maxStrike = cardX + cardW - 24 - textX;
            if (tw > maxStrike) {
                tw = maxStrike;
            }
            if (tw > 0) {
                dc.drawLine(textX, cy, textX + tw, cy);
            }
        }
    }

    private function drawPriorityPulse(
        dc as Graphics.Dc,
        x as Number,
        y as Number
    ) as Void {
        if (_pulseStep > 0) {
            var ringColor = _pulseStep <= 2
                ? 0xF59E0B
                : (_pulseStep <= 4 ? 0x92621A : 0x452C0B);
            dc.setColor(ringColor, Graphics.COLOR_TRANSPARENT);
            dc.drawCircle(x, y, 5 + _pulseStep * 2);
        }
        dc.setColor(0xF59E0B, 0xF59E0B);
        dc.fillCircle(x, y, 4);
    }
}