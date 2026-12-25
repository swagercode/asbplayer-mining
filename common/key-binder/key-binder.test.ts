import hotkeys from 'hotkeys-js';
import { adjacentSubtitle, DefaultKeyBinder } from '@project/common/key-binder/key-binder';
import type { SubtitleModel } from '@project/common';
import type { KeyBindSet } from '@project/common/settings';
import { defaultSettings } from '@project/common/settings';
import { bindPriorityNavigationKeys } from '@project/common/key-binder/single-key-shortcut';

describe('fullscreen subtitle navigation', () => {
    const subtitles: SubtitleModel[] = [
        { text: '前', start: 1000, end: 2000, originalStart: 1000, originalEnd: 2000, track: 0 },
        { text: '今', start: 3000, end: 4000, originalStart: 3000, originalEnd: 4000, track: 0 },
    ];
    const key = (type: string, value: string, target: EventTarget = document.body, init: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent(type, {
            key: value,
            keyCode: value.toUpperCase().charCodeAt(0),
            bubbles: true,
            composed: true,
            cancelable: true,
            ...init,
        });
        target.dispatchEvent(event);
        return event;
    };
    let onSeek: jest.Mock;
    let unbind: () => void;
    let time: number;
    let disabled: boolean;
    const siteHandler = (event: Event) => event.stopImmediatePropagation();

    beforeEach(() => {
        // Simulate fullscreen controls installed before the extension, and other hotkeys
        // sharing the library's pressed-key state.
        document.addEventListener('keydown', siteHandler, true);
        hotkeys('ctrl+g', () => {});
        time = 3500;
        disabled = false;
        onSeek = jest.fn((event: KeyboardEvent) => {
            event.preventDefault();
            event.stopImmediatePropagation();
        });
        const binder = new DefaultKeyBinder({
            seekToBeginningOfCurrentSubtitle: { keys: 'W', alternateKeys: 'I' },
            seekToPreviousSubtitle: { keys: 'S', alternateKeys: 'K' },
            seekToNextSubtitle: { keys: '' },
        } as KeyBindSet);
        const current = binder.bindSeekToBeginningOfCurrentSubtitle(
            onSeek,
            () => disabled,
            () => time,
            () => subtitles,
            () => 1,
            true
        );
        const previous = binder.bindSeekToSubtitle(
            onSeek,
            () => disabled,
            () => time,
            () => subtitles,
            () => 1,
            true
        );
        unbind = () => {
            current();
            previous();
        };
    });

    afterEach(() => {
        unbind();
        hotkeys.unbind();
        document.removeEventListener('keydown', siteHandler, true);
        document.body.replaceChildren();
    });

    it('handles W/S before fullscreen controls can swallow them, once per keydown', () => {
        expect(key('keydown', 'w').defaultPrevented).toBe(true);
        expect(key('keyup', 'w').defaultPrevented).toBe(true);
        key('keydown', 's');
        key('keyup', 's');
        expect(onSeek.mock.calls.map(([, subtitle]) => subtitle.text)).toEqual(['今', '前']);
    });

    it('still works when the timeline or a player button has focus', () => {
        const slider = document.createElement('input');
        slider.type = 'range';
        const button = document.createElement('button');
        document.body.append(slider, button);
        slider.focus();
        key('keydown', 'w', slider);
        key('keyup', 'w', slider);
        button.focus();
        key('keydown', 's', button);
        expect(onSeek).toHaveBeenCalledTimes(2);
    });

    it('accepts controller navigation alongside the original keyboard navigation', () => {
        for (const value of ['w', 'i', 's', 'k']) {
            expect(key('keydown', value).defaultPrevented).toBe(true);
            expect(key('keyup', value).defaultPrevented).toBe(true);
        }
        expect(onSeek.mock.calls.map(([, subtitle]) => subtitle.text)).toEqual(['今', '今', '前', '前']);
    });

    it('recovers when an unrelated key release is lost during fullscreen/focus changes', () => {
        document.removeEventListener('keydown', siteHandler, true);
        key('keydown', 'f'); // Its keyup never reaches the document.
        document.dispatchEvent(new Event('fullscreenchange'));
        key('keydown', 'w');
        window.dispatchEvent(new Event('blur'));
        key('keydown', 's');
        expect(onSeek.mock.calls.map(([, subtitle]) => subtitle.text)).toEqual(['今', '前']);
    });

    it('works at the exact subtitle end instead of silently skipping that cue', () => {
        time = 4000;
        key('keydown', 'w');
        key('keyup', 'w');
        key('keydown', 's');
        expect(onSeek.mock.calls.map(([, subtitle]) => subtitle.text)).toEqual(['今', '今']);
    });

    it('leaves typing, modifiers, IME input, and disabled bindings untouched', () => {
        const host = document.createElement('div');
        const shadow = host.attachShadow({ mode: 'open' });
        const input = document.createElement('input');
        shadow.append(input);
        document.body.append(host);
        key('keydown', 'w', input);
        const editor = document.createElement('div');
        editor.contentEditable = 'true';
        editor.setAttribute('contenteditable', 'true');
        document.body.append(editor);
        key('keydown', 's', editor);
        for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'isComposing']) {
            key('keydown', 'w', document.body, { [modifier]: true });
        }
        disabled = true;
        key('keydown', 'w');
        expect(onSeek).not.toHaveBeenCalled();
    });

    it('removes direct listeners when settings or video bindings are replaced', () => {
        unbind();
        key('keydown', 'w');
        key('keydown', 's');
        expect(onSeek).not.toHaveBeenCalled();
    });
});

