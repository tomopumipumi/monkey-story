import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

(:story)
class StoryCaptureEntry {
    var folderPath as String;
    var node as StoryNode;

    function initialize(folderPath as String, node as StoryNode) {
        self.folderPath = folderPath;
        self.node = node;
    }
}

(:story)
module StoryCaptureCollector {
    function collect(root as StoryNode) as Array<StoryCaptureEntry> {
        var result = [] as Array<StoryCaptureEntry>;
        walk(root, "", result);
        return result;
    }

    function walk(
        node as StoryNode,
        currentFolder as String,
        out as Array<StoryCaptureEntry>
    ) as Void {
        var nextFolder = node.isFolder ? node.id : currentFolder;
        for (var i = 0; i < node.children.size(); i++) {
            var child = node.children[i];
            if (child.isFolder) {
                walk(child, child.id, out);
            } else {
                out.add(new StoryCaptureEntry(nextFolder, child));
            }
        }
    }
}

(:story)
class StoryCaptureHostView extends WatchUi.View {
    private var _entries as Array<StoryCaptureEntry>;
    private var _index as Number = -1;
    private var _activeStory as StoryNode?;
    private var _cachedDrawable as WatchUi.Drawable?;
    private var _inViewStory as Boolean = false;
    private var _waitingReady as Boolean = false;
    private var _updateRetries as Number = 0;
    private var _timer as Timer.Timer;

    function initialize(entries as Array<StoryCaptureEntry>) {
        View.initialize();
        _entries = entries;
        _timer = new Timer.Timer();
    }

    function onShow() as Void {
        if (_inViewStory) {
            _inViewStory = false;
            safeTeardownViewSession();
            scheduleTimer(method(:onAdvanceTick), 120);
            return;
        }
        if (_index < 0) {
            scheduleTimer(method(:onAdvanceTick), 150);
        }
    }

    function onHide() as Void {
        if (!_inViewStory) {
            stopTimer();
            deactivateCurrent();
        }
    }

    function onAdvanceTick() as Void {
        advanceNext();
    }

    function onUpdateRetryTick() as Void {
        if (!_waitingReady) {
            return;
        }
        _updateRetries += 1;
        if (_updateRetries <= 3) {
            WatchUi.requestUpdate();
            scheduleTimer(method(:onUpdateRetryTick), 1500);
        } else {
            _waitingReady = false;
            onEmitReadyTick();
        }
    }

    function onEmitReadyTick() as Void {
        if (_index < 0 || _index >= _entries.size()) {
            return;
        }
        var entry = _entries[_index];
        System.println(
            "[monkey-story:ready] " +
                _index.toString() +
                "|" +
                encodeLogField(entry.folderPath) +
                "|" +
                encodeLogField(entry.node.label)
        );

        var delayMs = getEffectiveDelayMs(entry.node);
        if (_inViewStory) {
            scheduleTimer(method(:onPopViewStoryTick), delayMs);
        } else {
            scheduleTimer(method(:onAdvanceTick), delayMs);
        }
    }

    function onPopViewStoryTick() as Void {
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
    }

    private function advanceNext() as Void {
        stopTimer();
        deactivateCurrent();

        var entry = null as StoryCaptureEntry?;
        while (true) {
            _index += 1;
            if (_index >= _entries.size()) {
                System.println("[monkey-story:done]");
                return;
            }

            var candidate = _entries[_index];
            var skipReason = candidate.node.getCaptureSkipReason(
                StoryTargetDevice.ID
            );
            if (skipReason != null) {
                logStorySkip(candidate, skipReason);
                continue;
            }

            entry = candidate;
            break;
        }

        if (entry == null) {
            return;
        }

        var story = entry.node;
        _activeStory = story;

        System.println(
            "[monkey-story:start] " +
                _index.toString() +
                "|" +
                encodeLogField(entry.folderPath) +
                "|" +
                encodeLogField(story.label)
        );

        if (story.isViewStory()) {
            launchViewStory(entry, story);
            return;
        }

        try {
            story.runSetup();
            var drawableFn = story.drawable;
            if (drawableFn != null) {
                var result = story.hasProps
                    ? drawableFn.invoke(story.props)
                    : drawableFn.invoke();
                if (result instanceof WatchUi.Drawable) {
                    _cachedDrawable = result as WatchUi.Drawable;
                }
            }
        } catch (ex) {
            logStoryError(entry, ex);
            scheduleTimer(method(:onAdvanceTick), 80);
            return;
        }

        _waitingReady = true;
        _updateRetries = 0;
        WatchUi.requestUpdate();
        scheduleTimer(method(:onUpdateRetryTick), 1500);
    }

