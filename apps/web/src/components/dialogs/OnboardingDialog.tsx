import { useState } from "react";
import { profileFromForm } from "../../domain/profile";
import { Mic, ScanLine, ArrowRight } from "lucide-react";
import { PearMascot } from "../PearMascot";

import type { AppController } from "../../hooks/useAppController";
export function OnboardingDialog({ app }: { app: AppController }) {
  const { state, commit } = app;
  const [confirmed, setConfirmed] = useState(
    app.session?.mode !== "account" ||
      state.settings.profileConfirmed === true,
  );
  const [profileError, setProfileError] = useState("");
  if (confirmed && state.settings.onboarded) return null;
  if (!confirmed)
    return (
      <section className="welcome-screen welcome-profile">
        <span className="section-eyebrow">Привет, это Полка</span>
        <h1>Как тебя называть?</h1>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            try {
              const profile = profileFromForm(
                new FormData(event.currentTarget),
              );
              if (!profile.name)
                throw new Error("Укажи имя, чтобы продолжить.");
              await commit({
                ...state,
                settings: { ...state.settings, profileConfirmed: true },
                profile: {
                  ...state.profile,
                  ...profile,
                  heightCm: profile.heightCm,
                  weightKg: profile.weightKg,
                },
              });
              setConfirmed(true);
            } catch (error) {
              setProfileError(
                error instanceof Error
                  ? error.message
                  : "Не удалось сохранить профиль",
              );
            }
          }}
        >
          <label>
            Имя
            <input
              name="name"
              required
              maxLength={60}
              autoComplete="given-name"
              defaultValue={
                state.profile?.name ||
                (app.session?.mode === "account"
                  ? app.session.user.displayName.slice(0, 60)
                  : "")
              }
            />
          </label>
          <div className="fields">
            <label>
              Рост, см
              <input
                name="heightCm"
                type="text"
                inputMode="decimal"
                placeholder="По желанию"
                defaultValue={state.profile?.heightCm ?? ""}
              />
            </label>
            <label>
              Вес, кг
              <input
                name="weightKg"
                type="text"
                inputMode="decimal"
                placeholder="По желанию"
                defaultValue={state.profile?.weightKg ?? ""}
              />
            </label>
          </div>
          {profileError && (
            <p className="notice error" role="alert">
              {profileError}
            </p>
          )}
          <button type="submit" className="primary" disabled={app.saving}>
            Продолжить <ArrowRight size={18} />
          </button>
        </form>
      </section>
    );
  return (
    <section className="welcome-screen" aria-labelledby="welcome-title">
      <div className="welcome-illustration" aria-hidden="true">
        <div className="welcome-fridge-scene">
          <svg viewBox="0 0 280 160" aria-hidden="true">
            <ellipse cx="145" cy="148" rx="102" ry="5" fill="#dbe3c8" />
            <g strokeLinejoin="round" strokeWidth="3" stroke="#69836d">
              <rect x="123" y="12" width="87" height="132" rx="12" fill="#bdd1ac" />
              <rect x="131" y="20" width="71" height="115" rx="7" fill="#fff7de" />
              <path d="M136 65h61m-61 36h61" stroke="#b1bda0" strokeLinecap="round" />
              <path d="M146 59V38l4-7h10l4 7v21z" fill="#faf6e9" />
              <path d="M150 31h10m-13 12h16" stroke="#91aaa0" />
              <path d="M156 85h29q-2 14-14 14t-15-14Z" fill="#e5aa80" />
              <g strokeWidth="1.5">
                <path d="m174 46 2 17h15l2-17z" fill="#faf6e9" />
                <rect x="172" y="43" width="23" height="5" rx="2" fill="#7faac0" />
                <path d="M177 52h13v6h-13z" fill="#c6dce2" stroke="none" />
                <ellipse cx="141" cy="93" rx="4" ry="6" fill="#f3dcc0" />
                <ellipse cx="149" cy="92" rx="4" ry="7" fill="#fff2d6" />
                <path d="m135 95 2 5h16l2-5z" fill="#cdba99" />
                <path d="m137 120 18-8 9 5-26 8z" fill="#ffe59a" />
                <path d="m138 125 26-8v10l-26 5z" fill="#edc565" />
                <g fill="#c89d50" stroke="none"><circle cx="145" cy="126" r="1.4"/><circle cx="157" cy="122" r="1.6"/></g>
                <g transform="rotate(-14 184 124)">
                  <rect x="170" y="119" width="23" height="7" rx="3.5" fill="#82a66b" />
                  <rect x="174" y="125" width="23" height="6" rx="3" fill="#699361" />
                  <path d="m175 122 8-1m-2 7h8" stroke="#b3c58a" strokeLinecap="round" />
                </g>
              </g>
              <path d="m209 18 28 9q5 2 5 8v108q0 7-6 5l-27-10z" fill="#e3ebd1" />
              <path d="m216 71 18 5m-18 25 18 5" stroke="#acbf9f" />
            </g>
          </svg>
          <PearMascot message={null} />
        </div>
      </div>
      <h1 id="welcome-title">Разберём холодильник?</h1>
      <p>Назови несколько продуктов, которые есть дома. Полка уточнит количество и покажет список для подтверждения.</p>
      <div className="welcome-actions">
        <button className="primary" onClick={() => app.setModal("voice")}>
          <Mic size={20} /> Назвать продукты голосом <ArrowRight size={18} />
        </button>
        <button
          className="primary cancel-action"
          onClick={() => app.setModal("receipt")}
        >
          <ScanLine size={20} /> Добавить по чеку
        </button>
      </div>
    </section>
  );
}
