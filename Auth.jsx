import React, { useState, useEffect } from "react";
import { cloud, authProviders } from "./cloud";
import { Smartphone, Mail, Eye, EyeOff } from "lucide-react";

function Password({ fresh }) {
  const [visible, reveal] = useState(false);
  return (
    <div className="pass">
      <label>
        Password
        <input
          autoComplete={fresh ? "new-password" : "current-password"}
          type={visible ? "text" : "password"}
          required
          minLength={fresh ? 8 : 1}
          name="password"
          placeholder={fresh ? "At least 8 characters" : "Enter password"}
        />
      </label>
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => reveal(!visible)}
      >
        {visible ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}
export function Auth({ redirect, recover, finished }) {
  const [mode, change] = useState(recover ? "update" : "login");
  const [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [message, notice] = useState("");
  const [phone, setPhone] = useState(false),
    [providers, configure] = useState({});
  const fresh = mode === "signup",
    login = mode === "login",
    update = mode === "update",
    reset = mode === "reset";
  useEffect(() => {
    authProviders()
      .then(configure)
      .catch(() => {});
  }, []);
  function switchTo(next) {
    change(next);
    fail("");
    notice("");
  }
  async function run(action) {
    if (busy) return;
    lock(true);
    fail("");
    notice("");
    try {
      await action();
    } catch (e) {
      fail(e.message || "Please try again.");
    } finally {
      lock(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const email = values.email?.trim(),
      password = values.password;
    await run(async () => {
      let result;
      if (update) result = await cloud.auth.updateUser({ password });
      else if (reset)
        result = await cloud.auth.resetPasswordForEmail(email, {
          redirectTo: redirect,
        });
      else if (phone) {
        const number = values.phone.replace(/[\s()-]/g, "");
        if (!/^\+[1-9]\d{6,14}$/.test(number))
          throw Error(
            "Include your country code, for example +1 212 555 0123.",
          );
        const settings = await authProviders();
        if (!settings.phone || (fresh && !settings.autoConfirmPhone))
          throw Error(
            "Phone access is awaiting setup. Use email or Google for now.",
          );
        const credentials = { phone: number, password };
        result = fresh
          ? await cloud.auth.signUp(credentials)
          : await cloud.auth.signInWithPassword(credentials);
        if (fresh && !result.error && !result.data.session)
          throw Error(
            "Signup could not be completed. If you already have an account, try signing in.",
          );
      } else if (fresh)
        result = await cloud.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirect },
        });
      else result = await cloud.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (update) finished();
      if (reset || (fresh && !result.data.session)) {
        switchTo("login");
        notice(
          reset
            ? "If your account exists, check your email for a password reset link."
            : "Check your inbox for a confirmation link. If you already have an account, sign in below.",
        );
      }
    });
  }
  return (
    <section className="auth">
      <h2>
        {
          {
            signup: "Create your account",
            login: "Welcome to Joliday",
            reset: "Reset your password",
            update: "Choose a new password",
          }[mode]
        }
      </h2>
      {(login || fresh) && (
        <>
          <div className="tabs">
            <button
              className={login ? "selected" : ""}
              disabled={busy}
              onClick={() => switchTo("login")}
            >
              Sign in
            </button>
            <button
              className={fresh ? "selected" : ""}
              disabled={busy}
              onClick={() => {
                if (!providers.autoConfirmPhone) setPhone(false);
                switchTo("signup");
              }}
            >
              Sign up
            </button>
          </div>
          <button
            className="action"
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (providers.google === false)
                  throw Error(
                    "Google sign-in is awaiting setup. Use email for now.",
                  );
                const { error } = await cloud.auth.signInWithOAuth({
                  provider: "google",
                  options: { redirectTo: redirect },
                });
                if (error) throw error;
              })
            }
          >
            <b aria-hidden="true">G</b> Continue with Google
          </button>
          {providers.phone && (!fresh || providers.autoConfirmPhone) && (
            <button
              className="action"
              disabled={busy}
              onClick={() => {
                setPhone(!phone);
                switchTo(mode);
              }}
            >
              {phone ? <Mail size={18} /> : <Smartphone size={18} />}{" "}
              {phone ? "Continue with email" : "Continue with phone"}
            </button>
          )}
          <div className="divider">or use {phone ? "phone" : "email"}</div>
        </>
      )}
      {message && <p role="status">{message}</p>}
      <form key={mode + phone} onSubmit={submit}>
        {!phone && (login || fresh || reset) && (
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              name="email"
              placeholder="you@example.com"
              required
            />
          </label>
        )}
        {phone && (
          <>
            <label>
              Phone number with country code
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                placeholder="+1 212 555 0123"
              />
            </label>
            <p>
              We don’t verify this number. Save your password securely.
              Phone-only accounts have no password recovery.
            </p>
          </>
        )}
        {(login || fresh || update) && <Password fresh={!login} />}
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy
            ? "Please wait…"
            : {
                login: "Sign in",
                signup: "Create account",

                reset: "Send reset link",
                update: "Save password",
              }[mode]}
        </button>
      </form>
      {login && !phone ? (
        <button className="link" onClick={() => switchTo("reset")}>
          Forgot password?
        </button>
      ) : (
        !login &&
        !update && (
          <button
            className="link"
            disabled={busy}
            onClick={() => switchTo("login")}
          >
            Back to sign in
          </button>
        )
      )}
    </section>
  );
}