describe('fullscreen play/pause', () => {
    const fire = (type: string, target: EventTarget = document.body, init: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent(type, {
            key: 'l',
            code: 'KeyL',
            keyCode: 76,
            bubbles: true,
            composed: true,
            cancelable: true,
            ...init,
        });
        target.dispatchEvent(event);
        return event;
    };
    let cleanup: (() => void)[];
    let toggle: jest.Mock;
    let site: jest.Mock;
    let disabled: boolean;

    beforeEach(() => {
        disabled = false;
        cleanup = [bindPriorityNavigationKeys(['space', 'l'], () => !disabled)];
        // Crunchyroll's capture listener is registered before the video binding.
        site = jest.fn((event: Event) => event.stopImmediatePropagation());
        for (const type of ['keydown', 'keypress', 'keyup']) window.addEventListener(type, site, true);
        toggle = jest.fn((event: KeyboardEvent) => {
            event.preventDefault();
            event.stopImmediatePropagation();
        });
        const binder = new DefaultKeyBinder({ togglePlay: { keys: 'space', alternateKeys: 'L' } } as KeyBindSet);
        cleanup.push(binder.bindPlay(toggle, () => disabled, true));
    });

    afterEach(() => {
        cleanup.forEach((unbind) => unbind());
        for (const type of ['keydown', 'keypress', 'keyup']) window.removeEventListener(type, site, true);
        document.body.replaceChildren();
    });

    it('toggles once per controller press and consumes held repeats before the site', () => {
        for (let press = 0; press < 2; press++) {
            expect(fire('keydown').defaultPrevented).toBe(true);
            for (let repeat = 0; repeat < 4; repeat++) {
                expect(fire('keydown', document.body, { repeat: true }).defaultPrevented).toBe(true);
            }
            expect(fire('keypress').defaultPrevented).toBe(true);
            expect(fire('keyup').defaultPrevented).toBe(true);
        }
        expect(toggle).toHaveBeenCalledTimes(2);
        expect(site).not.toHaveBeenCalled();
    });

    it('works on a fullscreen timeline or button after a lost key release', () => {
        const slider = document.createElement('input');
        slider.type = 'range';
        const button = document.createElement('button');
        document.body.append(slider, button);
        fire('keydown', slider);
        window.dispatchEvent(new Event('blur'));
        document.dispatchEvent(new Event('fullscreenchange'));
        fire('keydown', button);
        fire('keyup', button);
        expect(toggle).toHaveBeenCalledTimes(2);
        expect(site).not.toHaveBeenCalled();
    });

    it('leaves typing, modifiers and disabled shortcuts alone', () => {
        const input = document.createElement('input');
        document.body.append(input);
        expect(fire('keydown', input).defaultPrevented).toBe(false);
        expect(fire('keydown', document.body, { metaKey: true }).defaultPrevented).toBe(false);
        disabled = true;
        expect(fire('keydown').defaultPrevented).toBe(false);
        expect(toggle).not.toHaveBeenCalled();
    });

    it('removes the listener when settings or the video binding change', () => {
        cleanup[1]();
        fire('keydown');
        expect(toggle).not.toHaveBeenCalled();
    });

    it('also toggles with the keyboard spacebar', () => {
        for (const type of ['keydown', 'keypress', 'keyup']) {
            expect(fire(type, document.body, { key: ' ', code: 'Space', keyCode: 32 }).defaultPrevented).toBe(true);
        }
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(site).not.toHaveBeenCalled();
    });
});

