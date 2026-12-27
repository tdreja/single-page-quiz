import { Game, GamePage, RoundState } from '../../model/game/game';
import { Team } from '../../model/game/team';
import { QuestionType } from '../../model/quiz/question';
import { RequestAttemptEvent } from '../../events/round-events';

export interface Buzzer {
    index: number,
    id: string,
    team?: Team,
    pressed: boolean,
}

type Pad = Pick<Gamepad, 'index' | 'id' | 'connected'> & {
    buttons: readonly Pick<GamepadButton, 'pressed'>[],
};

// Match sparse slots by index and device. Keep identifiers out of labels and saved game data.
export function sampleGamepads(pads: readonly (Pad | null)[], previous: Buzzer[], game: Game, ready: Set<number>, setup: boolean) {
    const round = game.round;
    // The moderator can select a team during preview, but controllers must wait for activation.
    const canBuzz = !setup && game.page === GamePage.GAME_ACTIVE && round?.state === RoundState.BUZZER_ACTIVE
      && (round.question.questionType === QuestionType.TEXT_MULTIPLE_CHOICE || round.question.questionType === QuestionType.ESTIMATE);
    const buzzers: Buzzer[] = [];
    let attempt: RequestAttemptEvent | undefined;
    for (const pad of pads) {
        if (!pad?.connected) {
            continue;
        }
        const { index, id } = pad;
        const old = previous.find((b) => b.index === index && b.id === id);
        const team = old?.team && game.teams.get(old.team.color) === old.team ? old.team : undefined;
        const pressed = pad.buttons.some((button) => button.pressed);
        if (canBuzz && team && pressed && ready.has(index) && !attempt && !round.teamsAlreadyAttempted.has(team.color)) {
            attempt = new RequestAttemptEvent(team.color);
        }
        // All buttons form one buzzer. Even a simultaneous runner-up has to release it.
        if (canBuzz && team && !pressed) {
            ready.add(index);
        } else {
            ready.delete(index);
        }
        // Only setup needs button feedback. Avoid re-rendering on every frame.
        if (old && old.team === team && old.pressed === (setup && pressed)) {
            buzzers.push(old);
        } else {
            buzzers.push({ index, id, team, pressed: setup && pressed });
        }
    }
    // A pad can disappear from the snapshot before its disconnect event arrives.
    for (const index of ready) {
        if (!buzzers.some((b) => b.index === index)) {
            ready.delete(index);
        }
    }
    return { buzzers, attempt };
}
