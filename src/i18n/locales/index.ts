// Registry of every translation namespace. Each file exports { en: {...}, ar: {...} }.
import auth from "./auth";
import common from "./common";
import customers from "./customers";
import enums from "./enums";
import finance from "./finance";
import map from "./map";
import nav from "./nav";
import orders from "./orders";
import overview from "./overview";
import promotions from "./promotions";
import riders from "./riders";
import settings from "./settings";
import stores from "./stores";
import support from "./support";

export const namespaces = { auth, common, customers, enums, finance, map, nav, orders, overview, promotions, riders, settings, stores, support };
