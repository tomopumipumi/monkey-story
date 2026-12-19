import Toybox.Graphics;
import Toybox.Lang;
import Toybox.WatchUi;

(:story)
module TodoCardStories {
    var _activeCard as TodoCardDrawable?;

    function getMeta() as Dictionary {
        return {
            :title => "Components/TodoCard",
            :excludeDevices => ["fr645*"] as Array<String>,
            :beforeRender => new Method(TodoCardStories, :drawListBackdrop)
        };
    }

    function getStories() as Array<Dictionary> {
        return [
            {
                :name => "Active / High Priority",
                :drawable => new Method(TodoCardStories, :createCard),
                :props => {
                    :title => "Release v1.0",
                    :done => false,
                    :highPriority => true,
                    :focused => true
                },
                :capture => { :settleMs => 500 },
                :teardown => new Method(TodoCardStories, :teardownCard)
            },
            {
                :name => "Completed",
                :drawable => new Method(TodoCardStories, :createCard),
                :props => {
                    :title => "Refactor templates",
                    :done => true,
                    :highPriority => false,
                    :focused => true
                },
                :teardown => new Method(TodoCardStories, :teardownCard)
            },
            {
                :name => "Unfocused",
                :drawable => new Method(TodoCardStories, :createCard),
                :props => {
                    :title => "Buy coffee beans",
                    :done => false,
                    :highPriority => false,
                    :focused => false
                },
                :excludeDevices => null,
                :teardown => new Method(TodoCardStories, :teardownCard)
            },
            {
                :name => "Default (No Props)",
                :drawable => new Method(TodoCardStories, :createDefaultCard),
                :beforeRender => null,
                :teardown => new Method(TodoCardStories, :teardownCard)
            }
        ] as Array<Dictionary>;
    }

    function drawListBackdrop(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = h / 2;

        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        var ghostW = (w * 74) / 100;
        var ghostH = 38;
        var ghostX = cx - ghostW / 2;
        var topGhostY = cy - 84;
        var bottomGhostY = cy + 46;

        dc.setColor(0x0D1117, 0x0D1117);
        dc.fillRoundedRectangle(ghostX, topGhostY, ghostW, ghostH, 10);
        dc.fillRoundedRectangle(ghostX, bottomGhostY, ghostW, ghostH, 10);

        dc.setColor(0x1B2028, Graphics.COLOR_TRANSPARENT);
        dc.drawRoundedRectangle(ghostX, topGhostY, ghostW, ghostH, 10);
        dc.drawRoundedRectangle(ghostX, bottomGhostY, ghostW, ghostH, 10);
    }

    function createCard(props as Dictionary) as WatchUi.Drawable {
        teardownCard();
        var card = new TodoCardDrawable(props);
        card.start();
        _activeCard = card;
        return card;
    }

    function createDefaultCard() as WatchUi.Drawable {
        return createCard({} as Dictionary);
    }

    function teardownCard() as Void {
        var card = _activeCard;
        if (card != null) {
            card.stop();
            _activeCard = null;
        }
    }
}