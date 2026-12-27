import React, { useContext, useEffect, useState } from 'react';
import { GameContext, GameEventContext } from '../../components/common/GameContext';
import { DialogContext } from '../../components/mode/DialogContext';
import { I18N } from '../../i18n/I18N';
import { sortTeamsByColor, TeamColor } from '../../model/game/team';
import { Buzzer, sampleGamepads } from './Gamepads';

export const GamepadBuzzers = () => {
    const game = useContext(GameContext);
    const onGameEvent = useContext(GameEventContext);
    const { dialog } = useContext(DialogContext);
    const i18n = useContext(I18N);
    const labels = i18n.quiz;
    const [open, setOpen] = useState(false);
    const [unavailable, setUnavailable] = useState(false);
    const [buzzers, setBuzzers] = useState<Buzzer[]>([]);

    useEffect(() => {
        if (unavailable || (!open && !buzzers.some((b) => b.team))) {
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
            const { buzzers: next, attempt } = sampleGamepads(pads, buzzers, game, ready, open);
            if (next.length !== buzzers.length || next.some((b, i) => b !== buzzers[i])) {
                setBuzzers(next);
            }
            if (attempt) {
                onGameEvent(attempt);
            }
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
    }, [buzzers, open, unavailable, dialog, game, onGameEvent]);

    const teams = Array.from(game.teams.values()).sort(sortTeamsByColor);
    return (
        <details
            className="mb-3"
            onToggle={(event) => {
                setOpen(event.currentTarget.open);
                setUnavailable(false);
            }}
        >
            <summary className="fw-bold">
                {labels.gamepadBuzzers}
                {!open && buzzers.map(({ index, team }) => team && (
                    <span key={index} className="badge text-bg-light ms-2">
                        {`${labels.gamepad} ${index + 1} → ${i18n.teams[team.color]}`}
                    </span>
                ))}
            </summary>
            <div className="card mt-2">
                <div className="card-body">
                    {unavailable ? labels.gamepadsUnavailable : labels.gamepadHelp}
                    <div className="d-flex flex-wrap gap-3">
                        {buzzers.map((buzzer) => (
                            <label key={buzzer.index} className="d-flex align-items-center gap-2 mt-2">
                                <span className={`badge ${buzzer.pressed ? 'text-bg-success' : 'text-bg-secondary'}`}>
                                    {`${labels.gamepad} ${buzzer.index + 1}`}
                                </span>
                                <select
                                    className="form-select"
                                    value={buzzer.team?.color || ''}
                                    onChange={(event) => {
                                        const team = game.teams.get(event.target.value as TeamColor);
                                        setBuzzers((old) => old.map((b) => b === buzzer ? { ...b, team } : b));
                                    }}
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
