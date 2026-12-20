import React, { useState, useEffect } from "react";
import { cloud, authProviders } from "./cloud";
import { Smartphone, Eye, EyeOff } from "lucide-react";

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
  const [phone, setPhone] = useState(""),
    [providers, configure] = useState({});
  const fresh = mode === "signup",
    login = mode === "login",
    sms = mode === "sms",
    verify = mode === "verify",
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
      else if (sms) {
        const number = values.phone.replace(/[\s()-]/g, "");
        if (!/^\+[1-9]\d{6,14}$/.test(number))
          throw Error(
            "Include your country code, for example +1 212 555 0123.",
          );
        result = await cloud.auth.signInWithOtp({ phone: number });
        if (!result.error) {
          setPhone(number);
          switchTo("verify");
        }
      } else if (verify)
        result = await cloud.auth.verifyOtp({
          phone,
          token: values.token.trim(),
          type: "sms",
        });
      else if (fresh)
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
            sms: "Continue with phone",
            verify: "Check your messages",
          }[mode]
        }
      </h2>
      {(login || fresh) && (
        <>
          <div className="tabs">
            <button
              className={login ? "selected" : ""}
              onClick={() => switchTo("login")}
            >
              Sign in
            </button>
            <button
              className={fresh ? "selected" : ""}
              onClick={() => switchTo("signup")}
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
          {providers.phone && (
            <button className="action" onClick={() => switchTo("sms")}>
              <Smartphone size={18} />
              Continue with phone
            </button>
          )}
          <div className="divider">or use email</div>
        </>
      )}
      {message && <p role="status">{message}</p>}
      <form key={mode} onSubmit={submit}>
        {(login || fresh || reset) && (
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
        {(login || fresh || update) && <Password fresh={!login} />}
        {sms && (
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
        )}
        {verify && (
          <label>
            SMS code sent to {phone}
            <input
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </label>
        )}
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
                sms: "Send SMS code",
                verify: "Verify code",
                reset: "Send reset link",
                update: "Save password",
              }[mode]}
        </button>
      </form>
      {login ? (
        <button className="link" onClick={() => switchTo("reset")}>
          Forgot password?
        </button>
      ) : (
        !update && (
          <button className="link" onClick={() => switchTo("login")}>
            Back to sign in
          </button>
        )
      )}
    </section>
  );
}
