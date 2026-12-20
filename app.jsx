import Install from "./Install";
import { exportStory } from "./story";
import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  MapPin,
  CalendarDays,
  Plane,
  Globe2,
  UserRound,
  ChevronRight,
  ChevronLeft,
  Check,
  Plus,
  Settings,
  Share,
  Map as MapIcon,
  X,
  Bookmark,
  Search,
  ArrowUpRight,
  Sun,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import { geoPath, geoNaturalEarth1 } from "d3-geo";
import { feature } from "topojson-client";
import atlas from "world-atlas/land-110m.json";
import { cloud, rpc } from "./cloud";
import {
  uid,
  iso,
  today,
  shift,
  diff,
  fmt,
  length,
  dates,
  covers,
  catalog,
  blank,
  personal,
  demoProfile,
  demo,
} from "./data";
const projection = geoNaturalEarth1().scale(101).translate([279, 145]);
const land = geoPath(projection)(feature(atlas, atlas.objects.land));
const nav = [
  ["Trips", MapPin],
  ["Calendar", CalendarDays],
  ["Add", Plane],
  ["Explore", Globe2],
  ["You", UserRound],
];
const tabs = ["Overview", "Itinerary", "To-Dos", "People"];
const responses = ["Going", "Tentative", "Not going"];
const base = location.href.split(/[?#]/)[0];
const params = new URLSearchParams(location.search);
const invited = params.get("join") || sessionStorage.getItem("join");
const answerKey = "joliday-rsvp-" + invited;
if (invited) sessionStorage.setItem("join", invited);
const initials = (s) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
function Photo({ n = 0, cls = "" }) {
  return (
    <span className={"photo " + cls + (n === 0 ? " city" : "")}>
      <img
        alt=""
        style={{
          left: -100 * (n % 3) + "%",
          top: -100 * Math.floor(n / 3) + "%",
        }}
        src="./travel.png"
      />
    </span>
  );
}
function Badge({ s }) {
  return (
    <span
      className={
        "badge " +
        (s === "Going"
          ? "mint"
          : s === "Tentative" || s === "Planning"
            ? "yellow"
            : "pink")
      }
    >
      {s === "Going" && <Check size={14} strokeWidth={3} />}
      {s}
    </span>
  );
}
function Avatar({ name }) {
  return <span className="avatar">{initials(name)}</span>;
}
function Field({ label, name, value = "", options, ...props }) {
  return (
    <label>
      {label}
      {options ? (
        <select name={name} defaultValue={value} {...props}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input name={name} defaultValue={value ?? ""} {...props} />
      )}
    </label>
  );
}
function Sheet({ children, close, title }) {
  return (
    <dialog
      ref={(n) => {
        if (n && !n.open) n.showModal();
      }}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" className="circle" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function App() {
  const [route, routeSet] = state(location.hash.slice(1)),
    [modal, show] = state(null),
    [msg, notify] = state(""),
    [busy, lock] = state(false);
  const [user, setUser] = state(cloud ? null : "demo"),
    [db, set] = state(() =>
      cloud
        ? null
        : JSON.parse(localStorage.getItem("joliday")) || {
            profile: demoProfile,
            trips: demo(),
          },
    );
  const [emailSent, sent] = state(""),
    [cooldown, count] = state(0);
  effect(() => {
    if (cooldown) {
      const timer = setTimeout(() => count(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);
  const invite = invited;
  const [preview, previewSet] = state(null),
    [error, fail] = state("");
  const [search, query] = state(""),
    [filter, choose] = state("For you"),
    [month, monthSet] = state(today.slice(0, 7)),
    [target, setTarget] = state(null);
  const go = (path = "Trips") => {
    show(null);
    location.hash = path;
  };
  const back = () => (history.state?.inside ? history.back() : go());
  effect(() => {
    function move() {
      history.replaceState({ inside: true }, "");
      routeSet(location.hash.slice(1));
      show(null);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", move);
    return () => window.removeEventListener("hashchange", move);
  }, []);
  effect(() => {
    if (msg) {
      let k = setTimeout(() => notify(""), 3600);
      return () => clearTimeout(k);
    }
  }, [msg]);
  effect(() => {
    if (!cloud) {
      localStorage.setItem("joliday", JSON.stringify(db));
      return;
    }
    const {
      data: { subscription },
    } = cloud.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        set(null);
        sent("");
        fail("");
      }
      setUser(session?.user.id || "");
    });
    if (invite)
      rpc("preview", { code: invite })
        .then(previewSet)
        .catch((e) => fail(e.message));
    return () => subscription.unsubscribe();
  }, []);
  effect(() => {
    if (!cloud || !user) return;
    let active = true;
    set(null);
    rpc("load")
      .then((d) => {
        if (active) set(d);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [user]);
  effect(() => {
    if (cloud && user && !busy && !modal) {
      let on = true;
      let timer = setInterval(
        () =>
          rpc("load")
            .then((d) => {
              if (on) set(d);
            })
            .catch(() => notify("Offline · retrying")),
        10000,
      );
      return () => {
        on = false;
        clearInterval(timer);
      };
    }
  }, [user, busy, modal]);
  async function run(f) {
    if (busy) return;
    lock(true);
    try {
      await f();
    } catch (e) {
      notify(e.message || "Could not save. Please retry.");
    } finally {
      lock(false);
    }
  }
  function local(d) {
    localStorage.setItem("joliday", JSON.stringify(d));
    set(d);
  }
  async function save(t, path) {
    const exists = db.trips.some((x) => x.id === t.id);
    if (cloud) {
      await rpc(exists ? "save" : "create", t);
      set(await rpc("load"));
    } else
      local({
        ...db,
        trips: exists
          ? db.trips.map((x) => (x.id === t.id ? t : x))
          : [t, ...db.trips],
      });
    show(null);
    if (path) go(path);
  }
  function form(submit, children, label = "Save") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(() => submit(Object.fromEntries(f), f));
        }}
      >
        {children}
        <button disabled={busy} className="primary">
          {busy ? "Saving…" : label}
        </button>
      </form>
    );
  }
  function profileForm(p = {}) {
    return form(
      async (v) => {
        if (!v.name.trim()) throw Error("Enter a name");
        v = { ...p, ...v };
        if (cloud) {
          await rpc("profile", v);
          set({ ...db, profile: v });
        } else local({ ...db, profile: v });
        show(null);
      },
      <>
        <Field label="Display name" name="name" value={p.name} required />
        <Field label="Home city" name="city" value={p.city} />
        <Field label="Travel preferences" name="vibes" value={p.vibes} />
        <Field
          label="Time zone"
          name="zone"
          value={p.zone || blank().zone}
          options={zones}
        />
      </>,
    );
  }
  const zones = [
    ...new Set([blank().zone, "UTC", ...Intl.supportedValuesOf("timeZone")]),
  ];
  function leaveInvite() {
    sessionStorage.removeItem("join");
    localStorage.removeItem(answerKey);
    location.replace(base);
  }
  const alert = msg && (
    <div className="toast" role="status">
      {msg}
    </div>
  );
  if (error || invite || !db?.profile) {
    let answer = localStorage.getItem(answerKey);
    return (
      <main className="small login">
        <img width="145" src="./logo.svg" alt="Joliday" />
        {error ? (
          <>
            <p>{error}</p>
            <button className="primary" onClick={() => location.reload()}>
              Retry
            </button>
          </>
        ) : (
          <>
            {invite &&
              (!cloud ? (
                <p>
                  Live invites require a connected Joliday server. This site is
                  a local demo.
                </p>
              ) : preview ? (
                <>
                  <h1>{preview.name}</h1>
                  <p>
                    {preview.place} · {dates(preview)} · Hosted by{" "}
                    {preview.host}
                  </p>
                  {preview.plans.sort(order).map((p, i) => (
                    <p key={i}>
                      Day {p.day} · {p.time} {p.title}
                    </p>
                  ))}
                  <h2>Your RSVP</h2>
                  {responses.map((s) => (
                    <button
                      key={s}
                      className={answer === s ? "primary" : "action"}
                      onClick={() => {
                        localStorage.setItem(answerKey, s);
                        previewSet({ ...preview });
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </>
              ) : (
                <p>Loading invitation…</p>
              ))}
            {user === "" ? (
              <>
                {!invite && <Photo n={5} />}
                <h2>{emailSent ? "Check your inbox" : "Sign in to Joliday"}</h2>
                {emailSent ? (
                  <>
                    <p>
                      We requested a sign-in email for {emailSent}. Open the
                      link or enter the email code here to stay in this app.
                    </p>
                    {form(
                      async ({ token }) => {
                        const { error } = await cloud.auth.verifyOtp({
                          email: emailSent,
                          token: token.trim(),
                          type: "email",
                        });
                        if (error) throw error;
                      },
                      <Field
                        label="Email code"
                        name="token"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                      />,
                      "Verify code",
                    )}
                    <button className="action" onClick={() => sent("")}>
                      Change email or resend
                    </button>
                  </>
                ) : (
                  <p>
                    Plan with friends and keep your trips in sync across
                    devices.
                  </p>
                )}
                {!emailSent && (
                  <>
                    {form(
                      async ({ email }) => {
                        if (cooldown)
                          throw Error(
                            "Please wait " +
                              cooldown +
                              " seconds before requesting another email.",
                          );
                        const { error } = await cloud.auth.signInWithOtp({
                          email,
                          options: {
                            emailRedirectTo:
                              base +
                              (invite
                                ? "?join=" + encodeURIComponent(invite)
                                : ""),
                          },
                        });
                        if (error) throw error;
                        sent(email);
                        count(60);
                      },
                      <Field
                        label="Email"
                        type="email"
                        name="email"
                        required
                      />,
                      cooldown
                        ? "Resend in " + cooldown + "s"
                        : "Send sign-in email",
                    )}
                  </>
                )}
                <Install />
              </>
            ) : !db ? (
              <p>Loading trips…</p>
            ) : !db.profile ? (
              profileForm()
            ) : (
              answer &&
              preview && (
                <button
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      const id = await rpc("join", {
                        code: invite,
                        member: personal(db.profile.name),
                        rsvp: answer,
                      });
                      sessionStorage.removeItem("join");
                      localStorage.removeItem(answerKey);
                      location.replace(
                        base +
                          "#" +
                          (answer === "Not going"
                            ? "Trips"
                            : "trip/" + id + "/1"),
                      );
                    })
                  }
                >
                  Confirm RSVP
                </button>
              )
            )}
          </>
        )}
        {invite && (
          <button className="action" onClick={leaveInvite}>
            Leave invite
          </button>
        )}
        {alert}
      </main>
    );
  }
  const { trips, profile } = db;
  let [page = "Trips", id, tab = "0", day = "1"] = route.split("/");
  page = page || "Trips";
  const t = trips.find((x) => x.id === id),
    me = t?.members[user],
    host = t?.owner === user,
    edit = host || t?.mode === "Collaborate";
  const members = Object.values(t?.members || {});
  const path = (x, i = 0, d = 1) => "trip/" + x.id + "/" + i + "/" + d;
  const patch = (changes, to) => save({ ...t, ...changes }, to);
  const mine = (changes, to) =>
    patch({ members: { ...t.members, [user]: { ...me, ...changes } } }, to);
  const update = (key, items, own = false) =>
    own ? mine({ [key]: items }) : patch({ [key]: items });
  const modify = (key, item, own = false, remove = false) => {
    const a = (own ? me : t)[key];
    return update(
      key,
      remove
        ? a.filter((x) => x.id !== item.id)
        : a.some((x) => x.id === item.id)
          ? a.map((x) => (x.id === item.id ? item : x))
          : [...a, item],
      own,
    );
  };
  const open = (title, content) => show({ title, content });
  const btn = (title, f, cls = "action") => (
    <button key={title} className={cls} onClick={f}>
      {title}
    </button>
  );
  const add = (f, label = "Add") => (
    <button className="add" onClick={f}>
      <Plus size={17} />
      {label}
    </button>
  );
  const header = (title, extra) => (
    <div className="row heading">
      <h1>{title}</h1>
      {extra}
    </div>
  );
  const section = (title, extra) => (
    <div className="row section">
      <h2>{title}</h2>
      {extra}
    </div>
  );
  const chips = (s) => (
    <div className="line">
      {s
        ?.split(",")
        .filter(Boolean)
        .map((v, i) => (
          <Badge key={i} s={v.trim()} />
        ))}
    </div>
  );
  const avatars = (x) => (
    <span className="avatars">
      {[
        x.members[user],
        ...Object.entries(x.members)
          .filter(([k]) => k !== user)
          .map(([, v]) => v),
      ]
        .slice(0, 5)
        .map((m, i) => (
          <Avatar key={i} name={m.name} />
        ))}
      {Object.keys(x.members).length > 5 && (
        <span>+{Object.keys(x.members).length - 5}</span>
      )}
    </span>
  );
  const declined = trips.filter(
    (x) => x.members[user].rsvp === "Not going" && x.owner !== user,
  );
  const active = trips
    .filter(
      (x) =>
        !declined.includes(x) && !["Cancelled", "Archived"].includes(x.status),
    )
    .sort((a, b) => (a.start || "z").localeCompare(b.start || "z"));
  const ideas = active.filter((x) => x.status === "Idea"),
    past = active
      .filter((x) => x.status === "Confirmed" && x.end < today)
      .reverse(),
    next = active.filter((x) => x.status === "Confirmed" && x.end >= today),
    planning = active
      .filter((x) => x.status === "Planning")
      .sort(
        (a, b) =>
          Number(b.polls.some((p) => p.dates && !p.closed)) -
          Number(a.polls.some((p) => p.dates && !p.closed)),
      );
  function card(x) {
    return (
      <button className="card trip row" key={x.id} onClick={() => go(path(x))}>
        {x.emoji ? (
          <span className="tile">{x.emoji}</span>
        ) : (
          <Photo cls="tile" n={x.cover} />
        )}
        <span className="grow">
          <b>{x.name}</b>
          <small>
            {x.polls.some((p) => p.dates && !p.closed)
              ? "Vote on dates"
              : dates(x)}
            {!x.start && x.place ? " · " + x.place : ""}
          </small>
        </span>
        {x.status !== "Idea" && <Badge s={x.members[user].rsvp} />}
        <ChevronRight className="arrow" size={17} />
      </button>
    );
  }
  function hero(x) {
    return (
      <button className="hero card" key={x.id} onClick={() => go(path(x))}>
        <span className="collage">
          <Photo n={x.cover} />
          <Photo n={(+x.cover + 1) % 6} />
          <Photo n={(+x.cover + 2) % 6} />
        </span>
        <span className="intro">
          <span className="row">
            <strong>{x.name}</strong>
            <Badge s={x.members[user].rsvp} />
          </span>
          <small>
            {dates(x)} ·{" "}
            {x.start <= today
              ? "Happening now"
              : diff(x.start, today) + " days to go"}
          </small>
          {avatars(x)}
        </span>
      </button>
    );
  }
  function shelf(list = past) {
    return (
      list.length > 0 && (
        <>
          {section(
            "Past trips",
            btn("See all", () => go("past"), "link"),
          )}
          <div className="shelf">
            {list.map((x) => (
              <button
                className="card poster"
                key={x.id}
                onClick={() => go("recap/" + x.id)}
              >
                <Photo n={x.cover} />
                <span>
                  <b>{x.name}</b>
                  <small>
                    {fmt(x.start, { month: "short", year: "numeric" })}
                  </small>
                  <em>View recap</em>
                </span>
              </button>
            ))}
          </div>
        </>
      )
    );
  }
  function group(title, list) {
    return (
      list.length > 0 && (
        <>
          {section(title)}
          <div className="grid">{list.map(card)}</div>
        </>
      )
    );
  }
  function home() {
    return (
      <>
        {header(
          "Your trips",
          <button className="mobile" onClick={() => go("You")}>
            <Avatar name={profile.name} />
          </button>,
        )}
        {next.length > 0 && section("Up next")}
        {next.map(hero)}
        {group("Planning", planning)}
        {group("Ideas", ideas)}
        {shelf()}
        {declined.length > 0 && section("Declined")}
        {declined.map((x) =>
          btn(x.name + " · Change RSVP", () =>
            open(
              "Change RSVP",
              responses.slice(0, 2).map((s) =>
                btn(s, () =>
                  run(() =>
                    save({
                      ...x,
                      members: {
                        ...x.members,
                        [user]: { ...x.members[user], rsvp: s },
                      },
                    }),
                  ),
                ),
              ),
            ),
          ),
        )}
        {!active.length && btn("Plan your first trip", addMenu, "primary")}
      </>
    );
  }
  function tripForm(x, idea = false) {
    const limited = x.owner && x.owner !== user;
    open(
      idea
        ? "Save for later"
        : x.owner && x.status !== "Idea"
          ? "Edit trip"
          : "Start planning",
      form(
        async (v) => {
          if (!limited && !v.name.trim()) throw Error("Give your trip a name");
          if (!idea && (!!v.start !== !!v.end || v.start > v.end))
            throw Error("Choose a valid date range or leave both dates blank");
          if (v.status === "Confirmed" && !v.start)
            throw Error("Choose dates to confirm");
          if (v.vibes?.split(",").length > 3)
            throw Error("Choose up to three vibes");
          const result = {
            ...x,
            ...v,
            ...(!limited
              ? {
                  cover: covers.indexOf(v.cover),
                  status: idea ? "Idea" : v.status,
                }
              : {}),
            owner: x.owner || user,
            members: x.owner ? x.members : { [user]: personal(profile.name) },
          };
          if (
            length(result) > 366 ||
            [
              ...x.plans,
              ...x.stays,
              ...Object.values(x.members).flatMap((m) => m.travel),
            ].some((p) => p.day > length(result))
          )
            throw Error("Use up to 366 days and include all saved plans");
          await save(result, idea ? "Trips" : path(result));
        },
        <>
          {!limited && (
            <Field label="Trip name" required name="name" value={x.name} />
          )}
          <Field
            label="Destination"
            name="place"
            value={x.place}
            required={!idea}
          />
          {idea ? (
            <Field
              label="Target month"
              type="month"
              name="target"
              value={x.target}
            />
          ) : (
            <>
              <div className="pair">
                <Field label="Start" type="date" name="start" value={x.start} />
                <Field label="End" type="date" name="end" value={x.end} />
              </div>
              <Field
                label="Days if dates are undecided"
                name="days"
                type="number"
                min="1"
                max="366"
                required
                value={x.days}
              />
              <Field
                label="Description"
                name="description"
                value={x.description}
              />
              {!limited && (
                <>
                  <Field
                    label="Status"
                    name="status"
                    options={["Planning", "Confirmed", "Cancelled", "Archived"]}
                    value={x.status}
                  />
                  <Field
                    label="Planning access"
                    name="mode"
                    options={["Collaborate", "Host"]}
                    value={x.mode}
                  />
                  <Field
                    label="Time zone"
                    name="zone"
                    options={zones}
                    value={x.zone}
                  />
                  <Field
                    label="Trip type"
                    name="type"
                    options={["TBD", "Friends", "Family", "Couple", "Solo"]}
                    value={x.type}
                  />
                </>
              )}
            </>
          )}
          {!limited && (
            <>
              <Field
                label="Vibes (up to three, comma separated)"
                name="vibes"
                value={x.vibes}
              />
              <Field label="Emoji" name="emoji" value={x.emoji} maxLength="6" />
              <Field
                label="Cover"
                name="cover"
                options={covers}
                value={covers[x.cover]}
              />
            </>
          )}
        </>,
        idea ? "Save idea" : "Save trip",
      ),
    );
  }
  function addMenu() {
    open(
      "Add a trip",
      <>
        {btn("Save for later", () => tripForm(blank(), true))}
        {btn("Start planning", () => tripForm(blank()), "primary")}
        {btn("Join a trip", () =>
          open(
            "Join a trip",
            form(
              ({ link }) => {
                const code = link.split("join=").pop().split(/[&#]/)[0];
                if (!/^[\da-f-]{36}$/i.test(code))
                  throw Error("Enter a Joliday invitation link");
                location.assign(base + "?join=" + code);
              },
              <Field label="Paste invite link or code" name="link" required />,
              "Open invite",
            ),
          ),
        )}
      </>,
    );
  }
  function order(a, b) {
    return a.day - b.day || a.time.localeCompare(b.time);
  }
  function maps(q) {
    return (
      "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q)
    );
  }
  function share(text, title = "Share trip") {
    open(
      title,
      <>
        <textarea readOnly value={text} />
        {btn(
          "Copy",
          () =>
            run(async () => {
              await navigator.clipboard.writeText(text);
              show(null);
              notify("Copied");
            }),
          "primary",
        )}
        {navigator.share &&
          btn("Share", () => run(() => navigator.share({ text })))}
      </>,
    );
  }
  function inviteFriends() {
    if (!cloud)
      return open(
        "Invite friends",
        <>
          <p>
            This demo stores changes on this device. Live RSVPs need a connected
            server.
          </p>
          {btn("Share itinerary as text", () =>
            share(
              [
                t.name,
                t.place,
                dates(t),
                ...[...t.plans]
                  .sort(order)
                  .map((p) => "Day " + p.day + " · " + p.time + " " + p.title),
              ].join("\n"),
            ),
          )}
        </>,
      );
    share(base + "?join=" + t.code, "Invite friends");
  }
  const items = [
    ...(t?.plans || []),
    ...(t?.stays || []),
    ...members.flatMap((m) =>
      m.travel.map((p) => ({ ...p, traveler: m.name })),
    ),
  ].sort(order);
  const daily = items.filter((x) => x.day == day && !x.hidden);
  function entry(
    key,
    p = { id: uid(), day: +day, time: "10:00" },
    own = key === "travel",
  ) {
    let existing = (own ? me : t)[key].some((i) => i.id === p.id);
    const types = {
      plans: ["Activity", "Food", "Free time", "Drinks", "Transport"],
      travel: ["Arrival", "Departure"],
      stays: ["Stay"],
    };
    open(
      existing
        ? "Edit details"
        : { plans: "Add activity", travel: "Add travel", stays: "Add stay" }[
            key
          ],
      <>
        {form(
          (v) => {
            if (v.url && !/^https?:\/\//i.test(v.url))
              throw Error("Use an https link");
            return modify(
              key,
              { ...p, ...v, day: +v.day, hidden: !!v.hidden },
              own,
            );
          },
          <>
            <Field
              name="title"
              label={own ? "Service and station or airport" : "Name"}
              required
              value={p.title}
            />
            <Field
              label="Category"
              name="kind"
              options={types[key]}
              value={p.kind}
            />
            <div className="pair">
              <Field
                label="Day"
                type="number"
                name="day"
                min="1"
                max={length(t)}
                required
                value={p.day}
              />
              <Field
                label="Local time"
                name="time"
                type="time"
                required
                value={p.time}
              />
            </div>
            <Field
              label="Duration in minutes"
              name="duration"
              type="number"
              min="1"
              value={p.duration}
            />
            <Field label="Address" name="address" value={p.address} />
            <Field label="Booking link" name="url" type="url" value={p.url} />
            <Field
              label="Notes visible to the group"
              name="notes"
              value={p.notes}
            />
            {key !== "plans" && (
              <label>
                <input
                  type="checkbox"
                  defaultChecked={p.hidden}
                  name="hidden"
                />{" "}
                Hide from itinerary
              </label>
            )}
          </>,
        )}
        {existing &&
          btn(
            "Remove",
            () => run(() => modify(key, p, own, true)),
            "action danger",
          )}
      </>,
    );
  }
  function details(p) {
    let key = p.traveler ? "travel" : p.kind === "Stay" ? "stays" : "plans";
    open(
      p.title,
      <>
        <p>
          Day {p.day} · {p.time} {p.duration && " · " + p.duration + " min"}{" "}
          {p.traveler}
        </p>
        <p>{p.notes}</p>
        <a
          href={maps(p.address || p.title + " " + t.place)}
          target="_blank"
          rel="noreferrer"
        >
          {p.address || "Google Maps"} ↗
        </a>
        {/^https?:\/\//i.test(p.url) && (
          <a className="action" href={p.url} target="_blank" rel="noreferrer">
            Booking ↗
          </a>
        )}
        {(key === "travel" ? me.travel.some((v) => v.id === p.id) : edit) &&
          btn("Edit details", () => entry(key, p))}
        {members.map((m) =>
          m.comments
            .filter((c) => c.plan === p.id)
            .map((c) => (
              <p key={c.id}>
                <b>{m.name}</b> {c.text}
              </p>
            )),
        )}
        {form(
          (v) =>
            mine({
              comments: [...me.comments, { ...v, id: uid(), plan: p.id }],
            }),
          <Field label="Comment" required name="text" />,
          "Post comment",
        )}
      </>,
    );
  }
  function list(key, title, shared = false) {
    open(
      title,
      <>
        {(shared ? members : [me]).map((m) =>
          m[key].map((i) => (
            <div className="row box" key={i.id}>
              {key === "packing" ? (
                <label>
                  <input
                    type="checkbox"
                    checked={!!i.done}
                    onChange={() =>
                      run(() => modify(key, { ...i, done: !i.done }, true))
                    }
                  />
                  {i.title}
                </label>
              ) : (
                <span>
                  {i.title}
                  <small>{m.name}</small>
                </span>
              )}
              {edit &&
                shared &&
                btn(
                  "Schedule",
                  () =>
                    entry("plans", {
                      id: uid(),
                      title: i.title,
                      day: +day,
                      time: "10:00",
                    }),
                  "link",
                )}
              {m === me &&
                btn(
                  "Remove",
                  () => run(() => modify(key, i, true, true)),
                  "link",
                )}
            </div>
          )),
        )}
        {form(
          (v) => modify(key, { ...v, id: uid() }, true),
          <Field label="New item" required name="title" />,
          "Add item",
        )}
      </>,
    );
  }
  function itinerary() {
    return (
      <>
        <div className="line days">
          {Array.from({ length: length(t) }, (_, i) => (
            <button
              ref={(el) => {
                if (el && i + 1 == day)
                  el.parentNode.scrollLeft =
                    el.offsetLeft - el.parentNode.offsetLeft - 90;
              }}
              className={day == i + 1 ? "selected" : ""}
              key={i}
              onClick={() => go(path(t, 1, i + 1))}
            >
              <small>
                {t.start ? fmt(shift(t.start, i), { weekday: "short" }) : "Day"}
              </small>
              {t.start ? +shift(t.start, i).slice(-2) : i + 1}
            </button>
          ))}
        </div>
        {section(
          "Day " + day + " · " + daily.length + " plans",
          edit
            ? add(() => entry("plans"))
            : add(() => list("ideas", "Ideas", true), "Idea"),
        )}
        {!daily.length && <p>Nothing scheduled yet.</p>}
        {daily.map((p, i) => {
          let part = (v) =>
            v.time < "12" ? "Morning" : v.time < "18" ? "Afternoon" : "Evening";
          return (
            <React.Fragment key={p.id}>
              {(!i || part(p) !== part(daily[i - 1])) && <p>{part(p)}</p>}
              <div className="timeline">
                <time>{p.time}</time>
                <button
                  className={
                    "card box grow " + (p.kind === "Free time" ? "yellow" : "")
                  }
                  onClick={() => details(p)}
                >
                  <span className="row">
                    <b>{p.title}</b>
                    <Badge s={p.kind} />
                  </span>
                  <small>
                    {[
                      p.traveler,
                      p.duration && p.duration + " min",
                      p.address || p.notes,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </button>
              </div>
            </React.Fragment>
          );
        })}
        {edit && btn("Add activity", () => entry("plans"))}
        {btn("Ideas", () => list("ideas", "Ideas", true))}
      </>
    );
  }
  function newPoll(isDate) {
    open(
      isDate ? "Vote on dates" : "Activity vote",
      form(
        (v, f) => {
          const options = isDate
            ? f
                .getAll("from")
                .map((d, i) => {
                  const end = f.getAll("to")[i];
                  if (!d && !end) return "";
                  if (!d || !end || end < d) throw Error("Check both dates");
                  return d + " → " + end;
                })
                .filter(Boolean)
            : f
                .getAll("option")
                .map((o) => o.trim())
                .filter(Boolean);
          if (
            new Set(options).size < 2 ||
            options.length !== new Set(options).size
          )
            throw Error("Enter at least two distinct choices");
          if (v.close && Date.parse(v.close) <= Date.now())
            throw Error("Choose a future deadline");
          return modify("polls", {
            title: v.title,
            id: uid(),
            options,
            dates: isDate,
            close: v.close ? new Date(v.close).toISOString() : null,
          });
        },
        <>
          <Field
            label="Question"
            name="title"
            value={isDate ? "Which dates work?" : ""}
            required
          />
          {[1, 2, 3, 4].map((i) =>
            isDate ? (
              <div key={i} className="pair">
                <Field label={"Start " + i} name="from" type="date" />
                <Field label={"End " + i} name="to" type="date" />
              </div>
            ) : (
              <Field key={i} name="option" label={"Choice " + i} />
            ),
          )}
          <Field
            label="Closes (your local time, optional)"
            type="datetime-local"
            name="close"
          />
        </>,
        "Open vote",
      ),
    );
  }
  function closed(p) {
    return p.closed || Date.parse(p.close) <= Date.now();
  }
  function todo() {
    const tasks = [
      ...t.tasks,
      ...members.flatMap((m) =>
        m.tasks.map((task) => ({ ...task, by: m.name })),
      ),
    ];
    return (
      <>
        {section(
          tasks.filter(
            (i) => !i.done && (!i.by || me.tasks.some((v) => v.id === i.id)),
          ).length +
            t.polls.filter((p) => !closed(p) && !me.votes[p.id]).length +
            " open for you",
          add(() =>
            open(
              "Add",
              <>
                {btn("Task", () =>
                  open(
                    "Add task",
                    form(
                      (v) => modify("tasks", { ...v, id: uid() }, true),
                      <>
                        <Field name="title" label="Task" required />
                        <Field name="due" label="Due" type="date" />
                      </>,
                    ),
                  ),
                )}
                {host && btn("Activity vote", () => newPoll(false))}
                {host && btn("Vote on dates", () => newPoll(true))}
              </>,
            ),
          ),
        )}
        <h3>Votes</h3>
        {!t.polls.length && <p>No votes yet.</p>}
        {t.polls.map((p) => {
          const votes = members.map((m) => m.votes[p.id]).filter(Boolean);
          return (
            <div className="card box" key={p.id}>
              <div className="row">
                <b>{p.title}</b>
                <Badge
                  s={closed(p) ? "Closed" : me.votes[p.id] ? "Voted" : "Open"}
                />
              </div>
              {p.options.map((o, i) => {
                const count = votes.filter((v) => v.includes(i)).length;
                return (
                  <div
                    className="row bar"
                    key={o}
                    style={{ "--pct": (100 * count) / members.length + "%" }}
                  >
                    {o}
                    <b>{count}</b>
                  </div>
                );
              })}
              <div className="row">
                <small>
                  {votes.length} of {members.length} voted{" "}
                  {p.close && " · " + new Date(p.close).toLocaleString()}
                </small>
                {!closed(p) &&
                  btn(
                    me.votes[p.id] ? "Edit vote" : "Vote",
                    () =>
                      open(
                        p.title,
                        form(
                          (v, f) => {
                            const ids = f.getAll("vote").map(Number);
                            if (!ids.length) throw Error("Choose an option");
                            return mine({
                              votes: { ...me.votes, [p.id]: ids },
                            });
                          },
                          p.options.map((o, i) => (
                            <label key={i}>
                              <input
                                name="vote"
                                type={p.dates ? "checkbox" : "radio"}
                                value={i}
                                defaultChecked={me.votes[p.id]?.includes(i)}
                              />
                              {o}
                            </label>
                          )),
                          "Save vote",
                        ),
                      ),
                    "add",
                  )}
              </div>
              {host &&
                !closed(p) &&
                btn(
                  "Close poll",
                  () => run(() => modify("polls", { ...p, closed: true })),
                  "link",
                )}
              {host &&
                p.dates &&
                closed(p) &&
                btn("Set dates", () =>
                  open(
                    "Set dates",
                    p.options.map((o) =>
                      btn(o, () => {
                        let [start, end] = o.split(" → ");
                        tripForm({ ...t, start, end });
                      }),
                    ),
                  ),
                )}
            </div>
          );
        })}
        <h3>Tasks</h3>
        <div className="card box">
          {!tasks.length && "No tasks yet."}
          {tasks.map((i) => {
            let own = me.tasks.find((v) => v.id === i.id);
            return (
              <label className="row" key={i.id}>
                <input
                  type="checkbox"
                  checked={!!i.done}
                  disabled={i.by ? !own : !edit}
                  onChange={() =>
                    run(() =>
                      modify("tasks", { ...(own || i), done: !i.done }, !!own),
                    )
                  }
                />
                <span className="grow">
                  {i.done ? <s>{i.title}</s> : i.title}
                  <small>{i.due}</small>
                </span>
                {i.by || "Group"}
              </label>
            );
          })}
        </div>
      </>
    );
  }
  function people() {
    return (
      <>
        <div className="card box">
          {members.map((m, i) => (
            <div className="row person" key={i}>
              <Avatar name={m.name} />
              <b className="grow">
                {m === me ? "You" : m.name}
                {m === t.members[t.owner] && <small>Organizer</small>}
              </b>
              <Badge s={m.rsvp} />
            </div>
          ))}
        </div>
        {host && btn("Invite friends", inviteFriends)}
        {["Arrival", "Departure"].map((k) => (
          <React.Fragment key={k}>
            {section(
              k + "s",
              add(() =>
                entry("travel", {
                  id: uid(),
                  day: k === "Arrival" ? 1 : length(t),
                  time: "10:00",
                  kind: k,
                }),
              ),
            )}
            <div className="card box">
              {items
                .filter((i) => i.kind === k)
                .map((i) => (
                  <button
                    className="row person"
                    key={i.id}
                    onClick={() => details(i)}
                  >
                    <b>
                      Day {i.day} · {i.time}
                    </b>
                    <span className="grow">
                      {i.traveler} · {i.title}
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              <small>
                Pending information ·{" "}
                {
                  members.filter((m) => !m.travel.some((i) => i.kind === k))
                    .length
                }{" "}
                travelers
              </small>
            </div>
          </React.Fragment>
        ))}
        <a
          className="action"
          href="https://www.google.com/travel/flights"
          target="_blank"
          rel="noreferrer"
        >
          Find flights ↗
        </a>
      </>
    );
  }
  function trip() {
    const overview = tab == 0;
    return (
      <>
        <div className={"row top " + (overview ? "cover" : "")}>
          {overview && <Photo n={t.cover} />}
          <button className="circle" aria-label="Back" onClick={back}>
            <ChevronLeft />
          </button>
          {!overview && (
            <span className="grow">
              <strong>{t.name}</strong>
              <small>
                {dates(t)} · {t.place}
              </small>
            </span>
          )}
          <button
            className="circle"
            aria-label={overview ? "Share" : "Map"}
            onClick={() =>
              overview && host
                ? inviteFriends()
                : open(
                    "Trip map",
                    <>
                      {[
                        t.place,
                        ...daily.map(
                          (i) => i.address || i.title + " " + t.place,
                        ),
                      ]
                        .filter(Boolean)
                        .map((v, i) => (
                          <a
                            className="action"
                            key={i}
                            target="_blank"
                            rel="noreferrer"
                            href={maps(v)}
                          >
                            {v} ↗
                          </a>
                        ))}
                    </>,
                  )
            }
          >
            {overview && host ? <Share /> : <MapIcon />}
          </button>
        </div>
        {overview && (
          <div className="sheet">
            {header(t.name, <Badge s={t.status} />)}
            <p>
              {dates(t)} · {t.place}
            </p>
            {chips(t.vibes)}
            <div className="line attendance">
              {avatars(t)}
              {members.filter((m) => m.rsvp === "Going").length} going ·{" "}
              {members.filter((m) => m.rsvp === "Tentative").length} maybe
            </div>
            {t.status === "Idea" ? (
              btn("Start planning", () => tripForm(t), "primary")
            ) : (
              <div className="pair">
                {btn(
                  "RSVP · " + me.rsvp,
                  () =>
                    open(
                      "RSVP",
                      responses.map((s) =>
                        btn(s, () =>
                          run(() =>
                            mine(
                              { rsvp: s },
                              s === "Not going" ? "Trips" : null,
                            ),
                          ),
                        ),
                      ),
                    ),
                  "primary",
                )}
                {host && btn("Invite friends", inviteFriends)}
              </div>
            )}
          </div>
        )}
        {t.status !== "Idea" && (
          <div className="tabs">
            {tabs.map((s, i) =>
              btn(s, () => go(path(t, i, day)), i == tab ? "selected" : ""),
            )}
          </div>
        )}
        {overview ? (
          <>
            {section("Trip weather")}
            <div className="card box row">
              <Sun />
              <span className="grow">Forecast unavailable</span>
              <a
                href={
                  "https://www.google.com/search?q=" +
                  encodeURIComponent(t.place + " weather")
                }
                target="_blank"
                rel="noreferrer"
              >
                Weather ↗
              </a>
            </div>
            {section(
              "Trip details",
              edit && btn("Edit", () => tripForm(t), "link"),
            )}
            <div className="card box">
              <p>Destination · {t.place || "TBD"}</p>
              <p>Dates · {dates(t)}</p>
              <p>{t.description}</p>
              {t.stays.map((s) =>
                btn(s.title + " · Day " + s.day + " · " + s.time, () =>
                  details(s),
                ),
              )}
              {edit && btn("Add stay", () => entry("stays"), "link")}{" "}
              {btn("Travel", () => go(path(t, 3)), "link")}
            </div>
            <div className="grid">
              {btn("Ideas", () => list("ideas", "Ideas", true))}
              {btn("Private budget", () =>
                open(
                  "Private budget",
                  form(
                    async ({ budget }) => {
                      const profileUpdate = {
                        ...profile,
                        budgets: { ...profile.budgets, [id]: budget },
                      };
                      if (cloud) {
                        await rpc("profile", profileUpdate);
                        set({ ...db, profile: profileUpdate });
                      } else local({ ...db, profile: profileUpdate });
                      show(null);
                    },
                    <Field
                      name="budget"
                      label="My maximum budget (USD)"
                      type="number"
                      min="0"
                      value={profile.budgets?.[id]}
                    />,
                  ),
                ),
              )}
              {btn("Packing list", () => list("packing", "Packing list"))}
              {btn("Photo board & recap", () => go("recap/" + id))}
              {host && btn("Vote on dates", () => newPoll(true))}
              {host &&
                cloud &&
                btn("Revoke invite", () =>
                  run(async () => {
                    await rpc("revoke", t);
                    set(await rpc("load"));
                    notify("Previous invite revoked");
                  }),
                )}
            </div>
          </>
        ) : tab == 1 ? (
          itinerary()
        ) : tab == 2 ? (
          todo()
        ) : (
          people()
        )}
      </>
    );
  }
  function template([place, cover, vibes, plans]) {
    const x = { ...blank(), place, name: place + " getaway", cover, vibes };
    const entries = plans.split("|").map((title, i) => ({
      title,
      day: 1 + Math.floor(i / 2),
      id: uid(),
      kind: "Activity",
      time: i % 2 ? "15:00" : "10:00",
    }));
    const options = [...planning, ...next].filter(
      (a) => a.owner === user || a.mode === "Collaborate",
    );
    open(
      place,
      <>
        {form(
          (v, f) => {
            const picked = entries.filter((e) =>
              f.getAll("pick").includes(e.id),
            );
            if (!picked.length) throw Error("Select activities first");
            if (!v.destination || v.destination === "New trip")
              return tripForm({ ...x, plans: picked });
            const a = options[v.destination];
            return save(
              {
                ...a,
                plans: [
                  ...a.plans,
                  ...picked.map((p) => ({
                    ...p,
                    day: Math.min(p.day, length(a)),
                  })),
                ],
              },
              path(a, 1),
            );
          },
          <>
            {entries.map((p) => (
              <label key={p.id}>
                <input
                  name="pick"
                  type="checkbox"
                  value={p.id}
                  defaultChecked
                />{" "}
                Day {p.day} · {p.title}
              </label>
            ))}
            <label>
              Add to
              <select name="destination">
                <option>New trip</option>
                {options.map((a, i) => (
                  <option key={a.id} value={i}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </>,
          "Use selected activities",
        )}
        {btn("Save idea", () => tripForm({ ...x, plans: entries }, true))}
      </>,
    );
  }
  function explore() {
    const list = catalog.filter(
      (a) =>
        (filter === "For you" || filter === a[2]) &&
        search
          .toLowerCase()
          .split(/\s+/)
          .every((w) => a.join(" ").toLowerCase().includes(w)),
    );
    return (
      <>
        {header("Explore")}
        <div className="search row">
          <Search />
          <input
            placeholder="Where to next?"
            value={search}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <div className="line days">
          {["For you", "Foodie", "City", "Adventure"].map((v) =>
            btn(v, () => choose(v), filter === v ? "selected" : ""),
          )}
        </div>
        {section("Picked for your vibe")}
        {!list.length && <p>Try another city or vibe.</p>}
        <div className="shelf">
          {list.map((a) => (
            <div className="poster card" key={a[0]}>
              <button onClick={() => template(a)}>
                <Photo n={a[1]} />
                <span>
                  <strong>{a[0]}</strong>
                  <small>{a[3].split("|")[0]}</small>
                  <Badge s={a[2]} />
                </span>
              </button>
              <button
                aria-label={"Save " + a[0]}
                className="circle corner"
                onClick={() =>
                  tripForm(
                    { ...blank(), name: a[0], place: a[0], cover: a[1] },
                    true,
                  )
                }
              >
                <Bookmark />
              </button>
            </div>
          ))}
        </div>
        {section("Curated getaways")}
        {list
          .slice()
          .reverse()
          .map((a) => (
            <button
              key={a[0]}
              className="card row trip"
              onClick={() => template(a)}
            >
              <Photo cls="tile" n={a[1]} />
              <b className="grow">
                {a[3].split("|")[1]}
                <small>{a[0]}</small>
              </b>
              <ArrowUpRight />
            </button>
          ))}
      </>
    );
  }
  function calendar() {
    const year = month.slice(0, 4),
      first = new Date(month + "-01T12:00"),
      monthly = id === "month",
      start = monthly ? month + "-01" : year + "-01-01",
      last = monthly
        ? iso(new Date(+year, first.getMonth() + 1, 0))
        : year + "-12-31";
    const selected = active.filter((x) => x.start <= last && x.end >= start);
    const change = (n) => {
      first.setMonth(first.getMonth() + n * (monthly ? 1 : 12));
      monthSet(iso(first).slice(0, 7));
      setTarget(null);
    };
    return (
      <>
        {header(
          "Calendar",
          <div className="tabs">
            {btn("Year", () => go("Calendar"), !monthly ? "selected" : "")}
            {btn(
              "Month",
              () => go("Calendar/month"),
              monthly ? "selected" : "",
            )}
          </div>,
        )}
        <div className="card box">
          <svg viewBox="0 0 560 280">
            <path d={land} fill="#e0eae2" />
            {active.map((x) => {
              const a = catalog.find(
                (a) =>
                  x.place.toLowerCase().includes(a[0].toLowerCase()) ||
                  (a[1] === x.cover &&
                    x.id &&
                    x.owner === "demo" &&
                    [
                      "NYC girls’ trip",
                      "guatemala getaway",
                      "Lake Atitlán",
                    ].includes(x.name)),
              );
              if (!a) return null;
              const [cx, cy] = projection(a.slice(-2));
              return (
                <circle
                  key={x.id}
                  role="button"
                  tabIndex="0"
                  aria-label={x.name}
                  onKeyDown={(e) => e.key === "Enter" && go(path(x))}
                  onClick={() => go(path(x))}
                  cx={cx}
                  cy={cy}
                  r="7"
                  stroke="white"
                  fill={past.includes(x) ? "#1e3a33" : "#f27fa8"}
                />
              );
            })}
          </svg>
          <small>
            ● Past trips　<span className="link">● Coming up</span> · Known
            locations
          </small>
        </div>
        {section(
          monthly ? fmt(start, { month: "long", year: "numeric" }) : year,
          <div className="line">
            <button aria-label="Previous" onClick={() => change(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label="Next" onClick={() => change(1)}>
              <ChevronRight />
            </button>
          </div>,
        )}
        {monthly ? (
          <div className="month card">
            {[..."SMTWTFS"].map((v, i) => (
              <b key={i}>{v}</b>
            ))}
            {Array.from({ length: first.getDay() }, (_, i) => (
              <span key={i} />
            ))}
            {Array.from({ length: +last.slice(-2) }, (_, i) => {
              const d = shift(start, i);
              return btn(
                i + 1,
                () => setTarget(target === d ? null : d),
                target === d
                  ? "selected"
                  : selected.some((x) => x.start <= d && x.end >= d)
                    ? "pink"
                    : "",
              );
            })}
          </div>
        ) : (
          <div className="row card box">
            {[..."JFMAMJJASOND"].map((m, i) => (
              <button
                key={i}
                onClick={() => {
                  monthSet(year + "-" + String(i + 1).padStart(2, "0"));
                  setTarget(null);
                  go("Calendar/month");
                }}
              >
                {m}
              </button>
            ))}
          </div>
        )}
        {selected
          .filter(
            (x) =>
              !monthly || !target || (x.start <= target && target <= x.end),
          )
          .map(card)}
        {group(
          "Dates TBD",
          planning.filter((x) => !x.start),
        )}
        {planning.flatMap((x) =>
          x.polls
            .filter((p) => p.dates && !closed(p))
            .flatMap((p) =>
              p.options
                .filter((o) => o.slice(0, 10) <= last && o.slice(-10) >= start)
                .map((o) =>
                  btn("Proposed · " + x.name + " · " + o, () => go(path(x, 2))),
                ),
            ),
        )}
      </>
    );
  }
  function you() {
    const year = today.slice(0, 4),
      history = past.filter((x) => x.start.startsWith(year));
    const friends = [
      ...new Set(
        past
          .flatMap((x) => Object.values(x.members).map((m) => m.name))
          .filter((n) => n !== profile.name),
      ),
    ];
    return (
      <>
        <div className="row heading">
          <Avatar name={profile.name} />
          <div className="grow">
            <h1>{profile.name}</h1>
            {profile.city}
          </div>
          <button
            className="circle"
            aria-label="Settings"
            onClick={() => go("settings")}
          >
            <Settings />
          </button>
        </div>
        {chips(profile.vibes)}
        <div className="row card box">
          <b>{past.length} trips</b>
          <b>{new Set(past.map((x) => x.place)).size} destinations</b>
          <b>{friends.length} friends</b>
        </div>
        {section(year + " Travel Wrapped")}
        {history.length ? (
          <>
            {shelfBoard(history)}
            <div className="pair">
              <div className="card box">
                <b>Passport</b>
                {history.map((x) => (
                  <p key={x.id}>{x.place}</p>
                ))}
              </div>
              <div className="card box">
                <b>Travel buddies</b>
                <p>{friends.join(", ") || "No companions yet"}</p>
              </div>
            </div>
          </>
        ) : (
          <p>Complete a trip to start your Rewind.</p>
        )}
        {shelf()}
        {group("Saved ideas", ideas)}
      </>
    );
  }
  function shelfBoard(a) {
    return (
      <div className="grid">
        {a.map((x) => (
          <button
            key={x.id}
            className="memory"
            onClick={() => go("recap/" + x.id)}
          >
            <Photo n={x.cover} />
            <Badge s={x.place} />
          </button>
        ))}
      </div>
    );
  }
  function recap() {
    const photos = members.flatMap((m) => m.photos);
    return (
      <>
        <div className="row">
          <button className="circle" onClick={back} aria-label="Back">
            <ChevronLeft />
          </button>
          {btn(
            "Share recap",
            () =>
              share(
                [t.name, dates(t), t.place, me.memory].join("\n"),
                "Share recap",
              ),
            "add",
          )}
        </div>
        <h3 className="link">TRIP RECAP</h3>
        <h1>{t.name}</h1>
        <p>
          {dates(t)} · {length(t)} days · {members.length} travelers
        </p>
        <div className="collage">
          <Photo n={t.cover} />
          {[0, 1].map((i) =>
            photos[i] ? (
              <img className="snap" key={i} src={photos[i]} />
            ) : (
              <Photo key={i} n={(t.cover + i + 1) % 6} />
            ),
          )}
        </div>
        <div className="grid">
          {photos.slice(2).map((src, i) => (
            <img key={i} className="snap" src={src} />
          ))}
        </div>
        <div className="stats">
          <span className="pink">
            <b>{length(t)}</b> days
          </span>
          <span className="yellow">
            <b>{t.plans.length}</b> activities
          </span>
          <span>
            <b>{photos.length}</b> photos
          </span>
        </div>
        {btn("Export story", () =>
          open(
            "Export story",
            form(
              ({ choice, memory }) => exportStory(t, photos[+choice], memory),
              <>
                <label>
                  Image
                  <select name="choice">
                    <option value="-1">Cover</option>
                    {photos.map((_, i) => (
                      <option key={i} value={i}>
                        Photo {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <Field
                  label="Memory to include"
                  name="memory"
                  value={me.memory}
                />
              </>,
              "Download PNG",
            ),
          ),
        )}
        {members.map(
          (m, i) =>
            m.memory && (
              <p key={i}>
                {m.name} · {m.memory}
              </p>
            ),
        )}
        {form(
          async (v, f) => {
            let photos = [...me.photos];
            let file = f.get("photo");
            if (file.size) {
              if (
                file.size > 1000000 ||
                !/^image\/(jpeg|png|webp)$/.test(file.type)
              )
                throw Error("Choose a JPEG, PNG or WebP below 1 MB");
              photos.push(
                await new Promise((resolve, reject) => {
                  let reader = new FileReader();
                  reader.onload = () => resolve(reader.result);
                  reader.onerror = reject;
                  reader.readAsDataURL(file);
                }),
              );
            }
            await mine({ photos, memory: v.memory });
            notify("Memory saved");
          },
          <>
            <Field label="Favorite memory" name="memory" value={me.memory} />
            <Field
              label="Group photo (up to 1 MB)"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              name="photo"
            />
          </>,
          "Save memory",
        )}
        {btn("View trip", () => go(path(t)))}
      </>
    );
  }
  function settings() {
    return (
      <>
        {header("Settings", btn("Back", back, "link"))}
        <Install />
        {profileForm(profile)}
        {group(
          "Archived and cancelled",
          trips.filter((x) => ["Archived", "Cancelled"].includes(x.status)),
        )}
        {cloud ? (
          btn("Sign out", () =>
            run(async () => {
              const { error } = await cloud.auth.signOut({ scope: "local" });
              if (error) throw error;
              location.replace(base);
            }),
          )
        ) : (
          <p>Local demo · Your edits stay in this browser.</p>
        )}
      </>
    );
  }
  const screens = {
    Trips: home,
    Calendar: calendar,
    Explore: explore,
    You: you,
    settings,
    past: () => group("Past trips", past),
    trip: t && !declined.includes(t) ? trip : home,
    recap: t && !declined.includes(t) ? recap : home,
  };
  const current = ["trip", "recap", "past"].includes(page)
    ? "Trips"
    : page === "settings"
      ? "You"
      : page;
  return (
    <>
      <header>
        <div className="row wrap">
          <nav>
            {nav.map(([name, Icon], i) => (
              <button
                key={name}
                aria-label={name}
                className={i === 2 ? "plane" : current === name ? "active" : ""}
                onClick={() => (i === 2 ? addMenu() : go(name))}
              >
                <Icon />
                {i !== 2 && name}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main
        className={
          ["trip", "recap", "Calendar", "settings"].includes(page)
            ? "small"
            : ""
        }
      >
        {(screens[page] || home)()}
        {!cloud && <footer>Local demo · Saved on this device</footer>}
      </main>
      {modal && (
        <Sheet key={modal.title} title={modal.title} close={() => show(null)}>
          {modal.content}
          {alert}
        </Sheet>
      )}
      {!modal && alert}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
