import Toybox.WatchUi;
import Toybox.Lang;

class TodoListDelegate extends WatchUi.BehaviorDelegate {
    private var _view as TodoListView;

    function initialize(view as TodoListView) {
        BehaviorDelegate.initialize();
        _view = view;
    }

    function onNextPage() as Boolean {
        _view.moveSelection(1);
        return true;
    }

    function onPreviousPage() as Boolean {
        _view.moveSelection(-1);
        return true;
    }

    function onSelect() as Boolean {
        _view.toggleSelected();
        return true;
    }

    function onTap(clickEvent as WatchUi.ClickEvent) as Boolean {
        _view.toggleSelected();
        return true;
    }

    function onMenu() as Boolean {
        _view.addSampleTask();
        return true;
    }
}