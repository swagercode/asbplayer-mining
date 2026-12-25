import { asbError, ensureStoragePersisted } from '@project/common/util';
import type {
    OpenStatisticsMessage,
    SettingsUpdatedMessage,
    ToggleSubtitlesInListFromVideoMessage,
    ToggleSubtitlesMessage,
    VideoToExtensionCommand,
} from '@project/common';
import { PlayMode } from '@project/common';
import type { KeyBindSet } from '@project/common/settings';
import { ApplyStrategy, keyBindKeys, microPauseKeys, TokenState } from '@project/common/settings';
import { DefaultKeyBinder } from '@project/common/key-binder';
import { bindSingleKeyShortcut, matchesPlaybackShortcut } from '@project/common/key-binder/single-key-shortcut';
import { toggleVideoFullscreen } from '@project/extension/src/services/video-fullscreen';
import type Binding from '@project/extension/src/services/binding';

export default class KeyBindings {
    private _keyBinder: DefaultKeyBinder | undefined;

    private _keys?: KeyBindSet;
    private readonly _unbindHandlers: (() => void)[] = [];

    setKeyBindSet(context: Binding, keyBindSet: KeyBindSet) {
        this._keys = keyBindSet;
        this._keyBinder = new DefaultKeyBinder(keyBindSet);
        this.bind(context);
    }

    bind(context: Binding) {
        if (!this._keyBinder) {
            return;
        }

        this.unbind();

        this._unbindHandlers.push(
            this._keyBinder.bindPlay(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    if (context.video.paused) {
                        void context.play();
                    } else {
                        context.pause();
                    }
                },
                (event) =>
                    !context.synced ||
                    (document.querySelector('[data-asbplayer-mining-choices]') !== null &&
                        matchesPlaybackShortcut(microPauseKeys(this._keys!), event)),
                true
            )
        );

        this._unbindHandlers.push(
            bindSingleKeyShortcut(keyBindKeys(this._keys!.toggleFullscreen), (event) => {
                if (!context.video.isConnected) return false;
                event.preventDefault();
                event.stopImmediatePropagation();
                if (!event.repeat)
                    void toggleVideoFullscreen(context.video).catch((error) => asbError('key-bindings', error));
                return true;
            })
        );