    private function launchViewStory(
        entry as StoryCaptureEntry,
        story as StoryNode
    ) as Void {
        var viewFn = story.view;
        if (viewFn == null) {
            scheduleTimer(method(:onAdvanceTick), 80);
            return;
        }

        var result = null;
        try {
            StoryViewSession.begin(story);
            result = story.hasProps
                ? viewFn.invoke(story.props)
                : viewFn.invoke();
        } catch (ex) {
            logStoryError(entry, ex);
            safeTeardownViewSession();
            scheduleTimer(method(:onAdvanceTick), 80);
            return;
        }

        var viewObj = null;
        var delegateObj = null;

        if (result instanceof Lang.Array) {
            var arr = result as Array;
            if (arr.size() >= 1 && arr[0] != null) {
                viewObj = arr[0];
            }
            if (arr.size() >= 2 && arr[1] != null) {
                delegateObj = arr[1];
            }
        } else if (result != null) {
            viewObj = result;
        }

        if (viewObj == null) {
            logStorySkip(entry, "view returned null");
            safeTeardownViewSession();
            scheduleTimer(method(:onAdvanceTick), 80);
            return;
        }

        if (delegateObj == null) {
            delegateObj = new StoryViewBackDelegate();
        }

        _inViewStory = true;
        WatchUi.pushView(
            viewObj as WatchUi.Views,
            delegateObj as WatchUi.InputDelegates,
            WatchUi.SLIDE_IMMEDIATE
        );
        scheduleTimer(method(:onEmitReadyTick), getEffectiveSettleMs(story));
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        StoryHostRender.renderBackground(dc, StoryHostMode.DARK);

        var hasError = false;
        var story = _activeStory;
        if (story != null && !story.isViewStory()) {
            try {
                var beforeRenderFn = story.beforeRender;
                if (beforeRenderFn != null) {
                    beforeRenderFn.invoke(dc);
                }

                var renderFn = story.render;
                if (renderFn != null) {
                    if (story.hasProps) {
                        renderFn.invoke(dc, story.props);
                    } else {
                        renderFn.invoke(dc);
                    }
                } else {
                    var drawable = _cachedDrawable;
                    if (drawable != null) {
                        drawable.draw(dc);
                    }
                }
            } catch (ex) {
                hasError = true;
                if (_index >= 0 && _index < _entries.size()) {
                    logStoryError(_entries[_index], ex);
                }
            }
        }

        if (_waitingReady) {
            _waitingReady = false;
            if (hasError) {
                scheduleTimer(method(:onAdvanceTick), 80);
            } else {
                var settleMs = story != null
                    ? getEffectiveSettleMs(story)
                    : StoryCaptureConfig.SETTLE_MS;
                scheduleTimer(method(:onEmitReadyTick), settleMs);
            }
        }
    }

    private function getEffectiveSettleMs(story as StoryNode) as Number {
        return story.captureSettleMs > 0
            ? story.captureSettleMs
            : StoryCaptureConfig.SETTLE_MS;
    }

    private function getEffectiveDelayMs(story as StoryNode) as Number {
        return story.captureDelayMs > 0
            ? story.captureDelayMs
            : StoryCaptureConfig.CAPTURE_DELAY_MS;
    }

    private function deactivateCurrent() as Void {
        _cachedDrawable = null;
        var prev = _activeStory;
        _activeStory = null;
        if (prev != null && !prev.isViewStory()) {
            try {
                prev.runTeardown();
            } catch (ex) {
                // Keep advancing even if teardown throws.
            }
        }
    }

    private function safeTeardownViewSession() as Void {
        try {
            StoryViewSession.flushTeardown();
        } catch (ex) {
            // Keep advancing even if teardown throws.
        }
    }

    private function logStorySkip(
        entry as StoryCaptureEntry,
        reason as String
    ) as Void {
        System.println(
            "[monkey-story:skip] " +
                _index.toString() +
                "|" +
                encodeLogField(entry.folderPath) +
                "|" +
                encodeLogField(entry.node.label) +
                "|" +
                encodeLogField(reason)
        );
    }

    private function logStoryError(
        entry as StoryCaptureEntry,
        ex as Object?
    ) as Void {
        var msg = "Exception";
        if (ex instanceof Lang.Exception) {
            var raw = (ex as Lang.Exception).getErrorMessage();
            if (raw != null && raw.length() > 0) {
                msg = raw;
            }
        }
        System.println(
            "[monkey-story:error] " +
                _index.toString() +
                "|" +
                encodeLogField(entry.folderPath) +
                "|" +
                encodeLogField(entry.node.label) +
                "|" +
                encodeLogField(msg)
        );
    }

    private function scheduleTimer(
        cb as Method() as Void,
        delayMs as Number
    ) as Void {
        _timer.stop();
        var ms = delayMs < 50 ? 50 : delayMs;
        _timer.start(cb, ms, false);
    }

    private function stopTimer() as Void {
        _timer.stop();
    }

    hidden function encodeLogField(text as String) as String {
        if (!(text has :toUtf8Array)) {
            return text;
        }

        var bytes = text.toUtf8Array();
        var len = bytes.size();
        var needsEncode = false;
        for (var i = 0; i < len; i++) {
            var b = (bytes[i] as Number) & 0xFF;
            if (b < 0x20 || b > 0x7E || b == 0x25 || b == 0x7C) {
                needsEncode = true;
                break;
            }
        }
        if (!needsEncode) {
            return text;
        }

        var hex = [
            "0", "1", "2", "3", "4", "5", "6", "7",
            "8", "9", "A", "B", "C", "D", "E", "F"
        ] as Array<String>;
        var out = "";
        for (var i = 0; i < len; i++) {
            var b = (bytes[i] as Number) & 0xFF;
            if (b < 0x20 || b > 0x7E || b == 0x25 || b == 0x7C) {
                out += "%" + hex[(b >> 4) & 0x0F] + hex[b & 0x0F];
            } else {
                out += b.toChar().toString();
            }
        }
        return out;
    }
}

(:story)
class StoryCaptureDelegate extends WatchUi.BehaviorDelegate {
    function initialize() {
        BehaviorDelegate.initialize();
    }
}