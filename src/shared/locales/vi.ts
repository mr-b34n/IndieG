import { vi_common } from "./vi/common";
import { vi_auth } from "./vi/auth";
import { vi_feed } from "./vi/feed";
import { vi_community } from "./vi/community";
import { vi_game } from "./vi/game";
import { vi_profile } from "./vi/profile";
import { vi_settings } from "./vi/settings";
import { vi_admin } from "./vi/admin";
import { vi_squad } from "./vi/squad";
import { vi_messages } from "./vi/messages";

export const vi = {
    ...vi_common,
    ...vi_auth,
    ...vi_feed,
    ...vi_community,
    ...vi_game,
    ...vi_profile,
    ...vi_settings,
    ...vi_admin,
    ...vi_squad,
    ...vi_messages,
};
