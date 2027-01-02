"use client";

import { safely } from "@/lib/net";
import { useEffect, useState, useTransition } from "react";
import {
  captainAddPlayer,
  captainEmailAllUnsigned,
  captainEmailInvite,
  captainRemovePlayer,
  captainUpdatePlayer,
} from "@/app/captain/actions";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { ImageInput } from "./image-input";
import { ActionForm, Field, Submit } from "./forms";

export type RosterPlayer = {
  id: number;
  firstName: string;
  lastName: string;
  number: number | null;
  position: string | null;
  phone: string | null;
  email: string | null;
  photo: string | null;
  emailedAt: string | null;
  captain: boolean;
  signedAt: string | null;
  link: string;
};

const POSITIONS = [
  ["", "—"],
  ["GK", "Goalkeeper"],
  ["DEF", "Defender"],
  ["MID", "Midfielder"],
  ["FWD", "Forward"],
] as const;

const digits = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `1${d}` : d;
};

export function CaptainRoster({
  token,
  team,
  roster,
  max,
  hasCaptain,
  captainName,
  captainEmail,
  mailReady,
}: {
  token: string;
  team: { name: string; season: string };
  roster: RosterPlayer[];
  max: number;
  hasCaptain: boolean;
  captainName: string | null;
  captainEmail: string | null;
  mailReady: boolean;
}) {
  const message = (p: RosterPlayer) =>
    `Hi ${p.firstName}! You're on ${team.name} for Wise SFL ${team.season}. Please sign your player waiver before our first match (takes 2 minutes). This link is just for you: ${p.link}`;
  const unsigned = roster.filter((p) => !p.signedAt);
  const allLinks = `${team.name}: Wise SFL waivers. Find your name and tap YOUR link (it's personal, don't sign for anyone else):\n\n${unsigned
    .map(
      (p) =>
        `${p.number != null ? `#${p.number} ` : ""}${p.firstName} ${p.lastName}: ${p.link}`,
    )
    .join("\n")}`;
  const [captainFirst, ...captainRest] = (
    !hasCaptain && roster.length === 0 && captainName ? captainName : ""
  ).split(" ");

  const addForm = (
    <>
      {roster.length < max ? (
        <section id="add-player" className="card scroll-mt-24 p-5 sm:p-6">
          <h2 className="display text-2xl">
            {roster.length === 0 ? "Start with yourself" : "Add a player"}
          </h2>
          <ActionForm
            action={captainAddPlayer.bind(null, token)}
            resetOnSuccess
            className="mt-4"
          >
            <div className="grid grid-cols-6 gap-3">
              <Field label="First name" className="col-span-3">
                <input
                  className="input"
                  name="firstName"
                  required
                  autoComplete="off"
                  autoCapitalize="words"
                  defaultValue={captainFirst}
                />
              </Field>
              <Field label="Last name" className="col-span-3">
                <input
                  className="input"
                  name="lastName"
                  required
                  autoComplete="off"
                  autoCapitalize="words"
                  defaultValue={captainRest.join(" ")}
                />
              </Field>
              <Field label="Shirt #" className="col-span-2">
                <input
                  className="input text-center"
                  name="number"
                  inputMode="numeric"
                  pattern="[0-9]{1,2}"
                  maxLength={2}
                  required
                />
              </Field>
              <Field label="Position" className="col-span-4">
                <select className="input" name="position" defaultValue="">
                  {POSITIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Email"
                className="col-span-6 sm:col-span-3"
                hint={
                  mailReady
                    ? "We email them their waiver link."
                    : "For their waiver link and league updates."
                }
              >
                <input
                  className="input"
                  name="email"
                  type="email"
                  required
                  autoComplete="off"
                  placeholder="name@email.com"
                  defaultValue={roster.length === 0 ? (captainEmail ?? "") : ""}
                />
              </Field>
              <Field
                label="Mobile (optional)"
                className="col-span-6 sm:col-span-3"
                hint="To send their link by WhatsApp or text."
              >
                <input
                  className="input"
                  name="phone"
                  type="tel"
                  autoComplete="off"
                  placeholder="902-555-0123"
                />
              </Field>
              <div className="col-span-6">
                <ImageInput
                  name="photo"
                  label="Photo (optional)"
                  round
                  edit="photo"
                  hint="A clear face photo. Shown on the site once they have signed their waiver. Choose carefully: once saved, only the league can change it."
                />
              </div>
            </div>
            {mailReady && roster.length > 0 && (
              <input type="hidden" name="sendNow" value="on" />
            )}
            {!hasCaptain && (
              <label className="mt-4 flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-3 text-sm font-medium">
                <input
                  type="checkbox"
                  name="isCaptain"
                  defaultChecked={roster.length === 0}
                  className="size-5 accent-[#FFC21A]"
                />
                This is me, the captain
              </label>
            )}
            <Submit className="mt-4 w-full py-3.5">+ Add to roster</Submit>
          </ActionForm>
        </section>
      ) : (
        <p className="rounded-2xl border border-gold/40 bg-gold/5 px-5 py-4 text-sm text-gold">
          Your roster is full ({max} players). Remove an unsigned player to add
          someone else.
        </p>
      )}
    </>
  );
  const list = (
    <>
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="display text-2xl">
            Roster{" "}
            <span className="text-muted">
              {roster.length}/{max}
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {roster.length > 0 && roster.length < max && (
              <a href="#add-player" className="btn-gold btn-sm">
                + Add player
              </a>
            )}
            {mailReady && unsigned.some((p) => p.email && !p.captain) && (
              <EmailAll
                token={token}
                n={unsigned.filter((p) => p.email && !p.captain).length}
              />
            )}
            {unsigned.length > 1 && (
              <CopyButton
                text={allLinks}
                label="Copy all links for the group chat"
              />
            )}
          </div>
        </div>
        <ul className="space-y-2">
          {roster.map((p) => (
            <Row
              key={p.id}
              p={p}
              token={token}
              message={message(p)}
              mailReady={mailReady}
            />
          ))}
          {roster.length === 0 && (
            <li className="rounded-2xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted">
              No players yet. Add yourself first, then your teammates.
            </li>
          )}
        </ul>
      </section>
    </>
  );

  // New roster: the form comes first. Once players are in, the roster leads and the form sits below it.
  return (
    <div className="space-y-6">
      {roster.length === 0 ? (
        <>
          {addForm}
          {list}
        </>
      ) : (
        <>
          {list}
          {addForm}
        </>
      )}
    </div>
  );
}

function EmailAll({ token, n }: { token: string; n: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  return (
    <span className="flex flex-col items-end">
      <button
        type="button"
        disabled={pending}
        className="btn-gold btn-sm"
        onClick={() => {
          if (
            !window.confirm(
              `Email ${n} player${n === 1 ? "" : "s"} who haven't signed their personal waiver link?`,
            )
          )
            return;
          start(async () =>
            setMsg(
              (await safely(() => captainEmailAllUnsigned(token))) ?? null,
            ),
          );
        }}
      >
        {pending ? "Sending…" : `✉ Email all unsigned (${n})`}
      </button>
      {msg && (
        <span
          className={cn(
            "mt-1 text-xs",
            msg.error ? "text-red-300" : "text-green-400",
          )}
        >
          {msg.error ?? msg.ok}
        </span>
      )}
    </span>
  );
}

function Row({
  p,
  token,
  message,
  mailReady,
}: {
  p: RosterPlayer;
  token: string;
  message: string;
  mailReady: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [mailMsg, setMailMsg] = useState<{
    ok?: string;
    error?: string;
  } | null>(null);
  useEffect(() => setCanShare("share" in navigator), []);
  const wa = `https://wa.me/${p.phone ? digits(p.phone) : ""}?text=${encodeURIComponent(message)}`;
  const sms = p.phone
    ? `sms:${p.phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(message)}`
    : null;

  return (
    <li
      className={cn(
        "overflow-hidden rounded-2xl border bg-surface",
        p.signedAt ? "border-win/25" : "border-line",
      )}
    >
      <div className="flex items-center gap-3 p-3 sm:p-4">
        {p.photo ? (
          <span className="relative size-12 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.photo}
              alt=""
              className={cn(
                "size-12 rounded-xl object-cover ring-2",
                p.signedAt ? "ring-win/40" : "ring-line-2",
              )}
            />
            {p.number != null && (
              <span className="absolute -bottom-1 -right-1 grid min-w-5 place-items-center rounded-md bg-ink px-1 font-display text-sm leading-5 text-fg ring-1 ring-line-2">
                {p.number}
              </span>
            )}
          </span>
        ) : (
          <span
            className={cn(
              "grid size-12 shrink-0 place-items-center rounded-xl font-display text-2xl",
              p.signedAt ? "bg-win/15 text-green-400" : "bg-surface-3 text-fg",
            )}
          >
            {p.number ?? "–"}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate font-semibold">
            {p.firstName} {p.lastName}
            {p.captain && (
              <span className="rounded bg-gold px-1.5 text-[10px] font-bold text-ink">
                C
              </span>
            )}
          </p>
          <p className="truncate text-xs text-muted">
            {p.signedAt ? (
              <span className="text-green-400">✓ Signed {p.signedAt}</span>
            ) : (
              <span className="text-amber-300">Waiting for signature</span>
            )}
            {p.position && ` · ${p.position}`}
            {!p.signedAt && p.emailedAt && ` · emailed ${p.emailedAt}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((e) => !e)}
          className="btn-ghost btn-sm shrink-0"
          aria-expanded={editing}
        >
          {editing ? "Close" : "Edit"}
        </button>
      </div>

      {!p.signedAt && p.captain && (
        <div className="border-t border-line bg-surface-2/50 px-3 py-2.5 sm:px-4">
          <a href={p.link} className="btn-gold btn-sm w-full justify-center">
            Sign my own waiver now →
          </a>
        </div>
      )}
      {!p.signedAt && !p.captain && (
        <div className="flex flex-wrap gap-2 border-t border-line bg-surface-2/50 px-3 py-2.5 sm:px-4">
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className="btn-sm inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 font-semibold text-[#0b2e17]"
          >
            <WaIcon /> WhatsApp
          </a>
          {sms && (
            <a href={sms} className="btn-ghost btn-sm">
              Text
            </a>
          )}
          {mailReady && p.email && (
            <button
              type="button"
              disabled={pending}
              className="btn-ghost btn-sm"
              title={p.email}
              onClick={() =>
                start(async () =>
                  setMailMsg(
                    (await safely(() => captainEmailInvite(token, p.id))) ??
                      null,
                  ),
                )
              }
            >
              {pending ? "Sending…" : "✉ Email"}
            </button>
          )}
          <CopyButton text={p.link} label="Copy link" />
          {canShare && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => navigator.share({ text: message }).catch(() => {})}
            >
              Share…
            </button>
          )}
          {mailMsg && (
            <span
              className={cn(
                "basis-full text-xs",
                mailMsg.error ? "text-red-300" : "text-green-400",
              )}
            >
              {mailMsg.error ?? mailMsg.ok}
            </span>
          )}
        </div>
      )}

      {editing && (
        <div className="border-t border-line p-4">
          <ActionForm action={captainUpdatePlayer.bind(null, token, p.id)}>
            <div className="grid grid-cols-6 gap-3">
              <Field label="First name" className="col-span-3">
                <input
                  className="input"
                  name="firstName"
                  defaultValue={p.firstName}
                  required
                  autoCapitalize="words"
                />
              </Field>
              <Field label="Last name" className="col-span-3">
                <input
                  className="input"
                  name="lastName"
                  defaultValue={p.lastName}
                  required
                  autoCapitalize="words"
                />
              </Field>
              {p.signedAt && (
                <p className="col-span-6 -mt-1 text-xs text-subtle">
                  Fix spelling or nicknames here. Their signed waiver keeps the
                  name they signed with; for a different person, add a new
                  player.
                </p>
              )}
              <Field label="Shirt #" className="col-span-2">
                <input
                  className="input text-center"
                  name="number"
                  inputMode="numeric"
                  pattern="[0-9]{1,2}"
                  maxLength={2}
                  required
                  defaultValue={p.number ?? ""}
                />
              </Field>
              <Field label="Position" className="col-span-4">
                <select
                  className="input"
                  name="position"
                  defaultValue={p.position ?? ""}
                >
                  {POSITIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              {!p.signedAt && (
                <>
                  <Field label="Email" className="col-span-6 sm:col-span-3">
                    <input
                      className="input"
                      name="email"
                      type="email"
                      required
                      defaultValue={p.email ?? ""}
                    />
                  </Field>
                  <Field
                    label="Mobile (optional)"
                    className="col-span-6 sm:col-span-3"
                  >
                    <input
                      className="input"
                      name="phone"
                      type="tel"
                      defaultValue={p.phone ?? ""}
                    />
                  </Field>
                </>
              )}
              <div className="col-span-6">
                {p.photo ? (
                  <>
                    <span className="label">Photo</span>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.photo} alt="" className="size-16 shrink-0 rounded-full border border-line-2 object-cover" />
                      <p className="text-xs text-subtle">
                        Photos can&apos;t be changed or removed once saved. Need a different one{!p.signedAt && ", or to remove this player"}?{" "}
                        <a href="/contact" target="_blank" className="text-gold underline">
                          Ask the league
                        </a>
                        .
                      </p>
                    </div>
                  </>
                ) : (
                  <ImageInput
                    name="photo"
                    label="Photo (optional)"
                    round
                    edit="photo"
                    hint="Choose carefully: once saved, only the league can change it."
                  />
                )}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Submit variant="ghost">Save</Submit>
              {!p.signedAt && !p.photo && (
                <button
                  type="button"
                  disabled={pending}
                  className="btn-danger ml-auto"
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Remove ${p.firstName} ${p.lastName} from the roster? Their link will stop working.`,
                      )
                    )
                      return;
                    start(async () => {
                      const r = await safely(() =>
                        captainRemovePlayer(token, p.id),
                      );
                      setError(r?.error ?? null);
                    });
                  }}
                >
                  {pending ? "Removing…" : "Remove player"}
                </button>
              )}
            </div>
            {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
          </ActionForm>
        </div>
      )}
    </li>
  );
}

const WaIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" />
  </svg>
);
