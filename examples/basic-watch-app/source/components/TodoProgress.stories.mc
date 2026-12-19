import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;

(:story)
module TodoProgressStories {
    function getMeta() as Dictionary {
        return {
            :title => "Components/TodoProgress",
            :capture => { :settleMs => 350 },
            :beforeRender => new Method(TodoProgressStories, :drawBackdropGuide)
        };
    }

    function getStories() as Array<Dictionary> {
        return [
            {
                :name => "In Progress (2/5)",
                :render => new Method(TodoProgressRender, :render),
                :props => ["TODAY", 2, 5] as Array
            },
            {
                :name => "Empty State (No Guide)",
                :render => new Method(TodoProgressRender, :renderEmpty),
                :beforeRender => null,
                :capture => { :settleMs => 250 }
            },
            {
                :name => "Animated Loop",
                :render => new Method(TodoProgressStories, :renderAnimated),
                :animate => 200,
                :capture => { :skip => true }
            }
        ] as Array<Dictionary>;
    }

    function drawBackdropGuide(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = h / 2;
        var minDim = w < h ? w : h;
        var outerRadius = (minDim * 44) / 100;

        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        dc.setPenWidth(1);
        dc.setColor(0x1B2028, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(cx, cy, outerRadius);
        dc.drawLine(cx - outerRadius, cy, cx + outerRadius, cy);
        dc.drawLine(cx, cy - outerRadius, cx, cy + outerRadius);
    }

    function renderAnimated(dc as Graphics.Dc) as Void {
        var step = ((System.getTimer() / 400) % 6).toNumber();

        var props = new [TodoProgressProps.DATA_SIZE];
        props[TodoProgressProps.TITLE] = "ANIMATING";
        props[TodoProgressProps.DONE] = step;
        props[TodoProgressProps.TOTAL] = 5;

        TodoProgressRender.render(dc, props);
    }
}