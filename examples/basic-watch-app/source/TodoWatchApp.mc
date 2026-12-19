import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

class TodoWatchApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
        TodoStore.seedDefault();
    }

    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        var view = new TodoListView("MY TODO");
        return [view, new TodoListDelegate(view)];
    }
}