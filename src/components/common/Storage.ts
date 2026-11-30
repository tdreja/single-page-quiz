import { Changes } from '../../events/common-events';
import { Game } from '../../model/game/game';
import {
    exportCurrentRound,
    exportGame,
    importCurrentRound,
    importGame,
    JsonCurrentRound,
    JsonStaticGameData,
    JsonUpdatableGameData,
} from '../../model/game/game_json';
import { exportStaticGameContent, importStaticGameContent } from '../../model/quiz/question_json';
import { idbDelete, idbGet, idbPut } from './IndexedDb';

export function storeGameInStorage(game: Game, updates: Array<Changes>) {
    const writes: Array<Promise<void>> = [];
    if (updates.includes(Changes.QUIZ_CONTENT)) {
        writes.push(storeStaticGameData(exportStaticGameContent(game)));
    }
    if (updates.includes(Changes.GAME_SETUP)) {
        writes.push(storeUpdatableGameData(exportGame(game)));
    }
    if (updates.includes(Changes.CURRENT_ROUND)) {
        writes.push(storeCurrentRound(exportCurrentRound(game)));
    }
    // Fire and forget: A failing write (e.g. quota exceeded) must not break the running game
    Promise.all(writes).catch((e) => console.error('Could not store game in IndexedDB', e));
}

export async function restoreGameFromStorage(original: Game, updates: Array<Changes>): Promise<Game> {
    if (updates.length === 0) {
        return original;
    }
    const [quiz, game, round] = await Promise.all([
        updates.includes(Changes.QUIZ_CONTENT) ? loadStaticGameData() : undefined,
        updates.includes(Changes.GAME_SETUP) ? loadUpdatableGameData() : undefined,
        updates.includes(Changes.CURRENT_ROUND) ? loadCurrentRound() : undefined,
    ]);
    if (updates.includes(Changes.QUIZ_CONTENT)) {
        importStaticGameContent(original, quiz);
    }
    if (updates.includes(Changes.GAME_SETUP)) {
        importGame(original, game);
    }
    if (updates.includes(Changes.CURRENT_ROUND)) {
        importCurrentRound(original, round);
    }
    return { ...original };
}

export function loadStaticGameData(): Promise<JsonStaticGameData | undefined> {
    return idbGet<JsonStaticGameData>(Changes.QUIZ_CONTENT);
}

export function loadUpdatableGameData(): Promise<JsonUpdatableGameData | undefined> {
    return idbGet<JsonUpdatableGameData>(Changes.GAME_SETUP);
}

export function loadCurrentRound(): Promise<JsonCurrentRound | undefined> {
    return idbGet<JsonCurrentRound>(Changes.CURRENT_ROUND);
}

export function storeStaticGameData(data?: JsonStaticGameData | null): Promise<void> {
    return store(Changes.QUIZ_CONTENT, data);
}

export function storeUpdatableGameData(data?: JsonUpdatableGameData | null): Promise<void> {
    return store(Changes.GAME_SETUP, data);
}

export function storeCurrentRound(data?: JsonCurrentRound | null): Promise<void> {
    return store(Changes.CURRENT_ROUND, data);
}

function store(key: Changes, data?: JsonStaticGameData | JsonUpdatableGameData | JsonCurrentRound | null): Promise<void> {
    if (data) {
        // Normalize to plain JSON, so the stored data has exactly the same shape as the exported/broadcast JSON
        return idbPut(key, JSON.parse(JSON.stringify(data)));
    }
    return idbDelete(key);
}
