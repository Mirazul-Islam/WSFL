import "server-only";
import { randomInt } from "node:crypto";

const WORDS = ["goal", "pitch", "boots", "volley", "header", "corner", "keeper", "striker", "winger", "tackle", "derby", "trophy", "rocket", "panna", "nutmeg", "rabona", "chip", "curl", "bicycle", "captain", "eagle", "falcon", "lion", "tiger", "shadow", "storm", "thunder", "flash", "blaze", "comet"];

/** Easy to read out over WhatsApp, hard to guess online: word-word-1234. */
export const newPassword = () => `${WORDS[randomInt(WORDS.length)]}-${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 10000)}`;
