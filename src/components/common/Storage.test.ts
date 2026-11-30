import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Changes } from '../../events/common-events';
import { closeDb } from './IndexedDb';
import {
    loadCurrentRound,
    loadStaticGameData,
    loadUpdatableGameData,
    storeCurrentRound,
    storeStaticGameData,
    storeUpdatableGameData,
} from './Storage';
import { JsonCurrentRound, JsonStaticGameData, JsonUpdatableGameData } from '../../model/game/game_json';

function stubLocalStorage(initial: Record<string, string> = {}): Map<string, string> {
    const data = new Map(Object.entries(initial));
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => data.set(key, value),
        removeItem: (key: string) => data.delete(key),
    });
    return data;
}

const quiz = { quizName: 'Test Quiz', columns: [] } as unknown as JsonStaticGameData;
const game = { players: [], teams: [] } as unknown as JsonUpdatableGameData;
const round = { question: 'q1', timerStart: null } as unknown as JsonCurrentRound;

describe('Storage with IndexedDB', () => {
    beforeEach(async () => {
        await closeDb();
        // Fresh, empty database for each test
        vi.stubGlobal('indexedDB', new IDBFactory());
    });

    afterEach(async () => {
        await closeDb();
        vi.unstubAllGlobals();
    });

    test('returns undefined when nothing is stored', async () => {
        stubLocalStorage();
        expect(await loadStaticGameData()).toBeUndefined();
        expect(await loadUpdatableGameData()).toBeUndefined();
        expect(await loadCurrentRound()).toBeUndefined();
    });

    test('stores and loads all parts of the game', async () => {
        stubLocalStorage();
        await storeStaticGameData(quiz);
        await storeUpdatableGameData(game);
        await storeCurrentRound(round);

        expect(await loadStaticGameData()).toEqual(quiz);
        expect(await loadUpdatableGameData()).toEqual(game);
        expect(await loadCurrentRound()).toEqual(round);
    });

    test('deletes data when storing null', async () => {
        stubLocalStorage();
        await storeCurrentRound(round);
        await storeCurrentRound(null);
        expect(await loadCurrentRound()).toBeUndefined();
    });

    test('stores data larger than the localStorage limit', async () => {
        stubLocalStorage();
        const bigQuiz = { quizName: 'x'.repeat(8 * 1024 * 1024), columns: [] } as unknown as JsonStaticGameData;
        await storeStaticGameData(bigQuiz);
        expect((await loadStaticGameData())?.quizName?.length).toBe(8 * 1024 * 1024);
    });

    test('migrates existing data from localStorage', async () => {
        const local = stubLocalStorage({
            [Changes.QUIZ_CONTENT]: JSON.stringify(quiz),
            [Changes.GAME_SETUP]: JSON.stringify(game),
            [Changes.CURRENT_ROUND]: JSON.stringify(round),
            'unrelated-key': 'keep me',
        });

        expect(await loadStaticGameData()).toEqual(quiz);
        expect(await loadUpdatableGameData()).toEqual(game);
        expect(await loadCurrentRound()).toEqual(round);

        expect(local.has(Changes.QUIZ_CONTENT)).toBe(false);
        expect(local.has(Changes.GAME_SETUP)).toBe(false);
        expect(local.has(Changes.CURRENT_ROUND)).toBe(false);
        expect(local.get('unrelated-key')).toBe('keep me');
    });

    test('skips broken localStorage entries during migration', async () => {
        stubLocalStorage({
            [Changes.QUIZ_CONTENT]: '{not json',
            [Changes.GAME_SETUP]: JSON.stringify(game),
        });
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});

        expect(await loadStaticGameData()).toBeUndefined();
        expect(await loadUpdatableGameData()).toEqual(game);
        expect(error).toHaveBeenCalled();
        error.mockRestore();
    });
});
