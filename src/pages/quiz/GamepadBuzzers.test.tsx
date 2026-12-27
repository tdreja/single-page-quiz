import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, onTestFinished, test, vi } from 'vitest';
import { GameContext, GameEventContext } from '../../components/common/GameContext';
import { Dialog, DialogContext } from '../../components/mode/DialogContext';
import { newTestSetup, questionPoints, sectionId } from '../../events/data.test';
import { ActivateBuzzerEvent, StartRoundEvent } from '../../events/round-events';
import { TeamColor } from '../../model/game/team';
import { useGamepadBuzzers } from './GamepadBuzzers';

function setup() {
    const game = newTestSetup();
    new StartRoundEvent(sectionId, questionPoints).updateGame(game);
    new ActivateBuzzerEvent().updateGame(game);
    const pad = (index: number) => ({ index, id: 'test', connected: true, buttons: [{ pressed: false }] });
    const blue = pad(3);
    const pads = [pad(0), null, null, blue];

    // Mount the real hook without rendering any DOM nodes in the Node test environment.
    const doc = Object.assign(new EventTarget(), { hasFocus: () => true });
    const container = Object.assign(new EventTarget(), { nodeType: 11, ownerDocument: doc });
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('document', doc);
    vi.stubGlobal('window', Object.assign(new EventTarget(), { document: doc, HTMLIFrameElement: class {} }));
    vi.stubGlobal('HTMLElement', class {});
    vi.stubGlobal('navigator', { getGamepads: () => pads });
    let poll: (() => void) | undefined;
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
        poll = fn;
        return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {
        poll = undefined;
    });
    const frame = () => act(() => poll!());
    let controls: ReturnType<typeof useGamepadBuzzers>;
    function Harness() {
        controls = useGamepadBuzzers();
        return null;
    }
    const root = createRoot(container as unknown as DocumentFragment);
    onTestFinished(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
        expect(poll).toBeUndefined();
    });
    const render = (dialog?: Dialog) => act(() => root.render(
        <GameContext.Provider value={game}>
            <GameEventContext.Provider value={(event) => event.updateGame(game)}>
                <DialogContext.Provider value={{ dialog, setDialog: vi.fn() }}>
                    <Harness />
                </DialogContext.Provider>
            </GameEventContext.Provider>
        </GameContext.Provider>,
    ));
    render();
    act(() => controls.toggle(true));
    frame();
    act(() => {
        controls.assign(controls.buzzers[0], TeamColor.RED);
        controls.assign(controls.buzzers[1], TeamColor.BLUE);
        controls.toggle(false);
    });
    frame();
    return { game, pad, pads, blue, frame, render };
}

test.each(['attach', 'remove', 'disconnect'])('a ready team can press on the first frame after %s', (change) => {
    const { game, pad, pads, blue, frame } = setup();
    if (change === 'disconnect') {
        const event = Object.assign(new Event('gamepaddisconnected'), { gamepad: pads[0] });
        pads[0] = null;
        act(() => {
            window.dispatchEvent(event);
        });
    } else {
        if (change === 'attach') {
            pads[1] = pad(1);
        } else {
            pads[0] = null;
        }
        frame();
    }
    blue.buttons[0].pressed = true;
    frame();
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.BLUE]));
});

test.each(['blur', 'visibilitychange', 'dialog', 'new round'])('require neutral after %s even between polls', (change) => {
    const { game, blue, frame, render } = setup();
    blue.buttons[0].pressed = true;
    if (change === 'dialog') {
        render({ title: 'Confirm', message: '', onYesClick: vi.fn(), onNoClick: vi.fn(), onCloseClick: vi.fn() });
        render();
    } else if (change === 'new round') {
        new StartRoundEvent(sectionId, 200).updateGame(game);
        new ActivateBuzzerEvent().updateGame(game);
        render();
    } else {
        const target = change === 'blur' ? window : document;
        target.dispatchEvent(new Event(change));
    }
    frame();
    expect(game.round?.attemptingTeams.size).toBe(0);
    blue.buttons[0].pressed = false;
    frame();
    blue.buttons[0].pressed = true;
    frame();
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.BLUE]));
});
