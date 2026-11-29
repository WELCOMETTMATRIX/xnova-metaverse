import { describe, expect, it } from "vitest";
import { createGame, makeObject, stepGame, type RoomData, DEFAULT_SETTINGS, solidsOf } from "./rooms";
import { createPlayer, stepPlayer } from "./sim";

const room = (objs: RoomData["objects"], s: Partial<RoomData["settings"]> = {}): RoomData => ({ objects: objs, settings: { ...DEFAULT_SETTINGS, ...s } });

describe("minigame rules", () => {
  it("collects a coin when the player walks over it", () => {
    const coin = makeObject("coin", 0, 0, 0.5);
    const data = room([coin]);
    const g = createGame(data);
    const r = stepGame(g, data, createPlayer(0, 0, 0), 0.016);
    expect(r.events).toContain("coin");
    expect(g.collected).toEqual([coin.id]);
  });
  it("goal does not win until every coin is collected", () => {
    const data = room([makeObject("coin", 10, 10, 0.5), makeObject("goal", 0, 0)]);
    const g = createGame(data);
    stepGame(g, data, createPlayer(0, 0, 0), 0.016);
    expect(g.won).toBe(false);
  });
  it("goal wins without coins when requireAllCoins is off", () => {
    const data = room([makeObject("coin", 10, 10, 0.5), makeObject("goal", 0, 0)], { requireAllCoins: false });
    const g = createGame(data);
    stepGame(g, data, createPlayer(0, 0, 0), 0.016);
    expect(g.won).toBe(true);
  });
  it("hazard sends the player back to spawn and counts a death", () => {
    const data = room([makeObject("spawn", 5, 5), makeObject("hazard", 0, 0)]);
    const g = createGame(data);
    const p = createPlayer(0, 0, 0);
    stepGame(g, data, p, 0.016);
    expect(g.deaths).toBe(1);
    expect([p.x, p.z]).toEqual([5, 5]);
  });
  it("time limit ends the game as lost", () => {
    const data = room([makeObject("goal", 50, 50)], { timeLimit: 1 });
    const g = createGame(data);
    stepGame(g, data, createPlayer(), 1.01);
    expect(g.lost).toBe(true);
  });
});

describe("movement", () => {
  it("cannot walk through a wall", () => {
    const solids = solidsOf([{ ...makeObject("wall", 0, -2), w: 10 }]);
    const p = createPlayer(0, 0, 0);
    for (let i = 0; i < 200; i++) stepPlayer(p, { fwd: 1, right: 0, sprint: false, jump: false }, 0, 0.016, solids);
    expect(p.z).toBeGreaterThan(-2);
  });
  it("lands on top of a block after jumping onto it", () => {
    const solids = solidsOf([{ ...makeObject("box", 0, -11), h: 1, d: 20 }]);
    const p = createPlayer(0, 0, 0);
    for (let i = 0; i < 120; i++) stepPlayer(p, { fwd: 1, right: 0, sprint: false, jump: i === 0 }, 0, 0.016, solids);
    expect(p.y).toBeCloseTo(1, 1);
  });
});
