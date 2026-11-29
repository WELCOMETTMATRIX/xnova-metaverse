import { isGlasses, isHat, type GlassesId, type HatId } from "./accessories";
export type RobotStyle = "classic" | "nova" | "scout" | "luxe";
export type Character = "robot" | "boy" | "girl";
export const CHARACTERS: { id: Character; label: string }[] = [
  { id: "boy", label: "Cute boy" },
  { id: "girl", label: "Cute girl" },
  { id: "robot", label: "Robot" },
];
export const isCharacter = (v: unknown): v is Character => v === "robot" || v === "boy" || v === "girl";
export type CitizenLook = { robot_style: RobotStyle; robot_color: string; character: Character; top?: string; bottom?: string; hat?: HatId; glasses?: GlassesId; hatColor?: string };
const HEX = /^#[a-f\d]{6}$/i;
export const DEFAULT_LOOK: CitizenLook = { robot_style: "classic", robot_color: "#5ec8ff", character: "boy" };
export function normalizeLook(value: unknown): CitizenLook {
  const v = value as Partial<CitizenLook> | null;
  return { robot_style: v?.robot_style === "nova" || v?.robot_style === "scout" || v?.robot_style === "luxe" ? v.robot_style : "classic", robot_color: typeof v?.robot_color === "string" && /^#[a-f\d]{6}$/i.test(v.robot_color) ? v.robot_color : DEFAULT_LOOK.robot_color, character: isCharacter(v?.character) ? v.character : "boy", ...(typeof v?.top === "string" && HEX.test(v.top) ? { top: v.top } : {}), ...(typeof v?.bottom === "string" && HEX.test(v.bottom) ? { bottom: v.bottom } : {}), ...(isHat(v?.hat) && v.hat !== "none" ? { hat: v.hat } : {}), ...(isGlasses(v?.glasses) && v.glasses !== "none" ? { glasses: v.glasses } : {}), ...(typeof v?.hatColor === "string" && HEX.test(v.hatColor) ? { hatColor: v.hatColor } : {}) };
}
export const validUsername = (s: string) => s.trim().length >= 2 && s.trim().length <= 32;
export const MAX_CITIZENS = 8;
export const NET_INTERVAL = 250;