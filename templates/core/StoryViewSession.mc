import Toybox.Lang;
import Toybox.WatchUi;

(:story)
module StoryViewSession {
    var _pendingStory as StoryNode?;

    function begin(story as StoryNode) as Void {
        flushTeardown();
        _pendingStory = story;
        story.runSetup();
    }

    function flushTeardown() as Void {
        var prev = _pendingStory;
        _pendingStory = null;
        if (prev != null) {
            prev.runTeardown();
        }
    }
}

(:story)
class StoryViewBackDelegate extends WatchUi.BehaviorDelegate {
    function initialize() {
        BehaviorDelegate.initialize();
    }

    function onBack() as Boolean {
        StoryViewSession.flushTeardown();
        WatchUi.popView(WatchUi.SLIDE_RIGHT);
        return true;
    }
}