        this._unbindHandlers.push(
            this._keyBinder.bindAutoPause(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.togglePlayMode(PlayMode.autoPause);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindCondensedPlayback(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.togglePlayMode(PlayMode.condensed);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindToggleRepeat(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.togglePlayMode(PlayMode.repeat);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindCycleAutoPauseResumeMode(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.cycleAutoPauseResumeMode();
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindToggleSubtitleVisibility(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.toggleSubtitleVisibility();
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindFastForwardPlayback(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.togglePlayMode(PlayMode.fastForward);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindSeekToSubtitle(
                (event, subtitle) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    void context.seek(subtitle.start);
                },
                () =>
                    context.subtitleController.subtitles.length === 0 ||
                    document.querySelector('[data-asbplayer-mining-choices]') !== null,
                () => context.navigationTimeMs,
                () => context.subtitleController.subtitles,
                () => context.seekableTracks,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindSeekBackwardOrForward(
                (event, forward) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    if (forward) {
                        void context.seek(context.navigationTimeMs + context.seekDurationMs);
                    } else {
                        void context.seek(Math.max(0, context.navigationTimeMs - context.seekDurationMs));
                    }
                },
                () => !context.synced || document.querySelector('[data-asbplayer-mining-choices]') !== null,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindSeekToBeginningOfCurrentSubtitle(
                (event, subtitle) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    void context.seek(subtitle.start);
                    if (context.alwaysPlayOnSubtitleRepeat) void context.play();
                },
                () => context.subtitleController.subtitles.length === 0,
                () => context.navigationTimeMs,
                () => context.subtitleController.subtitles,
                () => context.seekableTracks,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindToggleSubtitles(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    const toggleSubtitlesCommand: VideoToExtensionCommand<ToggleSubtitlesMessage> = {
                        sender: 'asbplayer-video',
                        message: {
                            command: 'toggle-subtitles',
                        },
                        src: context.registeredVideoSrc,
                    };

                    void browser.runtime.sendMessage(toggleSubtitlesCommand);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindToggleSubtitleTrackInVideo(
                (event, track) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.subtitleController.disabledSubtitleTracks[track] =
                        !context.subtitleController.disabledSubtitleTracks[track];
                    context.subtitleController.refreshShowingSubtitles();
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindUnblurTrack(
                (event, track) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.subtitleController.unblur(track);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindMarkHoveredToken(
                (event, tokenStatus) => {
                    const res = context.hoveredToken.parse();
                    if (!res) return;
                    void ensureStoragePersisted();
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    void context.subtitleController.subtitleAnnotations.saveTokenLocal(
                        res.track,
                        res.token,
                        tokenStatus,
                        [],
                        ApplyStrategy.ADD
                    );
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindToggleHoveredTokenIgnored(
                (event) => {
                    const res = context.hoveredToken.parse();
                    if (!res) return;
                    void ensureStoragePersisted();
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    void context.subtitleController.subtitleAnnotations.saveTokenLocal(
                        res.track,
                        res.token,
                        null,
                        [TokenState.IGNORED],
                        ApplyStrategy.TOGGLE
                    );
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindOpenStatistics(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    const command: VideoToExtensionCommand<OpenStatisticsMessage> = {
                        sender: 'asbplayer-video',
                        message: {
                            command: 'open-statistics',
                        },
                        src: context.registeredVideoSrc,
                    };

                    void browser.runtime.sendMessage(command);
                },
                () => false,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindToggleSubtitleTrackInList(
                (event, track) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    const command: VideoToExtensionCommand<ToggleSubtitlesInListFromVideoMessage> = {
                        sender: 'asbplayer-video',
                        message: {
                            command: 'toggleSubtitleTrackInList',
                            track: track,
                        },
                        src: context.registeredVideoSrc,
                    };
                    void browser.runtime.sendMessage(command);
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindOffsetToSubtitle(
                (event, offset) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.subtitleOffsetChanged(offset, { notifyPlayer: true });
                },
                () => context.subtitleController.subtitles.length === 0,
                () => context.currentTimeMs,
                () => context.subtitleController.subtitles,
                () => context.seekableTracks,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindAdjustOffset(
                (event, offset) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.subtitleOffsetChanged(offset, { notifyPlayer: true });
                },
                () => context.subtitleController.subtitles.length === 0,
                () => context.subtitleController.subtitles,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindResetOffet(
                (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    context.subtitleOffsetChanged(0, { notifyPlayer: true });
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindAdjustPlaybackRate(
                (event, increase) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    context.adjustPlaybackRate(increase ? context.speedChangeStep : -context.speedChangeStep);
                },
                () => !context.synced,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindAdjustSubtitlePositionOffset(
                (event, increase) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    const currentOffset = context.subtitleController.bottomSubtitlePositionOffset;
                    const newOffset = currentOffset + (increase ? 20 : -20);

                    context.settings
                        .set({ subtitlePositionOffset: newOffset })
                        .then(() => {
                            const settingsUpdatedCommand: VideoToExtensionCommand<SettingsUpdatedMessage> = {
                                sender: 'asbplayer-video',
                                message: {
                                    command: 'settings-updated',
                                },
                                src: context.registeredVideoSrc,
                            };
                            void browser.runtime.sendMessage(settingsUpdatedCommand);
                        })
                        .catch((error) => asbError('key-bindings', error));
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );

        this._unbindHandlers.push(
            this._keyBinder.bindAdjustTopSubtitlePositionOffset(
                (event, increase) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    const currentOffset = context.subtitleController.topSubtitlePositionOffset;

                    const newOffset = currentOffset + (increase ? 20 : -20);

                    context.settings
                        .set({ topSubtitlePositionOffset: newOffset })
                        .then(() => {
                            const settingsUpdatedCommand: VideoToExtensionCommand<SettingsUpdatedMessage> = {
                                sender: 'asbplayer-video',
                                message: {
                                    command: 'settings-updated',
                                },
                                src: context.registeredVideoSrc,
                            };
                            void browser.runtime.sendMessage(settingsUpdatedCommand);
                        })
                        .catch((error) => asbError('key-bindings', error));
                },
                () => context.subtitleController.subtitles.length === 0,
                true
            )
        );
    }

    unbind() {
        for (const unbind of this._unbindHandlers) unbind();
        this._unbindHandlers.length = 0;
    }
}
