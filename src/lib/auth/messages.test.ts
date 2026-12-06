import { describe, expect, it } from "vitest";
import { AUTH_MESSAGES, authErrorView } from "./messages";

describe("authErrorView", () => {
  it.each([
    [{ name: "AuthRetryableFetchError", status: 0, message: "Failed to fetch" }, AUTH_MESSAGES.network, "email"],
    [{ status: 0 }, AUTH_MESSAGES.network, "email"],
    [new TypeError("Failed to fetch"), AUTH_MESSAGES.network, "email"],
    [{ name: "AuthApiError", status: 400, code: "invalid_credentials", message: "Invalid login credentials" }, AUTH_MESSAGES.credentials, "password"],
    [{ status: 400, message: "Invalid login credentials" }, AUTH_MESSAGES.credentials, "password"],
    [{ status: 422, code: "user_already_exists", message: "User already registered" }, AUTH_MESSAGES.exists, "email"],
    [{ status: 422, code: "email_exists" }, AUTH_MESSAGES.exists, "email"],
    [{ status: 429, code: "over_request_rate_limit" }, AUTH_MESSAGES.rateLimit, "email"],
    [{ status: 429, code: "over_email_send_rate_limit", message: "email rate limit exceeded" }, AUTH_MESSAGES.rateLimit, "email"],
    [{ status: 500, message: "Database error saving new user" }, AUTH_MESSAGES.generic, "email"],
    [null, AUTH_MESSAGES.generic, "email"],
  ])("%j", (err, message, field) => {
    expect(authErrorView(err)).toEqual({ message, field });
  });

  it("never echoes the raw error text", () => {
    const raw = "Some internal detail xyz";
    expect(authErrorView({ status: 500, message: raw }).message).not.toContain(raw);
  });
});
