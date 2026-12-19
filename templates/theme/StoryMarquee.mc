import Toybox.Lang;
import Toybox.Timer;
import Toybox.WatchUi;

(:story)
class StoryMarquee {
    private const INTERVAL_MS = 180;

    private var _timer as Timer.Timer?;
    private var _pending as Boolean = false;
    private var _focusKey as Object?;
    private var _headerKey as Object?;
    private var _itemTick as Number = 0;
    private var _headerTick as Number = 0;
    private var _hostTick as Number = 0;

    function initialize() {
    }

    function syncItem(key as Object) as Number {
        if (_focusKey != key) {
            _focusKey = key;
            _itemTick = 0;
        }
        return _itemTick;
    }

    function syncHeader(key as Object) as Number {
        if (_headerKey != key) {
            _headerKey = key;
            _headerTick = 0;
        }
        return _headerTick;
    }

    function getHostTick() as Number {
        return _hostTick;
    }

    function resetHost() as Void {
        _hostTick = 0;
        stop();
    }

    function scheduleNext() as Void {
        if (_pending) {
            return;
        }
        _pending = true;
        var timer = _timer;
        if (timer == null) {
            timer = new Timer.Timer();
            _timer = timer;
        }
        timer.start(method(:onTick), INTERVAL_MS, false);
    }

    function stop() as Void {
        var timer = _timer;
        if (timer != null) {
            timer.stop();
        }
        _pending = false;
    }

    function onTick() as Void {
        _pending = false;
        _itemTick += 1;
        _headerTick += 1;
        _hostTick += 1;
        WatchUi.requestUpdate();
    }
}