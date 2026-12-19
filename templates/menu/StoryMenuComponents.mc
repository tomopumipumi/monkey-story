import Toybox.Graphics;
import Toybox.Lang;
import Toybox.WatchUi;

(:story)
class StoryMenuHeader extends WatchUi.Drawable {
    private var _key as Object;
    private var _props as Array;

    function initialize(node as StoryNode) {
        Drawable.initialize({});
        _key = node;
        var kicker = "MONKEY STORY";
        var kickerIsPath = false;

        if (node.id.length() > 0) {
            if (node.id.equals(node.label)) {
                kicker = "STORIES";
            } else {
                var parent = extractParentPath(node.id, node.label);
                kicker = parent != null ? parent : node.id;
                kickerIsPath = true;
            }
        }

        _props = [node.label, kicker, kickerIsPath, 0] as Array;
    }

    private function extractParentPath(id as String, label as String) as String? {
        var suffix = "/" + label;
        var idLen = id.length();
        var sufLen = suffix.length();
        if (idLen > sufLen) {
            var tail = id.substring(idLen - sufLen, idLen);
            if (tail != null && tail.equals(suffix)) {
                var parent = id.substring(0, idLen - sufLen);
                if (parent != null && parent.length() > 0) {
                    return parent;
                }
            }
        }
        return null;
    }

    function draw(dc as Graphics.Dc) as Void {
        _props[StoryMenuHeaderProps.MARQUEE_TICK] =
            StoryTheme.marquee().syncHeader(_key);
        if (StoryMenuHeaderRender.render(dc, _props)) {
            StoryTheme.marquee().scheduleNext();
        }
    }
}

(:story)
class StoryMenuItem extends WatchUi.CustomMenuItem {
    private var _key as Object;
    private var _props as Array;

    function initialize(id as Number, node as StoryNode) {
        CustomMenuItem.initialize(id, {});
        _key = node;
        var countLabel = node.isFolder ? node.children.size().toString() : "";
        _props = [node.label, node.isFolder, countLabel, false, 0] as Array;
    }

    function draw(dc as Graphics.Dc) as Void {
        var focused = isFocused();
        _props[StoryMenuItemProps.FOCUSED] = focused;
        _props[StoryMenuItemProps.MARQUEE_TICK] = focused
            ? StoryTheme.marquee().syncItem(_key)
            : 0;

        if (StoryMenuItemRender.render(dc, _props)) {
            StoryTheme.marquee().scheduleNext();
        }
    }
}

(:story)
class StoryMenuEmptyItem extends WatchUi.CustomMenuItem {
    function initialize() {
        CustomMenuItem.initialize(-1, {});
    }

    function draw(dc as Graphics.Dc) as Void {
        StoryMenuEmptyRender.render(dc);
    }
}