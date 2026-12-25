import type { SubtitleModel } from '@project/common/src/model';
import hotkeys from 'hotkeys-js';
import type { KeyBindSet, SeekableTracks, TokenStatus } from '@project/common/settings';
import { isTrackSeekable, keyBindKeys, playbackToggleKeys, subtitleNavigationKeys } from '@project/common/settings';
import { bindSingleKeyShortcut, supportsPlaybackShortcut } from '@project/common/key-binder/single-key-shortcut';

export function adjacentSubtitle(
    forward: boolean,
    time: number,
    subtitles: SubtitleModel[],
    seekableTracks: SeekableTracks
) {
    let adjacent: SubtitleModel | null = null;
    let minDiff = Number.MAX_SAFE_INTEGER;

    // Scan backwards for previous cues so ties keep the last matching subtitle.
    for (let i = 0; i < subtitles.length; ++i) {
        const subtitle = subtitles[forward ? i : subtitles.length - 1 - i];
        if (!isTrackSeekable(seekableTracks, subtitle.track)) continue;

        const diff = forward ? subtitle.start - time : time - subtitle.end;
        if (minDiff <= diff) continue;

        if (forward ? time < subtitle.start : time >= subtitle.end) {
            minDiff = diff;
            adjacent = subtitle;
        }
    }

    return adjacent;
}

