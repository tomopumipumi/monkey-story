import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

(:story)
class MonkeyStoryApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function onStop(state as Dictionary?) as Void {
        StoryTheme.marquee().stop();
        StoryViewSession.flushTeardown();
    }

    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        var root = StoryRegistry.buildRoot();
        if (StoryCaptureConfig.ENABLED) {
            var entries = StoryCaptureCollector.collect(root);
            return [new StoryCaptureHostView(entries), new StoryCaptureDelegate()];
        }
        return [new StoryMenuView(root), new StoryMenuDelegate(root)];
    }
}