import { en_common } from "./en/common";
import { en_auth } from "./en/auth";
import { en_feed } from "./en/feed";
import { en_community } from "./en/community";
import { en_game } from "./en/game";
import { en_profile } from "./en/profile";
import { en_settings } from "./en/settings";
import { en_admin } from "./en/admin";
import { en_squad } from "./en/squad";
import { en_messages } from "./en/messages";

export const en = {
    ...en_common,
    ...en_auth,
    ...en_feed,
    ...en_community,
    ...en_game,
    ...en_profile,
    ...en_settings,
    ...en_admin,
    ...en_squad,
    ...en_messages,
};
