import { createContext } from 'react';
import { GamePage } from '../model/game/game';
import { TeamColor } from '../model/game/team';
import { i18n_de } from './I18N_de';
import { i18n_en } from './I18N_en';
import { Emoji } from '../model/game/player';
import { QuestionType } from '../model/quiz/question';
import { EditorProblemType } from '../model/quiz/editor';

/**
 * Overall API with all translations used by the application
 **/
export interface Labels {
    teams: TeamLabels,
    dialog: DialogLabels,
    emojis: EmojiLabels,
    game: GameLabels,
    importer: QuizImportLabels,
    question: QuestionLabels,
    questionTypes: QuestionTypeLabels,
    quiz: QuizLabels,
    playerEditor: PlayerEditor,
    teamEditor: TeamEditor,
    settings: Settings,
    quizEditor: QuizEditorLabels,
    numberFormat: Intl.NumberFormat,
}

/**
 * Labels for all game states.
 */
export type GameLabels = {
    [state in GamePage]: string;
};

/**
 * Labels for team colors.
 */
export type TeamLabels = {
    [color in TeamColor]: string;
};

/**
 * Labels for emojis used in the game.
 */
export type EmojiLabels = {
    [emoji in Emoji]: string;
};

/**
 * Labels for question types.
 * Maps each QuestionType to a human-readable string.
*/
export type QuestionTypeLabels = {
    [type in QuestionType]: string;
};

/**
 * Labels used in the player editor page
 */
export interface PlayerEditor {
    dialogResetAllTitle: string,
    dialogResetAllMessage: string,
    dialogDeleteAllTitle: string,
    dialogDeleteAllMessage: string,
    dialogDeleteSingleTitle: string,
    dialogDeleteSingleMessage: string,
    labelAdd: string,
    labelName: string,
    labelPoints: string,
    labelEmoji: string,
    labelActions: string,
    labelTeam: string,
    labelResetAll: string,
    labelRemoveAll: string,
    tooltipReRollEmoji: string,
    tooltipRename: string,
    tooltipResetAll: string,
    tooltipRemove: string,
    tooltipRemoveAll: string,
    tooltipPoints: string,
    tooltipAdd: string,
    tooltipSwitchTeam: string,
    noTeam: string,
}

/**
 * Labels used in the team editor page
 */
export interface TeamEditor {
    dialogRemoveAllTitle: string,
    dialogRemoveAllMessage: string,
    dialogRemoveSingleTitle: string,
    dialogRemoveSingleMessage: string,
    labelActions: string,
    labelPoints: string,
    labelSwitchColor: string,
    labelShuffle: string,
    labelClear: string,
    tooltipClear: string,
    tooltipRemove: string,
    tooltipPoints: string,
    tooltipAdd: string,
    tooltipSwitchColor: string,
    tooltipShuffle: string,
}

/**
 * Labels for the top settings bar.
 */
export interface Settings {
    tooltipModeShared: string,
    labelModeShared: string,
    tooltipModeModeration: string,
    labelModeModeration: string,
    tooltipModeParticipants: string,
    labelModeParticipants: string,
    tooltipActionParticipants: string,
    tooltipActionModeration: string,
    appTitle: string,
    appSubtitle: string,
}

/**
 * Labels used in the question page.
 */
export interface QuestionLabels {
    stateShowQuestion: string,
    stateShowQuestionNoBuzzer: string,
    stateBuzzerEnabled: string,
    stateTeamCanAttempt: string,
    stateQuestionComplete: string,
    actionActivateBuzzer: string,
    actionSkipAttempt: string,
    actionSkipQuestion: string,
    actionCloseQuestion: string,
    actionCompleteQuestion: string,
    actionResetRound: string,
    actionSubmitEstimate: string,
    actionResetEstimate: string,
    headlineStatus: string,
    headlineCompleteActions: string,
    headlineCompletionPercent: string,
    headlineEstimateAnswer: string,
    headlineTeamEstimate: string,
    headlineTimer: string,
    headlineNextAttempt: string,
    headlineCurrentAttempt: string,
    headlineResetRound: string,
    noWinners: string,
    teamsWon: string,
}

/**
 * Labels used in the quiz overview page.
*/
export interface QuizLabels {
    gamepadBuzzers: string,
    gamepadHelp: string,
    gamepad: string,
    gamepadHeld: string,
    gamepadReleased: string,
    unassigned: string,
    gamepadsUnavailable: string,
    nextSelectingTeam: string,
    columns: string,
    nextTeamHeader: string,
    gameOverHeader: string,
    gameOverWinner: string,
    gameOverNoWinner: string,
}

/**
 * Labels for the quiz importer page.
 */
export interface QuizImportLabels {
    dialogImportTitle: string,
    dialogImportQuizMessage: string,
    dialogImportPlayersMessage: string,
    dialogImportTeamsMessage: string,
    actionCancel: string,
    actionApply: string,
    formHeader: string,
    noFileUploadedHeader: string,
    quizUploadedHeader: string,
    playersUploadedHeader: string,
    teamsUploadedHeader: string,
    noNewQuizUploaded: string,
    waitingForImport: string,
    labelExportShuffled: string,
}

export interface DialogLabels {
    actionYes: string,
    actionNo: string,
}

export interface QuizEditorLabels {
    waitingOnEditor: string,
    editorCannotBeShared: string,
    labelQuizName: string,
    labelColumnName: string,
    labelPoints: string,
    labelQuestionType: string,
    labelQuestionText: string,
    labelChoices: string,
    labelCorrect: string,
    labelEstimateTarget: string,
    labelEstimateUnit: string,
    labelEstimatePreview: string,
    labelUnsavedChanges: string,
    labelImageUploading: string,
    labelShuffleChoices: string,
    labelAllSaved: string,
    labelNewColumn: string,
    actionSaveAndStart: string,
    actionUndo: string,
    actionRestore: string,
    actionBack: string,
    actionApplyAndBack: string,
    actionAddColumn: string,
    actionAddRow: string,
    actionAddQuestion: string,
    actionAddChoice: string,
    tooltipMoveLeft: string,
    tooltipMoveRight: string,
    tooltipMoveUp: string,
    tooltipMoveDown: string,
    tooltipRemoveColumn: string,
    tooltipRemoveRow: string,
    tooltipRemoveQuestion: string,
    tooltipRemoveChoice: string,
    tooltipToggleCorrect: string,
    tooltipEditQuestion: string,
    tooltipBold: string,
    tooltipItalic: string,
    tooltipStrikethrough: string,
    tooltipHeading: string,
    tooltipBulletList: string,
    tooltipOrderedList: string,
    tooltipQuote: string,
    tooltipCode: string,
    tooltipImage: string,
    hintActionQuestion: string,
    hintEstimateQuestion: string,
    hintEmptyQuiz: string,
    dialogSaveAndStartTitle: string,
    dialogSaveAndStartResetMessage: string,
    dialogRestoreTitle: string,
    dialogRestoreMessage: string,
    problemsHeader: string,
    problems: EditorProblemLabels,
}

/**
 * Labels for problems found by the editor validation.
 */
export type EditorProblemLabels = {
    [type in EditorProblemType]: string;
};

/**
 * Fetches the appropriate labels based on the user's language settings.
 * Defaults to English if no specific language is detected.
 */
export function i18n(): Labels {
    const language = window.navigator.language;
    if (language && language.startsWith('de')) {
        return i18n_de;
    }
    return i18n_en;
}

export const I18N = createContext<Labels>(i18n_de);
