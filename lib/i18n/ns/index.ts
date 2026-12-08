import type { Tree } from "../tree";
import common from "./common";
import users from "./users";
import cats from "./cats";
import missions from "./missions";
import fees from "./fees";

/** Namespace del pannello admin, registrati qui. */
export const NAMESPACES: Record<string, Tree> = {
  common,
  users,
  cats,
  missions,
  fees,
};
