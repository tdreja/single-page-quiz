import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { GameContext } from '../../components/common/GameContext';
import { newTestSetup, questionPoints, sectionId } from '../../events/data.test';
import { RequestAttemptEvent, StartRoundEvent } from '../../events/round-events';
import { I18N } from '../../i18n/I18N';
import { i18n_en } from '../../i18n/I18N_en';
import { TeamColor } from '../../model/game/team';
import { QuizModerationPage } from './QuizModerationPage';
import { QuizParticipantsPage } from './QuizParticipantsPage';

test('only the moderator sets up buzzers and both screens name the answering team', () => {
    const game = new StartRoundEvent(sectionId, questionPoints).updateGame(newTestSetup()).updatedGame;
    const render = (page: React.ReactElement) => renderToStaticMarkup(
        <GameContext.Provider value={game}>
            <I18N.Provider value={i18n_en}>{page}</I18N.Provider>
        </GameContext.Provider>,
    );
    expect(render(<QuizParticipantsPage />)).not.toContain('Gamepad');
    expect(render(<QuizModerationPage shared={false} />)).toContain('Gamepad');
    expect(render(<QuizModerationPage shared={true} />)).toContain('Gamepad');

    new RequestAttemptEvent(TeamColor.BLUE).updateGame(game);
    expect(render(<QuizModerationPage shared={true} />)).toContain(i18n_en.teams.BLUE);
    expect(render(<QuizParticipantsPage />)).toContain(i18n_en.teams.BLUE);
});
