/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics from "../analytics.js";
import type * as auth from "../auth.js";
import type * as inquiries from "../inquiries.js";
import type * as internships from "../internships.js";
import type * as meetings from "../meetings.js";
import type * as model_admin from "../model/admin.js";
import type * as model_internships from "../model/internships.js";
import type * as model_steps from "../model/steps.js";
import type * as model_visits from "../model/visits.js";
import type * as ongoing from "../ongoing.js";
import type * as projects from "../projects.js";
import type * as resources from "../resources.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analytics: typeof analytics;
  auth: typeof auth;
  inquiries: typeof inquiries;
  internships: typeof internships;
  meetings: typeof meetings;
  "model/admin": typeof model_admin;
  "model/internships": typeof model_internships;
  "model/steps": typeof model_steps;
  "model/visits": typeof model_visits;
  ongoing: typeof ongoing;
  projects: typeof projects;
  resources: typeof resources;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
