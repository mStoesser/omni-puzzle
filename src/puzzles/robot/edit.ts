import { rotateCW } from "../../core/grid.ts";
import { LIMITS } from "./logic.ts";
import type { RobotData, Slots } from "./logic.ts";

export type Tool = "wall" | "goal" | "start" | "erase";
export const TOOLS: readonly Tool[] = ["wall", "goal", "start", "erase"];
export const isTool = (value: unknown): value is Tool => TOOLS.includes(value as Tool);

const CELL_OF: Record<Tool, string> = { wall: "#", goal: "G", start: ".", erase: "." };

/** Applies a tool to a cell. The start moves there; on the start itself it turns the robot. Same object if nothing changes. */
export function applyTool(data: RobotData, tool: Tool, x: number, y: number): RobotData {
  if (x < 0 || y < 0 || x >= data.width || y >= data.height) return data;
  const index = y * data.width + x;
  const here = data.start?.x === x && data.start.y === y;
  const cells = data.cells.slice(0, index) + CELL_OF[tool] + data.cells.slice(index + 1);
  if (tool === "start") return { ...data, cells, start: here ? { x, y, dir: rotateCW(data.start!.dir) } : { x, y, dir: data.start?.dir ?? "N" } };
  if (!here) return cells === data.cells ? data : { ...data, cells };
  const { start: _, ...rest } = data;
  return { ...rest, cells };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

/** Changes the board size; what lies outside is removed. */
export function resize(data: RobotData, w: number, h: number): RobotData {
  const width = clamp(w, LIMITS.minSize, LIMITS.maxSize);
  const height = clamp(h, LIMITS.minSize, LIMITS.maxSize);
  if (width === data.width && height === data.height) return data;
  const cells = Array.from({ length: width * height }, (_, i) => {
    const [x, y] = [i % width, Math.floor(i / width)];
    return x < data.width && y < data.height ? data.cells[y * data.width + x]! : ".";
  }).join("");
  const { start, ...rest } = data;
  return { ...rest, width, height, cells, ...(start && start.x < width && start.y < height && { start }) };
}

/** How many commands fit into the main part (0), P1 or P2. */
export function setSlots(data: RobotData, part: 0 | 1 | 2, count: number): RobotData {
  const next = part === 0 ? clamp(count, LIMITS.minMain, LIMITS.maxMain) : clamp(count, 0, LIMITS.maxFunction);
  return next === data.slots[part] ? data : { ...data, slots: data.slots.map((old, i) => (i === part ? next : old)) as Slots };
}
