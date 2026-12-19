import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

(:story)
class StoryMenuView extends WatchUi.CustomMenu {
    function initialize(node as StoryNode) {
        var settings = System.getDeviceSettings();
        var itemH = (settings.screenHeight * 16) / 100;
        if (itemH < 48) {
            itemH = 48;
        } else if (itemH > 76) {
            itemH = 76;
        }

        CustomMenu.initialize(itemH, StoryTheme.BG_CANVAS, {
            :title => new StoryMenuHeader(node)
        });

        if (node.children.size() == 0) {
            addItem(new StoryMenuEmptyItem());
            return;
        }

        for (var i = 0; i < node.children.size(); i++) {
            addItem(new StoryMenuItem(i, node.children[i]));
        }
    }

    function onShow() as Void {
        StoryViewSession.flushTeardown();
    }
}