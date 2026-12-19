import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;

(:story)
module StoryTheme {
    const BG_CANVAS = 0x000000;
    const SURFACE = 0x161B22;
    const SURFACE_ALT = 0x21262D;
    const BORDER = 0x30363D;
    const DIVIDER = 0x1B2028;
    const ACCENT = 0x38BDF8;
    const ACCENT_DIM = 0x2A6F97;
    const FOLDER_TINT = 0xF59E0B;
    const FOLDER_DIM = 0x92621A;
    const TEXT_PRIMARY = 0xF0F6FC;
    const TEXT_MUTED = 0x8B949E;

    const MARQUEE_PAUSE_TICKS = 6;
    const MARQUEE_GAP = "     ";

    var _marquee as StoryMarquee?;

    function marquee() as StoryMarquee {
        var m = _marquee;
        if (m == null) {
            m = new StoryMarquee();
            _marquee = m;
        }
        return m;
    }

    function enableAA(dc as Graphics.Dc) as Void {
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }
    }

    function drawMarqueeText(
        dc as Graphics.Dc,
        text as String,
        font as Graphics.FontType,
        x as Number,
        cy as Number,
        maxW as Number,
        tick as Number,
        centeredWhenFits as Boolean
    ) as Boolean {
        if (maxW <= 0) {
            return false;
        }

        if (dc.getTextWidthInPixels(text, font) <= maxW) {
            if (centeredWhenFits) {
                dc.drawText(
                    x + maxW / 2,
                    cy,
                    font,
                    text,
                    Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
                );
            } else {
                dc.drawText(
                    x,
                    cy,
                    font,
                    text,
                    Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER
                );
            }
            return false;
        }

        var unit = text + MARQUEE_GAP;
        var unitLen = unit.length();
        var looped = unit + text;

        var cycleTicks = MARQUEE_PAUSE_TICKS + unitLen;
        var t = tick < 0 ? 0 : tick;
        var phase = t % cycleTicks;
        var charOffset = phase > MARQUEE_PAUSE_TICKS
            ? (phase - MARQUEE_PAUSE_TICKS)
            : 0;
        if (charOffset >= unitLen) {
            charOffset = 0;
        }

        var maxLen = looped.length() - charOffset;
        var lo = 1;
        var hi = maxLen;
        var best = 0;

        while (lo <= hi) {
            var mid = (lo + hi) / 2;
            var sub = looped.substring(charOffset, charOffset + mid);
            if (sub != null && dc.getTextWidthInPixels(sub, font) <= maxW) {
                best = mid;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }

        if (best <= 0) {
            return false;
        }

        var visible = looped.substring(charOffset, charOffset + best);
        if (visible != null) {
            dc.drawText(
                x,
                cy,
                font,
                visible,
                Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER
            );
        }
        return true;
    }

    function getSafeLineWidth(dcWidth as Number, y as Number) as Number {
        var settings = System.getDeviceSettings();
        var margin = (dcWidth * 8) / 100;
        if (margin < 16) {
            margin = 16;
        }

        if (settings.screenShape == System.SCREEN_SHAPE_ROUND) {
            var screenH = settings.screenHeight;
            var yEff = y;
            if (yEff < 0) {
                yEff = 0;
            } else if (yEff > screenH) {
                yEff = screenH;
            }
            var prod = yEff * (screenH - yEff);
            var chord = prod > 0 ? Math.sqrt(4 * prod).toNumber() : 0;
            var limit = chord < dcWidth ? chord : dcWidth;
            var safe = limit - margin;
            return safe > 0 ? safe : 0;
        }

        var rectSafe = dcWidth - margin;
        return rectSafe > 0 ? rectSafe : 0;
    }

    function fitFont(
        dc as Graphics.Dc,
        text as String,
        primaryFont as Graphics.FontType,
        fallbackFont as Graphics.FontType,
        maxW as Number
    ) as Graphics.FontType {
        if (maxW > 0 && dc.getTextWidthInPixels(text, primaryFont) <= maxW) {
            return primaryFont;
        }
        return fallbackFont;
    }

    function truncateText(
        dc as Graphics.Dc,
        text as String,
        font as Graphics.FontType,
        maxW as Number
    ) as String {
        if (maxW <= 0 || dc.getTextWidthInPixels(text, font) <= maxW) {
            return text;
        }
        var suffix = "..";
        var len = text.length();
        while (len > 1) {
            len -= 1;
            var sub = text.substring(0, len);
            if (sub != null) {
                var candidate = sub + suffix;
                if (dc.getTextWidthInPixels(candidate, font) <= maxW) {
                    return candidate;
                }
            }
        }
        return suffix;
    }

    function truncateStart(
        dc as Graphics.Dc,
        text as String,
        font as Graphics.FontType,
        maxW as Number
    ) as String {
        if (maxW <= 0 || dc.getTextWidthInPixels(text, font) <= maxW) {
            return text;
        }
        var len = text.length();
        var segPrefix = "../";

        var pos = 0;
        while (pos < len) {
            var ch = text.substring(pos, pos + 1);
            if (ch != null && ch.equals("/")) {
                var tail = text.substring(pos + 1, len);
                if (tail != null && tail.length() > 0) {
                    var segCandidate = segPrefix + tail;
                    if (dc.getTextWidthInPixels(segCandidate, font) <= maxW) {
                        return segCandidate;
                    }
                }
            }
            pos += 1;
        }

        var prefix = "..";
        var start = 1;
        while (start < len) {
            var sub = text.substring(start, len);
            if (sub != null) {
                var candidate = prefix + sub;
                if (dc.getTextWidthInPixels(candidate, font) <= maxW) {
                    return candidate;
                }
            }
            start += 1;
        }
        return prefix;
    }
}