import Toybox.Lang;
import Toybox.WatchUi;

(:story)
module TodoListStories {
    function getMeta() as Dictionary {
        return {
            :title => "Screens/TodoList",
            :devices => ["fr265", "fr970"] as Array<String>,
            :capture => {
                :settleMs => 400,
                :delayMs => 1000
            }
        };
    }

    function getStories() as Array<Dictionary> {
        return [
            {
                :name => "Interactive Tasks",
                :setup => new Method(TodoListStories, :setupActive),
                :view => new Method(TodoListStories, :createInteractive),
                :devices => null,
                :teardown => new Method(TodoListStories, :teardownStore)
            },
            {
                :name => "Empty State",
                :setup => new Method(TodoListStories, :setupEmpty),
                :view => new Method(TodoListStories, :createInteractive),
                :teardown => new Method(TodoListStories, :teardownStore)
            },
            {
                :name => "All Completed",
                :setup => new Method(TodoListStories, :setupAllDone),
                :view => new Method(TodoListStories, :createInteractive),
                :capture => { :settleMs => 600 },
                :teardown => new Method(TodoListStories, :teardownStore)
            },
            {
                :name => "View Only (Props)",
                :setup => new Method(TodoListStories, :setupActive),
                :view => new Method(TodoListStories, :createViewOnly),
                :props => { :title => "WORK" },
                :devices => ["fr265"] as Array<String>,
                :teardown => new Method(TodoListStories, :teardownStore)
            }
        ] as Array<Dictionary>;
    }

    function setupActive() as Void {
        TodoStore.setItems([
            new TodoItem("Deploy API", true, false),
            new TodoItem("Review PR #42", false, true),
            new TodoItem("Run 5km", false, false),
            new TodoItem("Practice Chopin", false, false)
        ] as Array<TodoItem>);
    }

    function setupEmpty() as Void {
        TodoStore.reset();
    }

    function setupAllDone() as Void {
        TodoStore.setItems([
            new TodoItem("Morning coffee", true, false),
            new TodoItem("Fix typecheck", true, true),
            new TodoItem("Write README", true, false)
        ] as Array<TodoItem>);
    }

    function teardownStore() as Void {
        TodoStore.reset();
    }

    function createInteractive() as [WatchUi.Views, WatchUi.InputDelegates] {
        var view = new TodoListView("TODAY");
        return [view, new TodoListDelegate(view)];
    }

    function createViewOnly(props as Dictionary) as WatchUi.View {
        var rawTitle = props.get(:title);
        var title = (rawTitle instanceof Lang.String) ? (rawTitle as String) : "TODO";
        return new TodoListView(title);
    }
}