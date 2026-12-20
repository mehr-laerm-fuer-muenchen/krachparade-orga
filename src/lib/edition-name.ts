import { z } from "zod";

export const EDITION_NAME_MAX = 60;

/** Name of the edition (spec 041): also the menu item of the day page. */
export const editionNameInput = z
  .string()
  .trim()
  .min(1, "Bitte einen Namen eingeben.")
  .max(EDITION_NAME_MAX, `Der Name darf höchstens ${EDITION_NAME_MAX} Zeichen haben.`);
