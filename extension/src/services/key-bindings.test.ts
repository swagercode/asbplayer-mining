import { beforeEach, afterEach, describe, expect, it, jest } from '@jest/globals';
import { PlayMode } from '@project/common';
import type { KeyBindSet } from '@project/common/settings';
import { defaultSettings } from '@project/common/settings';
import type Binding from '@project/extension/src/services/binding';
import KeyBindings from '@project/extension/src/services/key-bindings';

describe('KeyBindings playback modes', () => {
    const bindings: KeyBindings[] = [];

    afterEach(() => {
        for (const binding of bindings) binding.unbind();
        bindings.length = 0;
    });

    it('toggles repeat between subtitles when a subtitle track is loaded', () => {
        const togglePlayMode = jest.fn();
        const context = {
            subtitleController: {
                subtitles: [{}],
                currentSubtitle: () => [null],
            },
            togglePlayMode,
        } as unknown as Binding;
        const binding = new KeyBindings();
        bindings.push(binding);
        binding.setKeyBindSet(context, {
            ...defaultSettings.keyBindSet,
            toggleRepeat: { keys: 'r' },
        });

        const keydown = new KeyboardEvent('keydown', { key: 'r', bubbles: true });
        Object.defineProperty(keydown, 'keyCode', { value: 82 });
        document.dispatchEvent(keydown);

        expect(togglePlayMode).toHaveBeenCalledWith(PlayMode.repeat);
    });
});

describe('KeyBindings lifecycle', () => {
    const subtitles = [
        { text: 'cue', start: 1000, end: 2000, originalStart: 1000, originalEnd: 2000, track: 0 },
        { text: 'next', start: 3000, end: 4000, originalStart: 3000, originalEnd: 4000, track: 0 },
    ];
    const keys = {
        ...Object.fromEntries(Object.keys(defaultSettings.keyBindSet).map((name) => [name, { keys: '' }])),
        toggleRepeat: { keys: 'r' },
        togglePlay: { keys: 'l' },
        seekToNextSubtitle: { keys: 'i' },
        increasePlaybackRate: { keys: 'g' },
    } as KeyBindSet;
    const press = (value: string) => {
        for (const type of ['keydown', 'keyup']) {
            document.body.dispatchEvent(
                new KeyboardEvent(type, {
                    key: value,
                    code: `Key${value.toUpperCase()}`,
                    keyCode: value.toUpperCase().charCodeAt(0),
                    bubbles: true,
                    cancelable: true,
                })
            );
        }
    };
    let binding: KeyBindings;
    let context: Binding;
    let togglePlayMode: ReturnType<typeof jest.fn>;
    let pause: ReturnType<typeof jest.fn>;
    let seek: ReturnType<typeof jest.fn>;
    let adjustPlaybackRate: ReturnType<typeof jest.fn>;

    beforeEach(() => {
        binding = new KeyBindings();
        togglePlayMode = jest.fn();
        pause = jest.fn();
        seek = jest.fn();
        adjustPlaybackRate = jest.fn();
        context = {
            video: { paused: false, isConnected: true },
            synced: true,
            subtitleController: { subtitles },
            navigationTimeMs: 1500,
            seekableTracks: 1,
            speedChangeStep: 0.1,
            togglePlayMode,
            pause,
            seek,
            adjustPlaybackRate,
        } as unknown as Binding;
    });

    afterEach(() => {
        binding.unbind();
        document.body.replaceChildren();
    });

    it('removes both direct navigation listeners and hotkeys when unbound repeatedly', () => {
        binding.setKeyBindSet(context, keys);
        for (const value of ['r', 'l', 'i', 'g']) press(value);
        expect(togglePlayMode).toHaveBeenCalledWith(PlayMode.repeat);
        expect(pause).toHaveBeenCalledTimes(1);
        expect(seek).toHaveBeenCalledWith(3000);
        expect(adjustPlaybackRate).toHaveBeenCalledWith(0.1);

        binding.unbind();
        binding.unbind();
        for (const value of ['r', 'l', 'i', 'g']) press(value);
        for (const action of [togglePlayMode, pause, seek, adjustPlaybackRate]) {
            expect(action).toHaveBeenCalledTimes(1);
        }
    });

    it('replaces configured keys and leaves no listeners behind after rebinding', () => {
        binding.setKeyBindSet(context, keys);
        binding.setKeyBindSet(context, {
            ...keys,
            toggleRepeat: { keys: 't' },
            togglePlay: { keys: 'p' },
        });
        press('r');
        press('l');
        expect(togglePlayMode).not.toHaveBeenCalled();
        expect(pause).not.toHaveBeenCalled();
        press('t');
        press('p');
        expect(togglePlayMode).toHaveBeenCalledTimes(1);
        expect(pause).toHaveBeenCalledTimes(1);

        binding.bind(context);
        binding.unbind();
        for (const value of ['r', 'l', 't', 'p', 'i', 'g']) press(value);
        expect(togglePlayMode).toHaveBeenCalledTimes(1);
        expect(pause).toHaveBeenCalledTimes(1);
        expect(seek).not.toHaveBeenCalled();
        expect(adjustPlaybackRate).not.toHaveBeenCalled();

        binding.bind(context);
        press('t');
        expect(togglePlayMode).toHaveBeenCalledTimes(2);
    });

    it('can bind and unbind safely before settings have been supplied', () => {
        binding.bind(context);
        binding.unbind();
        press('r');
        expect(togglePlayMode).not.toHaveBeenCalled();
    });
});
