import { expect, test } from 'vitest';
import { newTestSetup, questionPoints, sectionId } from '../../events/data.test';
import { ActivateBuzzerEvent, RequestAttemptEvent, ResetRoundEvent, SkipAttemptEvent, StartRoundEvent } from '../../events/round-events';
import { GamePage, RoundState } from '../../model/game/game';
import { TeamColor } from '../../model/game/team';
import { ActionQuestion } from '../../model/quiz/action-question';
import { sampleGamepads } from './Gamepads';

function setup() {
    const game = newTestSetup();
    const ready = new Set<number>();
    const pad = (index: number) => ({ index, id: 'test', connected: true, buttons: [{ pressed: false }, { pressed: false }] });
    const red = pad(0);
    const blue = pad(3);
    const pads = [red, null, null, blue];
    let buzzers = sampleGamepads(pads, [], game, ready, true).buzzers;
    buzzers[0].team = game.teams.get(TeamColor.RED);
    buzzers[1].team = game.teams.get(TeamColor.BLUE);

    function frame(redDown = false, blueDown = false, open = false) {
        red.buttons[0].pressed = redDown;
        blue.buttons[1].pressed = blueDown;
        const next = sampleGamepads(pads, buzzers, game, ready, open);
        buzzers = next.buzzers;
        return next.attempt;
    }
    const start = (points = questionPoints) => new StartRoundEvent(sectionId, points).updateGame(game);
    return { game, red, blue, pads, frame, start };
}

test('a preview press must be released after the moderator activates the buzzer', () => {
    const { game, frame, start } = setup();
    start();
    frame();
    expect(frame(false, true)).toBeUndefined();
    expect(game.round?.state).toBe(RoundState.SHOW_QUESTION);
    new ActivateBuzzerEvent().updateGame(game);
    expect(frame(false, true)).toBeUndefined();
    expect(game.round?.teamsAlreadyAttempted.size).toBe(0);
    expect(frame()).toBeUndefined();
    frame(false, true)?.updateGame(game);
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.BLUE]));
    expect(game.round?.state).toBe(RoundState.TEAM_CAN_ATTEMPT);
});

test('the moderator can still select a team during preview', () => {
    const { game, start } = setup();
    start();
    new RequestAttemptEvent(TeamColor.RED).updateGame(game);
    expect(game.round?.state).toBe(RoundState.TEAM_CAN_ATTEMPT);
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.RED]));
});

test('require a release after setup, on entry and between rounds', () => {
    const { game, frame, start } = setup();
    expect(frame(false, true)).toBeUndefined();
    start();
    new ActivateBuzzerEvent().updateGame(game);
    expect(frame(false, true)).toBeUndefined();
    frame();
    expect(frame(false, true, true)).toBeUndefined();
    expect(frame(false, true)).toBeUndefined();
    frame();
    frame(false, true)?.updateGame(game);
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.BLUE]));
    expect(game.round?.state).toBe(RoundState.TEAM_CAN_ATTEMPT);
    expect(frame(false, true)).toBeUndefined();
    new ResetRoundEvent().updateGame(game);
    start(200);
    new ActivateBuzzerEvent().updateGame(game);
    expect(frame(false, true)).toBeUndefined();
    frame();
    frame(false, true)?.updateGame(game);
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.BLUE]));
});

test('only the first eligible press wins, and other presses are consumed', () => {
    const { game, frame, start } = setup();
    start();
    new ActivateBuzzerEvent().updateGame(game);
    frame();
    frame(true, true)?.updateGame(game);
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.RED]));
    new SkipAttemptEvent().updateGame(game);
    expect(game.round?.state).toBe(RoundState.SHOW_QUESTION);
    expect(frame(true, true)).toBeUndefined();
    frame();
    expect(frame(false, true)).toBeUndefined();
    new ActivateBuzzerEvent().updateGame(game);
    expect(frame(false, true)).toBeUndefined();
    frame();
    frame(true, true)?.updateGame(game);
    expect(game.round?.attemptingTeams).toEqual(new Set([TeamColor.BLUE]));
    expect(game.round?.teamsAlreadyAttempted.size).toBe(2);
});

test('a missing or replaced pad loses its team without renumbering other pads', () => {
    const { game, red, blue, pads, frame, start } = setup();
    start();
    new ActivateBuzzerEvent().updateGame(game);
    frame();
    pads[0] = null;
    frame();
    pads[0] = red;
    frame();
    expect(frame(true)).toBeUndefined();
    expect(frame(false, true)).toBeDefined();
    frame();
    blue.id = 'replacement';
    expect(frame(false, true)).toBeUndefined();
    expect(game.teams.get(TeamColor.BLUE)?.gamepad).toBeUndefined();
});

test('action questions, results, editing and removed teams cannot take attempts', () => {
    const { game, frame, start } = setup();
    const check = () => {
        frame();
        expect(frame(true)).toBeUndefined();
    };
    game.columns.get(sectionId)?.questions.set(300, new ActionQuestion(sectionId, 300, 'Draw a circle'));
    start(300);
    new ActivateBuzzerEvent().updateGame(game);
    check();
    start();
    new ActivateBuzzerEvent().updateGame(game);
    game.page = GamePage.EDIT_QUIZ;
    check();
    game.page = GamePage.GAME_ACTIVE;
    game.round!.state = RoundState.SHOW_RESULTS;
    check();
    game.round!.state = RoundState.BUZZER_ACTIVE;
    game.teams.delete(TeamColor.RED);
    check();
});