describe('configured shortcuts', () => {
    const actionBindings = [
        ['bindAnkiExport', 'ankiExport'],
        ['bindUpdateLastCard', 'updateLastCard'],
        ['bindExportCard', 'exportCard'],
        ['bindTakeScreenshot', 'takeScreenshot'],
        ['bindToggleRecording', 'toggleRecording'],
        ['bindSelectSubtitleTrack', 'selectSubtitleTrack'],
        ['bindResetOffet', 'resetOffset'],
        ['bindToggleSubtitles', 'toggleSubtitles'],
        ['bindAutoPause', 'toggleAutoPause'],
        ['bindCondensedPlayback', 'toggleCondensedPlayback'],
        ['bindFastForwardPlayback', 'toggleFastForwardPlayback'],
        ['bindToggleSidePanel', 'toggleSidePanel'],
        ['bindToggleRepeat', 'toggleRepeat'],
        ['bindCycleAutoPauseResumeMode', 'cycleAutoPauseResumeMode'],
        ['bindToggleSubtitleVisibility', 'toggleSubtitleVisibility'],
        ['bindToggleHoveredTokenIgnored', 'toggleHoveredTokenIgnored'],
        ['bindOpenStatistics', 'openStatistics'],
    ] as const;
    const key = (type: string, value = 'c') => {
        const event = new KeyboardEvent(type, {
            key: value,
            keyCode: value.toUpperCase().charCodeAt(0),
            bubbles: true,
            cancelable: true,
        });
        document.dispatchEvent(event);
        return event;
    };

    afterEach(() => hotkeys.unbind());

    it.each(actionBindings)(
        '%s checks whether it is disabled on each press and releases its listener',
        (method, setting) => {
            let disabled = true;
            const action = jest.fn();
            const binder = new DefaultKeyBinder({ ...defaultSettings.keyBindSet, [setting]: { keys: 'c' } });
            const unbind = binder[method](action, () => disabled);

            key('keydown');
            expect(key('keyup').defaultPrevented).toBe(false);
            expect(action).not.toHaveBeenCalled();

            disabled = false;
            const event = key('keydown');
            expect(action).toHaveBeenCalledWith(event);
            expect(key('keyup').defaultPrevented).toBe(true);

            unbind();
            key('keydown');
            expect(key('keyup').defaultPrevented).toBe(false);
            expect(action).toHaveBeenCalledTimes(1);
        }
    );

    it.each(actionBindings)('%s leaves an empty shortcut inactive', (method, setting) => {
        const action = jest.fn();
        const binder = new DefaultKeyBinder({ ...defaultSettings.keyBindSet, [setting]: { keys: '' } });
        const unbind = binder[method](action, () => false);
        key('keydown');
        expect(key('keyup').defaultPrevented).toBe(false);
        expect(action).not.toHaveBeenCalled();
        unbind();
    });

    it.each([
        ['bindSeekBackwardOrForward', 'seekBackward', 'seekForward'],
        ['bindAdjustPlaybackRate', 'decreasePlaybackRate', 'increasePlaybackRate'],
        ['bindAdjustSubtitlePositionOffset', 'moveBottomSubtitlesDown', 'moveBottomSubtitlesUp'],
        ['bindAdjustTopSubtitlePositionOffset', 'moveTopSubtitlesUp', 'moveTopSubtitlesDown'],
    ] as const)('%s preserves direction when either shortcut is empty', (method, backward, forward) => {
        for (const setting of [backward, forward]) {
            let disabled = false;
            const action = jest.fn();
            const binder = new DefaultKeyBinder({
                ...defaultSettings.keyBindSet,
                [backward]: { keys: '' },
                [forward]: { keys: '' },
                [setting]: { keys: 'c' },
            });
            const unbind = binder[method](action, () => disabled);
            key('keydown');
            expect(key('keyup').defaultPrevented).toBe(true);
            expect(action).toHaveBeenCalledWith(expect.any(KeyboardEvent), setting === forward);
            disabled = true;
            key('keydown');
            expect(key('keyup').defaultPrevented).toBe(false);
            unbind();
            disabled = false;
            key('keydown');
            key('keyup');
            expect(action).toHaveBeenCalledTimes(1);
        }
    });

    it.each([
        ['bindToggleSubtitleTrackInVideo', 'toggleVideoSubtitleTrack'],
        ['bindToggleSubtitleTrackInList', 'toggleAsbplayerSubtitleTrack'],
        ['bindUnblurTrack', 'unblurAsbplayerTrack'],
    ] as const)('%s keeps the existing numbering of configured track shortcuts', (method, prefix) => {
        let disabled = false;
        const action = jest.fn();
        const binder = new DefaultKeyBinder({
            ...defaultSettings.keyBindSet,
            [`${prefix}1`]: { keys: '' },
            [`${prefix}2`]: { keys: 'c' },
            [`${prefix}3`]: { keys: 'd' },
        });
        const unbind = binder[method](action, () => disabled);
        for (const value of ['c', 'd']) {
            key('keydown', value);
            expect(key('keyup', value).defaultPrevented).toBe(true);
        }
        expect(action.mock.calls.map(([, track]) => track)).toEqual([0, 1]);
        disabled = true;
        key('keydown');
        expect(key('keyup').defaultPrevented).toBe(false);
        unbind();
        disabled = false;
        key('keydown', 'd');
        key('keyup', 'd');
        expect(action).toHaveBeenCalledTimes(2);
    });

    it('keeps token status numbers when earlier shortcuts are empty', () => {
        const action = jest.fn();
        const binder = new DefaultKeyBinder({
            ...defaultSettings.keyBindSet,
            markHoveredToken0: { keys: '' },
            markHoveredToken1: { keys: 'c' },
            markHoveredToken2: { keys: '' },
            markHoveredToken3: { keys: '' },
            markHoveredToken4: { keys: '' },
            markHoveredToken5: { keys: 'd' },
        });
        const unbind = binder.bindMarkHoveredToken(action, () => false);
        for (const value of ['c', 'd']) {
            key('keydown', value);
            key('keyup', value);
        }
        expect(action.mock.calls.map(([, status]) => status)).toEqual([1, 5]);
        unbind();
        key('keydown');
        key('keyup');
        expect(action).toHaveBeenCalledTimes(2);
    });
});

