import "server-only";
import { randomInt } from "node:crypto";

// No 0/O, 1/I/L: easy for a child to read and type. 8 chars from 31 symbols ≈ 39 bits.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newKidCode(): string {
  let c = "";
  for (let i = 0; i < 8; i++) c += ALPHABET[randomInt(ALPHABET.length)];
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}
export const fmtTime = (ms: number) => {
  const s = ms / 1000;
  return s < 60 ? `${s.toFixed(2)} ث` : `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
};