export interface KeyBinder {
    bindCopy<T extends SubtitleModel = SubtitleModel>(
        onCopy: (event: KeyboardEvent, subtitle: T) => void,
        disabledGetter: () => boolean,
        subtitleGetter: () => T | undefined,
        capture?: boolean
    ): () => void;
    bindAnkiExport(
        onAnkiExport: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindUpdateLastCard(
        onUpdateLastCard: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindExportCard(
        onExportCard: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindTakeScreenshot(
        onTakeScreenshot: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindSeekToSubtitle(
        onSeekToSubtitle: (event: KeyboardEvent, subtitle: SubtitleModel) => void,
        disabledGetter: () => boolean,
        timeGetter: () => number,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        seekableTracksGetter: () => SeekableTracks,
        capture?: boolean
    ): () => void;
    bindSeekToBeginningOfCurrentSubtitle(
        onSeekToBeginningOfCurrentSubtitle: (event: KeyboardEvent, subtitle: SubtitleModel) => void,
        disabledGetter: () => boolean,
        timeGetter: () => number,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        seekableTracksGetter: () => SeekableTracks,
        capture?: boolean
    ): () => void;
    bindSeekBackwardOrForward(
        onSeekBackwardOrForward: (event: KeyboardEvent, forward: boolean) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindOffsetToSubtitle(
        onOffsetChange: (event: KeyboardEvent, newOffset: number) => void,
        disabledGetter: () => boolean,
        timeGetter: () => number,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        seekableTracksGetter: () => SeekableTracks,
        capture?: boolean
    ): () => void;
    bindAdjustOffset(
        onOffsetChange: (event: KeyboardEvent, newOffset: number) => void,
        disabledGetter: () => boolean,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        capture?: boolean
    ): () => void;
    bindResetOffet(
        onResetOffset: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindAdjustPlaybackRate(
        onAdjustPlaybackRate: (event: KeyboardEvent, increase: boolean) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleSubtitles(
        onToggleSubtitles: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleSubtitleTrackInVideo(
        onToggleSubtitleTrack: (event: KeyboardEvent, extra: any) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleSubtitleTrackInList(
        onToggleSubtitleTrackInList: (event: KeyboardEvent, extra: any) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindUnblurTrack(
        onUnblurTrack: (event: KeyboardEvent, track: number) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindPlay(
        onPlay: (event: KeyboardEvent) => void,
        disabledGetter: (event: KeyboardEvent) => boolean,
        capture?: boolean
    ): () => void;
    bindAutoPause(
        onAutoPause: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindCondensedPlayback(
        onCondensedPlayback: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindFastForwardPlayback(
        onFastForwardPlayback: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleSidePanel(
        onToggleSidePanel: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleRepeat(
        onToggleRepeat: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindCycleAutoPauseResumeMode(
        onCycleAutoPauseResumeMode: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleSubtitleVisibility(
        onToggleSubtitleVisibility: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleRecording(
        onToggleRecording: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindSelectSubtitleTrack(
        onSelectSubtitleTrack: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindAdjustSubtitlePositionOffset(
        onAdjustSubtitlePositionOffset: (event: KeyboardEvent, increase: boolean) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindAdjustTopSubtitlePositionOffset(
        onAdjustTopSubtitlePositionOffset: (event: KeyboardEvent, increase: boolean) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindMarkHoveredToken(
        onMarkHoveredToken: (event: KeyboardEvent, tokenStatus: TokenStatus) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindToggleHoveredTokenIgnored(
        onToggleHoveredTokenIgnored: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
    bindOpenStatistics(
        onOpenStatistics: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean
    ): () => void;
}

export class DefaultKeyBinder implements KeyBinder {
    private readonly keyBindSet: KeyBindSet;

    constructor(keyBindSet: KeyBindSet) {
        this.keyBindSet = keyBindSet;
    }
    bindCopy<T extends SubtitleModel = SubtitleModel>(
        onCopy: (event: KeyboardEvent, subtitle: T) => void,
        disabledGetter: () => boolean,
        subtitleGetter: () => T | undefined,
        capture = false
    ) {
        const shortcut = this.keyBindSet.copySubtitle.keys;

        return this._bindIfConfigured(shortcut, capture, this.copyHandler(onCopy, disabledGetter, subtitleGetter));
    }

    copyHandler<T extends SubtitleModel>(
        onCopy: (event: KeyboardEvent, subtitle: T) => void,
        disabledGetter: () => boolean,
        subtitleGetter: () => T | undefined
    ) {
        return (event: KeyboardEvent) => {
            if (disabledGetter()) {
                return false;
            }

            const subtitle = subtitleGetter();

            if (!subtitle) {
                return false;
            }

            onCopy(event, subtitle);
            return true;
        };
    }

    bindAnkiExport(onAnkiExport: (event: KeyboardEvent) => void, disabledGetter: () => boolean, capture = false) {
        const shortcut = this.keyBindSet.ankiExport.keys;

        return this._bindIfConfigured(shortcut, capture, this.ankiExportHandler(onAnkiExport, disabledGetter));
    }

    ankiExportHandler(onAnkiExport: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return this._actionHandler(onAnkiExport, disabledGetter);
    }

    bindUpdateLastCard(
        onUpdateLastCard: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.updateLastCard.keys;

        return this._bindIfConfigured(shortcut, capture, this.updateLastCardHandler(onUpdateLastCard, disabledGetter));
    }

    updateLastCardHandler(onUpdateLastCard: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return this._actionHandler(onUpdateLastCard, disabledGetter);
    }

    bindExportCard(onExportCard: (event: KeyboardEvent) => void, disabledGetter: () => boolean, capture = false) {
        const shortcut = this.keyBindSet.exportCard.keys;

        return this._bindIfConfigured(shortcut, capture, this.exportCardHandler(onExportCard, disabledGetter));
    }

    exportCardHandler(onExportCard: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return this._actionHandler(onExportCard, disabledGetter);
    }

    bindTakeScreenshot(
        onTakeScreenshot: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.takeScreenshot.keys;

        return this._bindIfConfigured(shortcut, capture, this.takeScreenshotHandler(onTakeScreenshot, disabledGetter));
    }

    takeScreenshotHandler(onTakeScreenshot: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return this._actionHandler(onTakeScreenshot, disabledGetter);
    }

    bindToggleRecording(
        onToggleRecording: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleRecording.keys;

        return this._bindIfConfigured(shortcut, capture, this.takeScreenshotHandler(onToggleRecording, disabledGetter));
    }

    toggleRecordingHandler(onToggleRecording: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return this._actionHandler(onToggleRecording, disabledGetter);
    }

    bindSelectSubtitleTrack(
        onSelectSubtitleTrack: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.selectSubtitleTrack.keys;

        return this._bindIfConfigured(
            shortcut,
            capture,
            this.selectSubtitleTrackHandler(onSelectSubtitleTrack, disabledGetter)
        );
    }

    selectSubtitleTrackHandler(onSelectSubtitleTrack: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return this._actionHandler(onSelectSubtitleTrack, disabledGetter);
    }

    bindSeekToSubtitle(
        onSeekToSubtitle: (event: KeyboardEvent, subtitle: SubtitleModel) => void,
        disabledGetter: () => boolean,
        timeGetter: () => number,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        seekableTracksGetter: () => SeekableTracks,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, forward: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            const subtitles = subtitlesGetter();

            if (!subtitles || subtitles.length === 0) {
                return false;
            }

            const subtitle = adjacentSubtitle(forward, timeGetter(), subtitles, seekableTracksGetter());

            if (subtitle !== null && subtitle.start >= 0 && subtitle.end >= 0) {
                onSeekToSubtitle(event, subtitle);
                return true;
            }

            return false;
        };
        const previousShortcut = subtitleNavigationKeys(this.keyBindSet, false);
        const nextShortcut = subtitleNavigationKeys(this.keyBindSet, true);
        const previousHandler = (event: KeyboardEvent) => delegate(event, false);
        const nextHandler = (event: KeyboardEvent) => delegate(event, true);

        let unbindPrevious: (() => void) | undefined;
        let unbindNext: (() => void) | undefined;

        if (previousShortcut.length) {
            unbindPrevious = this._bindNavigation(previousShortcut, capture, previousHandler);
        }

        if (nextShortcut.length) {
            unbindNext = this._bindNavigation(nextShortcut, capture, nextHandler);
        }

        return () => {
            unbindPrevious?.();
            unbindNext?.();
        };
    }

    bindSeekToBeginningOfCurrentSubtitle(
        onSeekToBeginningOfCurrentSubtitle: (event: KeyboardEvent, subtitle: SubtitleModel) => void,
        disabledGetter: () => boolean,
        timeGetter: () => number,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        seekableTracksGetter: () => SeekableTracks,
        capture = false
    ) {
        const shortcut = keyBindKeys(this.keyBindSet.seekToBeginningOfCurrentSubtitle);

        if (!shortcut.length) {
            return () => {};
        }

        const handler = (event: KeyboardEvent) => {
            if (disabledGetter()) {
                return false;
            }

            const subtitles = subtitlesGetter();

            if (!subtitles || subtitles.length === 0) {
                return false;
            }

            const subtitle = this._currentOrPreviousSubtitle(timeGetter(), subtitles, seekableTracksGetter());

            if (subtitle !== undefined && subtitle.start >= 0 && subtitle.end >= 0) {
                onSeekToBeginningOfCurrentSubtitle(event, subtitle);
                return true;
            }

            return false;
        };
        return this._bindNavigation(shortcut, capture, handler);
    }

    _currentOrPreviousSubtitle(time: number, subtitles: SubtitleModel[], seekableTracks: SeekableTracks) {
        const now = time;
        let currentSubtitle: SubtitleModel | undefined;
        let previousSubtitle: SubtitleModel | undefined;
        let minDiff = Number.MAX_SAFE_INTEGER;

        for (let i = 0; i < subtitles.length; ++i) {
            const s = subtitles[i];

            if (!isTrackSeekable(seekableTracks, s.track) || s.start < 0 || s.end < 0) {
                continue;
            }

            const diff = now - s.start;

            if (now >= s.start && now < s.end) {
                if (diff < minDiff) {
                    currentSubtitle = s;
                    minDiff = diff;
                }
            } else if (now >= s.end && (!previousSubtitle || s.start > previousSubtitle.start)) {
                previousSubtitle = s;
            }
        }

        return currentSubtitle ? currentSubtitle : previousSubtitle;
    }

    bindSeekBackwardOrForward(
        onSeekBackwardOrForward: (event: KeyboardEvent, forward: boolean) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, forward: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            onSeekBackwardOrForward(event, forward);
            return true;
        };
        const backShortcut = this.keyBindSet.seekBackward.keys;
        const nextShortcut = this.keyBindSet.seekForward.keys;
        return this._bindShortcuts([backShortcut, nextShortcut], capture, (event, index) =>
            delegate(event, index === 1)
        );
    }

    bindOffsetToSubtitle(
        onOffsetChange: (event: KeyboardEvent, newOffset: number) => void,
        disabledGetter: () => boolean,
        timeGetter: () => number,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        seekableTracksGetter: () => SeekableTracks,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, forward: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            const subtitles = subtitlesGetter();

            if (!subtitles || subtitles.length === 0) {
                return false;
            }

            const time = timeGetter();
            const subtitle = adjacentSubtitle(forward, time, subtitles, seekableTracksGetter());

            if (subtitle !== null) {
                const subtitleStart = subtitle.originalStart;
                const newOffset = time - subtitleStart;
                onOffsetChange(event, newOffset);
                return true;
            }

            return false;
        };
        const previousShortcut = this.keyBindSet.adjustOffsetToPreviousSubtitle.keys;
        const nextShortcut = this.keyBindSet.adjustOffsetToNextSubtitle.keys;
        return this._bindShortcuts([previousShortcut, nextShortcut], capture, (event, index) =>
            delegate(event, index === 1)
        );
    }

    bindAdjustOffset(
        onOffsetChange: (event: KeyboardEvent, newOffset: number) => void,
        disabledGetter: () => boolean,
        subtitlesGetter: () => SubtitleModel[] | undefined,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, increase: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            const subtitles = subtitlesGetter();

            if (!subtitles || subtitles.length === 0) {
                return false;
            }

            const currentOffset = subtitles[0].start - subtitles[0].originalStart;
            const newOffset = currentOffset + (increase ? 100 : -100);
            onOffsetChange(event, newOffset);
            return true;
        };

        const decreaseShortcut = this.keyBindSet.decreaseOffset.keys;
        const increaseShortcut = this.keyBindSet.increaseOffset.keys;
        return this._bindShortcuts([decreaseShortcut, increaseShortcut], capture, (event, index) =>
            delegate(event, index === 1)
        );
    }

    bindResetOffet(
        onResetOffset: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture?: boolean | undefined
    ) {
        const shortcut = this.keyBindSet.resetOffset.keys;

        return this._bindIfConfigured(shortcut, capture ?? false, this._actionHandler(onResetOffset, disabledGetter));
    }

    bindAdjustPlaybackRate(
        onAdjustPlaybackRate: (event: KeyboardEvent, increase: boolean) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, increase: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            onAdjustPlaybackRate(event, increase);
            return true;
        };
        const increaseShortcut = this.keyBindSet.increasePlaybackRate.keys;
        const decreaseShortcut = this.keyBindSet.decreasePlaybackRate.keys;
        return this._bindShortcuts([decreaseShortcut, increaseShortcut], capture, (event, index) =>
            delegate(event, index === 1)
        );
    }

    bindAdjustSubtitlePositionOffset(
        onAdjustSubtitlePositionOffset: (event: KeyboardEvent, increase: boolean) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, increase: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            onAdjustSubtitlePositionOffset(event, increase);
            return true;
        };

        const increaseShortcut = this.keyBindSet.moveBottomSubtitlesUp.keys;
        const decreaseShortcut = this.keyBindSet.moveBottomSubtitlesDown.keys;

        return this._bindShortcuts([decreaseShortcut, increaseShortcut], capture, (event, index) =>
            delegate(event, index === 1)
        );
    }

    bindAdjustTopSubtitlePositionOffset(
        onAdjustTopSubtitlePositionOffset: (event: KeyboardEvent, increase: boolean) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const delegate = (event: KeyboardEvent, increase: boolean) => {
            if (disabledGetter()) {
                return false;
            }

            onAdjustTopSubtitlePositionOffset(event, increase);
            return true;
        };

        const increaseShortcut = this.keyBindSet.moveTopSubtitlesDown.keys;
        const decreaseShortcut = this.keyBindSet.moveTopSubtitlesUp.keys;

        return this._bindShortcuts([decreaseShortcut, increaseShortcut], capture, (event, index) =>
            delegate(event, index === 1)
        );
    }

    bindToggleSubtitles(
        onToggleSubtitles: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleSubtitles.keys;

        return this._bindIfConfigured(shortcut, capture, this._actionHandler(onToggleSubtitles, disabledGetter));
    }

    bindToggleSubtitleTrackInVideo(
        onToggleSubtitleTrack: (event: KeyboardEvent, extra: any) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcuts = [
            this.keyBindSet.toggleVideoSubtitleTrack1.keys,
            this.keyBindSet.toggleVideoSubtitleTrack2.keys,
            this.keyBindSet.toggleVideoSubtitleTrack3.keys,
        ].filter((s) => s);

        const delegate = (event: KeyboardEvent, track: number) => {
            if (disabledGetter()) {
                return false;
            }

            onToggleSubtitleTrack(event, track);
            return true;
        };
        return this._bindShortcuts(shortcuts, capture, delegate);
    }

    bindToggleSubtitleTrackInList(
        onToggleSubtitleTrackInList: (event: KeyboardEvent, extra: any) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcuts = [
            this.keyBindSet.toggleAsbplayerSubtitleTrack1.keys,
            this.keyBindSet.toggleAsbplayerSubtitleTrack2.keys,
            this.keyBindSet.toggleAsbplayerSubtitleTrack3.keys,
        ].filter((s) => s);

        const delegate = (event: KeyboardEvent, track: number) => {
            if (disabledGetter()) {
                return false;
            }

            onToggleSubtitleTrackInList(event, track);
            return true;
        };

        return this._bindShortcuts(shortcuts, capture, delegate);
    }

    bindUnblurTrack(
        onUnblurTrack: (event: KeyboardEvent, track: number) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcuts = [
            this.keyBindSet.unblurAsbplayerTrack1.keys,
            this.keyBindSet.unblurAsbplayerTrack2.keys,
            this.keyBindSet.unblurAsbplayerTrack3.keys,
        ].filter((s) => s);

        const delegate = (event: KeyboardEvent, track: number) => {
            if (disabledGetter()) {
                return false;
            }

            onUnblurTrack(event, track);
            return true;
        };
        return this._bindShortcuts(shortcuts, capture, delegate);
    }

    bindPlay(
        onPlay: (event: KeyboardEvent) => void,
        disabledGetter: (event: KeyboardEvent) => boolean,
        capture = false
    ) {
        const shortcut = playbackToggleKeys(this.keyBindSet);

        if (!shortcut.length) {
            return () => {};
        }

        const handler = (event: KeyboardEvent) => {
            if (disabledGetter(event)) {
                return false;
            }

            // Holding a controller button must not alternate pause/play repeatedly.
            if (event.repeat) {
                event.preventDefault();
                event.stopImmediatePropagation();
                return true;
            }
            onPlay(event);
            return true;
        };

        return this._bindNavigation(shortcut, capture, handler);
    }

    bindAutoPause(onAutoPause: (event: KeyboardEvent) => void, disabledGetter: () => boolean, capture = false) {
        const shortcut = this.keyBindSet.toggleAutoPause.keys;

        return this._bindIfConfigured(shortcut, capture, this._actionHandler(onAutoPause, disabledGetter));
    }

    bindCondensedPlayback(
        onCondensedPlayback: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleCondensedPlayback.keys;

        return this._bindIfConfigured(shortcut, capture, this._actionHandler(onCondensedPlayback, disabledGetter));
    }

    bindFastForwardPlayback(
        onFastForwardPlayback: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleFastForwardPlayback.keys;

        return this._bindIfConfigured(shortcut, capture, this._actionHandler(onFastForwardPlayback, disabledGetter));
    }

    bindToggleSidePanel(
        onToggleSidePanel: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleSidePanel.keys;

        return this._bindIfConfigured(shortcut, capture, this._actionHandler(onToggleSidePanel, disabledGetter));
    }

    bindToggleRepeat(onToggleRepeat: (event: KeyboardEvent) => void, disabledGetter: () => boolean, capture = false) {
        const shortcut = this.keyBindSet.toggleRepeat.keys;

        const handler = this._actionHandler(onToggleRepeat, disabledGetter);

        return this._bind(shortcut, capture, handler);
    }

    bindCycleAutoPauseResumeMode(
        onCycleAutoPauseResumeMode: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.cycleAutoPauseResumeMode.keys;

        const handler = this._actionHandler(onCycleAutoPauseResumeMode, disabledGetter);

        return this._bind(shortcut, capture, handler);
    }

    bindToggleSubtitleVisibility(
        onToggleSubtitleVisibility: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleSubtitleVisibility.keys;

        const handler = this._actionHandler(onToggleSubtitleVisibility, disabledGetter);

        return this._bind(shortcut, capture, handler);
    }

    bindMarkHoveredToken(
        onMarkHoveredToken: (event: KeyboardEvent, tokenStatus: TokenStatus) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcuts = [
            this.keyBindSet.markHoveredToken0.keys,
            this.keyBindSet.markHoveredToken1.keys,
            this.keyBindSet.markHoveredToken2.keys,
            this.keyBindSet.markHoveredToken3.keys,
            this.keyBindSet.markHoveredToken4.keys,
            this.keyBindSet.markHoveredToken5.keys,
        ];

        const delegate = (event: KeyboardEvent, tokenStatus: TokenStatus) => {
            if (disabledGetter()) {
                return false;
            }

            onMarkHoveredToken(event, tokenStatus);
            return true;
        };
        return this._bindShortcuts(shortcuts, capture, delegate);
    }

    bindToggleHoveredTokenIgnored(
        onToggleHoveredTokenIgnored: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.toggleHoveredTokenIgnored.keys;

        return this._bindIfConfigured(
            shortcut,
            capture,
            this._actionHandler(onToggleHoveredTokenIgnored, disabledGetter)
        );
    }

    bindOpenStatistics(
        onOpenStatistics: (event: KeyboardEvent) => void,
        disabledGetter: () => boolean,
        capture = false
    ) {
        const shortcut = this.keyBindSet.openStatistics.keys;

        return this._bindIfConfigured(shortcut, capture, this._actionHandler(onOpenStatistics, disabledGetter));
    }

    private _actionHandler(onAction: (event: KeyboardEvent) => void, disabledGetter: () => boolean) {
        return (event: KeyboardEvent) => {
            if (disabledGetter()) return false;
            onAction(event);
            return true;
        };
    }

    private _bindIfConfigured(shortcut: string, capture: boolean, handler: (event: KeyboardEvent) => boolean) {
        return shortcut ? this._bind(shortcut, capture, handler) : () => {};
    }

    private _bindShortcuts(
        shortcuts: string[],
        capture: boolean,
        handler: (event: KeyboardEvent, index: number) => boolean
    ) {
        const unbind = shortcuts.map((shortcut, index) =>
            this._bindIfConfigured(shortcut, capture, (event) => handler(event, index))
        );
        return () => unbind.forEach((release) => release());
    }

    private _bindNavigation(shortcut: string[], capture: boolean, handler: (event: KeyboardEvent) => boolean) {
        if (capture && supportsPlaybackShortcut(shortcut)) {
            return bindSingleKeyShortcut(shortcut, handler);
        }
        const unbind = shortcut.map((keys) => this._bind(keys, capture, handler));
        return () => unbind.forEach((release) => release());
    }

    private _bind(shortcut: string, capture: boolean, handler: (event: KeyboardEvent) => boolean) {
        let handled: boolean | undefined = undefined;

        const wrappedHandler = (event: KeyboardEvent) => {
            if (event.type === 'keydown') {
                handled = handler(event);
            } else if (event.type === 'keyup') {
                if (handled) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                }

                handled = undefined;
            }
        };

        hotkeys(shortcut, { capture, keydown: true, keyup: true }, wrappedHandler);
        return () => hotkeys.unbind(shortcut, wrappedHandler);
    }
}
