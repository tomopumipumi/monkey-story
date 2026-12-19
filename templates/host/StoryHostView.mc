import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

(:story)
class StoryHostView extends WatchUi.View {
    private const OVERLAY_SHORT_MS = 2000;
    private const OVERLAY_SCROLL_MS = 4500;

    private var _siblings as Array<StoryNode>;
    private var _index as Number;
    private var _activeStory as StoryNode?;
    private var _cachedDrawable as WatchUi.Drawable?;
    private var _showOverlay as Boolean = true;
    private var _overlayExtended as Boolean = false;
    private var _mode as Number = StoryHostMode.DARK;
    private var _overlayTimer as Timer.Timer?;
    private var _animTimer as Timer.Timer?;
    private var _props as Array;

    function initialize(siblings as Array<StoryNode>, initialIndex as Number) {
        View.initialize();
        _siblings = siblings;
        _index = initialIndex;
        _props = ["", 0, 0, StoryHostMode.DARK, true, 0] as Array;
    }

    function onShow() as Void {
        activateCurrentStory();
        showOverlay();
    }

    function onHide() as Void {
        stopOverlayTimer();
        StoryTheme.marquee().stop();
        deactivateCurrentStory();
    }

    function nextStory() as Void {
        if (_siblings.size() <= 1) {
            showOverlay();
            return;
        }
        _index = (_index + 1) % _siblings.size();
        activateCurrentStory();
        showOverlay();
    }

    function prevStory() as Void {
        if (_siblings.size() <= 1) {
            showOverlay();
            return;
        }
        _index = (_index - 1 + _siblings.size()) % _siblings.size();
        activateCurrentStory();
        showOverlay();
    }

    function onActionTap() as Void {
        if (_showOverlay) {
            cycleMode();
        } else {
            showOverlay();
        }
    }

    function cycleMode() as Void {
        _mode = (_mode + 1) % StoryHostMode.COUNT;
        showOverlay();
    }

    function showOverlay() as Void {
        _showOverlay = true;
        _overlayExtended = false;
        StoryTheme.marquee().resetHost();
        startOverlayTimer(OVERLAY_SHORT_MS);
        WatchUi.requestUpdate();
    }

    function onOverlayTimeout() as Void {
        _showOverlay = false;
        _overlayTimer = null;
        StoryTheme.marquee().stop();
        WatchUi.requestUpdate();
    }

    function onAnimTick() as Void {
        WatchUi.requestUpdate();
    }

    private function activateCurrentStory() as Void {
        if (_siblings.size() == 0) {
            return;
        }
        var next = _siblings[_index];
        if (_activeStory == next) {
            return;
        }

        deactivateCurrentStory();
        _activeStory = next;
        next.runSetup();

        var drawableFn = next.drawable;
        if (drawableFn != null) {
            var result = next.hasProps
                ? drawableFn.invoke(next.props)
                : drawableFn.invoke();
            if (result instanceof WatchUi.Drawable) {
                _cachedDrawable = result as WatchUi.Drawable;
            } else {
                System.println(
                    "[monkey-story] Warn: :drawable did not return WatchUi.Drawable for \"" +
                        next.label +
                        "\"."
                );
            }
        }

        if (next.animateMs > 0) {
            startAnimTimer(next.animateMs);
        }
    }

    private function deactivateCurrentStory() as Void {
        stopAnimTimer();
        _cachedDrawable = null;
        var prev = _activeStory;
        _activeStory = null;
        if (prev != null) {
            prev.runTeardown();
        }
    }

    private function startAnimTimer(intervalMs as Number) as Void {
        stopAnimTimer();
        var timer = new Timer.Timer();
        _animTimer = timer;
        timer.start(method(:onAnimTick), intervalMs, true);
    }

    private function stopAnimTimer() as Void {
        var timer = _animTimer;
        if (timer != null) {
            timer.stop();
            _animTimer = null;
        }
    }

    private function startOverlayTimer(durationMs as Number) as Void {
        stopOverlayTimer();
        var timer = new Timer.Timer();
        _overlayTimer = timer;
        timer.start(method(:onOverlayTimeout), durationMs, false);
    }

    private function stopOverlayTimer() as Void {
        var timer = _overlayTimer;
        if (timer != null) {
            timer.stop();
            _overlayTimer = null;
        }
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        StoryHostRender.renderBackground(dc, _mode);

        if (_siblings.size() == 0) {
            return;
        }

        var story = _siblings[_index];
        if (_activeStory != story) {
            activateCurrentStory();
        }
        renderStoryTarget(dc, story);

        _props[StoryHostProps.LABEL] = story.label;
        _props[StoryHostProps.INDEX] = _index;
        _props[StoryHostProps.COUNT] = _siblings.size();
        _props[StoryHostProps.MODE] = _mode;
        _props[StoryHostProps.SHOW_OVERLAY] = _showOverlay;
        _props[StoryHostProps.MARQUEE_TICK] = StoryTheme.marquee().getHostTick();

        if (StoryHostRender.render(dc, _props) && _showOverlay) {
            StoryTheme.marquee().scheduleNext();
            if (!_overlayExtended) {
                _overlayExtended = true;
                startOverlayTimer(OVERLAY_SCROLL_MS);
            }
        }
    }

    private function renderStoryTarget(dc as Graphics.Dc, story as StoryNode) as Void {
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
            return;
        }

        var drawable = _cachedDrawable;
        if (drawable != null) {
            drawable.draw(dc);
        }
    }
}