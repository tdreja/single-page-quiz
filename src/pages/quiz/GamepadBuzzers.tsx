import React, { useContext, useEffect, useEffectEvent, useState } from 'react';
import { GameContext, GameEventContext } from '../../components/common/GameContext';
import { DialogContext } from '../../components/mode/DialogContext';
import { I18N } from '../../i18n/I18N';
import { sortTeamsByColor, TeamColor } from '../../model/game/team';
import { Buzzer, sampleGamepads } from './Gamepads';

export function useGamepadBuzzers() {
    const game = useContext(GameContext);
    const onGameEvent = useContext(GameEventContext);
    const { dialog } = useContext(DialogContext);
    const [open, setOpen] = useState(false);
    const [unavailable, setUnavailable] = useState(false);
    const [buzzers, setBuzzers] = useState<Buzzer[]>([]);
    const polling = !unavailable && (open || buzzers.some((b) => b.team));

    // Read the latest assignments without restarting the loop when another pad comes or goes.
    const sample = useEffectEvent((pads: (Gamepad | null)[], ready: Set<number>) => {
        const { buzzers: next, attempt } = sampleGamepads(pads, buzzers, game, ready, open);
        if (next.length !== buzzers.length || next.some((b, i) => b !== buzzers[i])) {
            setBuzzers(next);
        }
        if (attempt) {
            onGameEvent(attempt);
        }
    });

    useEffect(() => {
        if (!polling) {
            return;
        }
        // Require a neutral sample on entry, after setup and when focus returns.
        const ready = new Set<number>();
        const reset = () => ready.clear();
        const disconnect = ({ gamepad }: GamepadEvent) => {
            ready.delete(gamepad.index);
            setBuzzers((old) => old.filter((b) => b.index !== gamepad.index));
        };
        let frame: number;
        const poll = () => {
            frame = requestAnimationFrame(poll);
            const active = document.activeElement;
            const editing = active?.matches('input, textarea, select') || (active instanceof HTMLElement && active.isContentEditable);
            if (document.hidden || !document.hasFocus() || dialog || (!open && editing)) {
                reset();
                return;
            }
            let pads: (Gamepad | null)[];
            try {
                pads = navigator.getGamepads();
            } catch {
                // The API may be absent or blocked by browser policy.
                cancelAnimationFrame(frame);
                setUnavailable(true);
                setBuzzers([]);
                return;
            }
            sample(pads, ready);
        };
        window.addEventListener('gamepaddisconnected', disconnect);
        window.addEventListener('blur', reset);
        document.addEventListener('visibilitychange', reset);
        frame = requestAnimationFrame(poll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('gamepaddisconnected', disconnect);
            window.removeEventListener('blur', reset);
            document.removeEventListener('visibilitychange', reset);
        };
    }, [polling, open, dialog, game.page, game.round, game.round?.state, game.round?.question]);

    function toggle(value: boolean) {
        setOpen(value);
        setUnavailable(false);
    }

    function assign(buzzer: Buzzer, color: TeamColor | '') {
        const team = color ? game.teams.get(color) : undefined;
        setBuzzers((old) => old.map((b) => b === buzzer ? { ...b, team } : b));
    }

    const teams = Array.from(game.teams.values()).sort(sortTeamsByColor);
    return { open, toggle, unavailable, buzzers, assign, teams };
}

export const GamepadBuzzers = () => {
    const i18n = useContext(I18N);
    const labels = i18n.quiz;
    const { open, toggle, unavailable, buzzers, assign, teams } = useGamepadBuzzers();
    const gamepadName = (index: number) => `${labels.gamepad} ${index + 1}`;
    return (
        <details className="mb-3" onToggle={(event) => toggle(event.currentTarget.open)}>
            <summary className="fw-bold">
                {labels.gamepadBuzzers}
                {!open && buzzers.map(({ index, team }) => team && (
                    <span key={index} className="badge text-bg-light ms-2">
                        {`${gamepadName(index)} → ${i18n.teams[team.color]}`}
                    </span>
                ))}
            </summary>
            <div className="card mt-2">
                <div className="card-body">
                    {unavailable ? labels.gamepadsUnavailable : labels.gamepadHelp}
                    <div className="d-flex flex-wrap gap-3">
                        {buzzers.map((buzzer) => (
                            <label key={buzzer.index} className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                <span
                                    className={`badge ${buzzer.pressed ? 'text-bg-success' : 'text-bg-secondary'}`}
                                    style={{ minWidth: '8.5em' }}
                                    role="status"
                                    aria-live="polite"
                                    aria-atomic="true"
                                >
                                    {gamepadName(buzzer.index)}
                                    {' '}
                                    <span className="d-block mt-1">{buzzer.pressed ? labels.gamepadHeld : labels.gamepadReleased}</span>
                                </span>
                                <select
                                    className="form-select w-auto"
                                    aria-label={gamepadName(buzzer.index)}
                                    value={buzzer.team?.color || ''}
                                    onChange={(event) => assign(buzzer, event.target.value as TeamColor | '')}
                                >
                                    <option value="">{labels.unassigned}</option>
                                    {teams.map((team) => (
                                        <option
                                            key={team.color}
                                            value={team.color}
                                            disabled={buzzers.some((b) => b !== buzzer && b.team === team)}
                                        >
                                            {i18n.teams[team.color]}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ))}
                    </div>
                </div>
            </div>
        </details>
    );
};