describe('adjacent subtitle selection', () => {
    const subtitle = (start: number, end: number, track = 0): SubtitleModel => ({
        text: '',
        start,
        end,
        originalStart: start,
        originalEnd: end,
        track,
    });

    it('selects by timestamp even when cues are unsorted and skips unseekable tracks', () => {
        const next = subtitle(3000, 4000);
        const previous = subtitle(1000, 2000);
        const subtitles = [subtitle(5000, 6000), next, subtitle(2400, 2600, 1), previous];
        expect(adjacentSubtitle(true, 2500, subtitles, 1)).toBe(next);
        expect(adjacentSubtitle(false, 2500, subtitles, 1)).toBe(previous);
    });

    it('excludes a cue starting now from forward navigation and includes a cue ending now in backward navigation', () => {
        const previous = subtitle(1000, 2000);
        const next = subtitle(2000, 3000);
        expect(adjacentSubtitle(true, 2000, [previous, next], 1)).toBeNull();
        expect(adjacentSubtitle(false, 2000, [previous, next], 1)).toBe(previous);
    });

    it('chooses the first forward tie and last backward tie', () => {
        const first = subtitle(1000, 2000);
        const last = subtitle(1000, 2000);
        expect(adjacentSubtitle(true, 0, [first, last], 1)).toBe(first);
        expect(adjacentSubtitle(false, 2000, [first, last], 1)).toBe(last);
    });
});
