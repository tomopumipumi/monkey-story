import Toybox.Lang;

class TodoItem {
    var title as String;
    var done as Boolean;
    var highPriority as Boolean;

    function initialize(
        title as String,
        done as Boolean,
        highPriority as Boolean
    ) {
        self.title = title;
        self.done = done;
        self.highPriority = highPriority;
    }
}

module TodoStore {
    var _items as Array<TodoItem> = [] as Array<TodoItem>;

    function reset() as Void {
        _items = [] as Array<TodoItem>;
    }

    function setItems(items as Array<TodoItem>) as Void {
        _items = items;
    }

    function seedDefault() as Void {
        _items = [
            new TodoItem("Check Garmin build", true, false),
            new TodoItem("Write story tests", false, true),
            new TodoItem("Evening bike ride", false, false)
        ] as Array<TodoItem>;
    }

    function getItems() as Array<TodoItem> {
        return _items;
    }

    function getDoneCount() as Number {
        var count = 0;
        for (var i = 0; i < _items.size(); i++) {
            if (_items[i].done) {
                count += 1;
            }
        }
        return count;
    }

    function toggleAt(index as Number) as Void {
        if (index >= 0 && index < _items.size()) {
            _items[index].done = !_items[index].done;
        }
    }

    function addQuickTask() as Void {
        var nextNum = _items.size() + 1;
        _items.add(new TodoItem("Quick task #" + nextNum.toString(), false, false));
    }
}