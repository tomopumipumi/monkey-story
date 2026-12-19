import Toybox.Lang;
import Toybox.WatchUi;

(:story)
class StoryHostDelegate extends WatchUi.BehaviorDelegate {
    private var _view as StoryHostView;

    function initialize(view as StoryHostView) {
        BehaviorDelegate.initialize();
        _view = view;
    }

    function onNextPage() as Boolean {
        _view.nextStory();
        return true;
    }

    function onPreviousPage() as Boolean {
        _view.prevStory();
        return true;
    }

    function onSelect() as Boolean {
        _view.onActionTap();
        return true;
    }

    function onTap(clickEvent as WatchUi.ClickEvent) as Boolean {
        _view.onActionTap();
        return true;
    }

    function onMenu() as Boolean {
        _view.cycleMode();
        return true;
    }

    function onHold(clickEvent as WatchUi.ClickEvent) as Boolean {
        _view.cycleMode();
        return true;
    }

    function onBack() as Boolean {
        WatchUi.popView(WatchUi.SLIDE_RIGHT);
        return true;
    }
}