import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

(:story)
class StoryMenuDelegate extends WatchUi.Menu2InputDelegate {
    private var _node as StoryNode;

    function initialize(node as StoryNode) {
        Menu2InputDelegate.initialize();
        _node = node;
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        StoryViewSession.flushTeardown();

        var rawId = item.getId();
        if (!(rawId instanceof Lang.Number)) {
            return;
        }
        var idx = rawId as Number;
        if (idx < 0 || idx >= _node.children.size()) {
            return;
        }

        var selected = _node.children[idx];
        if (selected.isFolder) {
            WatchUi.pushView(
                new StoryMenuView(selected),
                new StoryMenuDelegate(selected),
                WatchUi.SLIDE_LEFT
            );
            return;
        }

        if (selected.isViewStory()) {
            launchViewStory(selected);
            return;
        }

        var siblings = [] as Array<StoryNode>;
        var targetIndex = 0;
        for (var i = 0; i < _node.children.size(); i++) {
            var child = _node.children[i];
            if (!child.isFolder && !child.isViewStory()) {
                if (child == selected) {
                    targetIndex = siblings.size();
                }
                siblings.add(child);
            }
        }

        StoryTheme.marquee().stop();
        var hostView = new StoryHostView(siblings, targetIndex);
        WatchUi.pushView(
            hostView,
            new StoryHostDelegate(hostView),
            WatchUi.SLIDE_LEFT
        );
    }

    private function launchViewStory(story as StoryNode) as Void {
        var viewFn = story.view;
        if (viewFn == null) {
            return;
        }

        StoryTheme.marquee().stop();
        StoryViewSession.begin(story);

        var result = story.hasProps
            ? viewFn.invoke(story.props)
            : viewFn.invoke();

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
            System.println(
                "[monkey-story] Warn: :view returned null for \"" +
                    story.label +
                    "\"."
            );
            StoryViewSession.flushTeardown();
            return;
        }

        if (delegateObj == null) {
            delegateObj = new StoryViewBackDelegate();
        }

        WatchUi.pushView(
            viewObj as WatchUi.Views,
            delegateObj as WatchUi.InputDelegates,
            WatchUi.SLIDE_LEFT
        );
    }

    function onBack() as Void {
        StoryTheme.marquee().stop();
        StoryViewSession.flushTeardown();
        WatchUi.popView(WatchUi.SLIDE_RIGHT);
    }
}