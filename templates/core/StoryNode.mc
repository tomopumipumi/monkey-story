import Toybox.Lang;
import Toybox.System;

(:story)
class StoryNode {
    var label as String;
    var id as String;
    var isFolder as Boolean;
    var children as Array<StoryNode>;
    var view as Method?;
    var render as Method?;
    var drawable as Method?;
    var beforeRender as Method?;
    var setup as Method?;
    var teardown as Method?;
    var hasProps as Boolean = false;
    var props as Object?;
    var animateMs as Number = 0;
    var devices as Array<String>?;
    var excludeDevices as Array<String>?;
    var captureSkip as Boolean = false;
    var captureSettleMs as Number = 0;
    var captureDelayMs as Number = 0;

    function initialize(
        label as String,
        id as String,
        isFolder as Boolean
    ) {
        self.label = label;
        self.id = id;
        self.isFolder = isFolder;
        self.children = [] as Array<StoryNode>;
    }

    static function createFolder(label as String, id as String) as StoryNode {
        return new StoryNode(label, id, true);
    }

    function isViewStory() as Boolean {
        return !isFolder && view != null;
    }

    function runSetup() as Void {
        var fn = setup;
        if (fn != null) {
            fn.invoke();
        }
    }

    function runTeardown() as Void {
        var fn = teardown;
        if (fn != null) {
            fn.invoke();
        }
    }

    function getCaptureSkipReason(deviceId as String) as String? {
        if (captureSkip) {
            return "capture.skip";
        }

        if (deviceId.length() > 0) {
            var allowed = devices;
            if (allowed != null && !matchesAnyDevice(deviceId, allowed)) {
                return "not in :devices";
            }

            var excluded = excludeDevices;
            if (excluded != null && matchesAnyDevice(deviceId, excluded)) {
                return "excluded by :excludeDevices";
            }
        }

        return null;
    }

    function addChild(child as StoryNode) as Void {
        children.add(child);
    }

    function addStoriesFromRaw(
        parentPath as String,
        rawStories as Object?,
        rawMeta as Object?
    ) as Void {
        if (!(rawStories instanceof Lang.Array)) {
            return;
        }
        var meta = (rawMeta instanceof Lang.Dictionary)
            ? (rawMeta as Dictionary)
            : null;
        var metaBeforeRender = meta != null
            ? extractMethod(meta, :beforeRender)
            : null;
        var metaDevices = meta != null
            ? extractStringArray(meta, :devices)
            : null;
        var metaExcludeDevices = meta != null
            ? extractStringArray(meta, :excludeDevices)
            : null;
        var metaCapture = meta != null
            ? extractDictionary(meta, :capture)
            : null;

        var stories = rawStories as Array;
        for (var i = 0; i < stories.size(); i++) {
            var raw = stories[i];
            if (!(raw instanceof Lang.Dictionary)) {
                continue;
            }
            var dict = raw as Dictionary;

            var nameObj = dict.get(:name);
            var storyLabel = (nameObj instanceof Lang.String)
                ? (nameObj as String)
                : ("Story " + i.toString());
            var storyId = parentPath.length() > 0
                ? (parentPath + "/" + storyLabel)
                : storyLabel;

            var node = new StoryNode(storyLabel, storyId, false);

            var viewFn = extractMethod(dict, :view);
            var renderFn = extractMethod(dict, :render);
            var drawableFn = extractMethod(dict, :drawable);

            var entryCount = 0;
            if (viewFn != null) {
                entryCount += 1;
            }
            if (renderFn != null) {
                entryCount += 1;
            }
            if (drawableFn != null) {
                entryCount += 1;
            }

            if (entryCount > 1) {
                System.println(
                    "[monkey-story] Warn: Story \"" +
                        storyLabel +
                        "\" specifies multiple entry keys. Using priority :view > :render > :drawable."
                );
            } else if (entryCount == 0) {
                System.println(
                    "[monkey-story] Warn: Story \"" +
                        storyLabel +
                        "\" has none of :view, :render, or :drawable."
                );
            }

            if (viewFn != null) {
                node.view = viewFn;
            } else if (renderFn != null) {
                node.render = renderFn;
            } else if (drawableFn != null) {
                node.drawable = drawableFn;
            }

            node.beforeRender = dict.hasKey(:beforeRender)
                ? extractMethod(dict, :beforeRender)
                : metaBeforeRender;

            node.devices = dict.hasKey(:devices)
                ? extractStringArray(dict, :devices)
                : metaDevices;

            node.excludeDevices = dict.hasKey(:excludeDevices)
                ? extractStringArray(dict, :excludeDevices)
                : metaExcludeDevices;

            applyCaptureOptions(node, metaCapture, dict);

            node.setup = extractMethod(dict, :setup);
            node.teardown = extractMethod(dict, :teardown);

            if (dict.hasKey(:props)) {
                node.hasProps = true;
                var rawProps = dict.get(:props);
                node.props = rawProps != null ? (rawProps as Object) : null;
            }

            var rawAnimate = dict.get(:animate);
            if (rawAnimate instanceof Lang.Number) {
                var ms = rawAnimate as Number;
                if (ms > 0) {
                    node.animateMs = ms < 50 ? 50 : ms;
                }
            } else if (rawAnimate instanceof Lang.Boolean) {
                if (rawAnimate as Boolean) {
                    node.animateMs = 100;
                }
            }

            children.add(node);
        }
    }

    private function applyCaptureOptions(
        node as StoryNode,
        metaCapture as Dictionary?,
        storyDict as Dictionary
    ) as Void {
        var hasStoryCapture = storyDict.hasKey(:capture);
        var storyCapture = hasStoryCapture
            ? extractDictionary(storyDict, :capture)
            : null;

        if (hasStoryCapture && storyCapture == null) {
            node.captureSkip = false;
            node.captureSettleMs = 0;
            node.captureDelayMs = 0;
            return;
        }

        node.captureSkip = resolveCaptureBoolean(
            metaCapture,
            storyCapture,
            :skip,
            false
        );
        node.captureSettleMs = resolveCaptureMs(
            metaCapture,
            storyCapture,
            :settleMs,
            50
        );
        node.captureDelayMs = resolveCaptureMs(
            metaCapture,
            storyCapture,
            :delayMs,
            200
        );
    }

    private function resolveCaptureBoolean(
        metaCapture as Dictionary?,
        storyCapture as Dictionary?,
        key as Symbol,
        defaultVal as Boolean
    ) as Boolean {
        if (storyCapture != null && storyCapture.hasKey(key)) {
            var storyVal = storyCapture.get(key);
            return (storyVal instanceof Lang.Boolean)
                ? (storyVal as Boolean)
                : defaultVal;
        }
        if (metaCapture != null && metaCapture.hasKey(key)) {
            var metaVal = metaCapture.get(key);
            return (metaVal instanceof Lang.Boolean)
                ? (metaVal as Boolean)
                : defaultVal;
        }
        return defaultVal;
    }

    private function resolveCaptureMs(
        metaCapture as Dictionary?,
        storyCapture as Dictionary?,
        key as Symbol,
        minMs as Number
    ) as Number {
        var raw = null;
        if (storyCapture != null && storyCapture.hasKey(key)) {
            raw = storyCapture.get(key);
        } else if (metaCapture != null && metaCapture.hasKey(key)) {
            raw = metaCapture.get(key);
        }

        if (raw instanceof Lang.Number) {
            var ms = raw as Number;
            if (ms > 0) {
                return ms < minMs ? minMs : ms;
            }
        }
        return 0;
    }

    private function extractMethod(
        dict as Dictionary,
        key as Symbol
    ) as Method? {
        var value = dict.get(key);
        if (value instanceof Lang.Method) {
            return value as Method;
        }
        return null;
    }

    private function extractDictionary(
        dict as Dictionary,
        key as Symbol
    ) as Dictionary? {
        var value = dict.get(key);
        if (value instanceof Lang.Dictionary) {
            return value as Dictionary;
        }
        return null;
    }

    private function extractStringArray(
        dict as Dictionary,
        key as Symbol
    ) as Array<String>? {
        var raw = dict.get(key);
        if (!(raw instanceof Lang.Array)) {
            return null;
        }
        var arr = raw as Array;
        var list = [] as Array<String>;
        for (var i = 0; i < arr.size(); i++) {
            var item = arr[i];
            if (item instanceof Lang.String) {
                var str = item as String;
                if (str.length() > 0) {
                    list.add(str);
                }
            }
        }
        return list.size() > 0 ? list : null;
    }

    private function matchesAnyDevice(
        deviceId as String,
        patterns as Array<String>
    ) as Boolean {
        var target = deviceId.toLower();
        for (var i = 0; i < patterns.size(); i++) {
            if (matchesDevicePattern(target, patterns[i].toLower())) {
                return true;
            }
        }
        return false;
    }

    private function matchesDevicePattern(
        deviceId as String,
        pattern as String
    ) as Boolean {
        if (pattern.equals(deviceId)) {
            return true;
        }
        if (pattern.find("*") == null) {
            return false;
        }

        var text = deviceId.toCharArray();
        var pat = pattern.toCharArray();
        var tLen = text.size();
        var pLen = pat.size();
        var tIdx = 0;
        var pIdx = 0;
        var starIdx = -1;
        var matchIdx = 0;

        while (tIdx < tLen) {
            if (pIdx < pLen && pat[pIdx] == '*') {
                starIdx = pIdx;
                matchIdx = tIdx;
                pIdx += 1;
            } else if (pIdx < pLen && pat[pIdx] == text[tIdx]) {
                pIdx += 1;
                tIdx += 1;
            } else if (starIdx != -1) {
                pIdx = starIdx + 1;
                matchIdx += 1;
                tIdx = matchIdx;
            } else {
                return false;
            }
        }

        while (pIdx < pLen && pat[pIdx] == '*') {
            pIdx += 1;
        }
        return pIdx == pLen;
    }
}