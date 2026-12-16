import { useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  BellRing,
  CircleHelp,
  FileText,
  Info,
  KeyRound,
  LogOut,
  Phone,
  Trophy,
  Type,
  UserRound,
  Wallet,
  Tractor,
} from "lucide-react";
import { LanguageIcon } from "../../ui/LanguageIcon";
import { LANGUAGE_CATALOG } from "@/services/store";
import { initials } from "@/lib/format";
import { Sheet } from "@/d3/ui/Sheet";
import { Switch, Toggle } from "@/d3/ui/Controls";
import { useToast } from "@/d3/ui/Toast";
import { SPRING_SOFT } from "@/d3/motion/tokens";
import { Screen } from "../../layout/Screen";
import { Button } from "../../ui/Button";
import { Row, RowGroup } from "../../ui/Blocks";
import { Ring } from "../../ui/Kit";
import {
  TEXT_SIZES,
  didi,
  useAccount,
  useDidi,
  type TextSize,
} from "../../store";
import { FM_PROFILE } from "../../data/fm";
import { useNav } from "../../nav";
import { profilePct } from "./profileCompletion";
import s from "./Profile.module.css";

export const VERIFY_LABEL = {
  none: "Not verified",
  submitted: "In review",
  verified: "Verified",
} as const;
export const VERIFY_TONE = {
  none: "warning",
  submitted: "info",
  verified: "success",
} as const;

export default function Profile() {
  const nav = useNav();
  const p = useDidi((st) => st.profile);
  const v = useDidi((st) => st.verification);
  const notify = useDidi((st) => st.prefs.notifications);
  const toast = useToast();
  const lang = useDidi((st) => st.session.language);
  const unread = useDidi((st) => st.unread.length);
  const text = useDidi((st) => st.prefs.text);
  const [logout, setLogout] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const fm = useAccount() === "farm-manager";
  const pct = profilePct(p, v);
  const langName =
    LANGUAGE_CATALOG.find((l) => l.code === lang)?.native ?? "English";

  return (
    <Screen
      title="Profile"
      variant="masthead"
      tabRoot
      kicker={fm ? FM_PROFILE.role : "Kisani Didi"}
      deck="Your details, settings and help."
    >
      <div className={s.page}>
        <motion.button
          type="button"
          className={s.card}
          onClick={() => nav("/profile/me")}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SOFT}
        >
          {fm ? (
            <>
              <span className={s.photo}>{initials(FM_PROFILE.name)}</span>
              <span className={s.cardText}>
                <strong>{FM_PROFILE.name}</strong>
                <span>
                  {FM_PROFILE.role} · {FM_PROFILE.id}
                </span>
              </span>
            </>
          ) : (
            <>
              <span className={s.photo}>
                {p.photo ? <img src={p.photo} alt="" /> : initials(p.name)}
              </span>
              <span className={s.cardText}>
                <strong>{p.name}</strong>
                <span>
                  {p.role} · {p.partnerId}
                </span>
                <span className={s.manager}>
                  <small>Farm manager</small>
                  {p.farmManager.name}
                </span>
              </span>
              <Ring
                value={pct}
                size={56}
                stroke={5}
                label={`Profile ${pct}% complete`}
                tone={pct === 100 ? "green" : "clay"}
              />
            </>
          )}
        </motion.button>

        <RowGroup title="Account">
          <Row
            icon={<UserRound aria-hidden />}
            title="My profile"
            subtitle={fm ? undefined : `${pct}% complete`}
            to="/profile/me"
          />
          <Row
            icon={<BellRing aria-hidden />}
            title="Notifications"
            subtitle={notify ? "Tasks, bookings, payments" : "Off"}
            trailing={
              <Switch
                checked={notify}
                onChange={(on) => (
                  didi.setNotifications(on),
                  toast({
                    message: on
                      ? "Notifications turned on"
                      : "Notifications turned off",
                    tone: "info",
                  })
                )}
                label="Notifications"
              />
            }
          />
          <Row
            icon={<LanguageIcon aria-hidden />}
            title="Change language"
            value={langName}
            to="/profile/language"
          />
          <Row
            icon={<KeyRound aria-hidden />}
            title="Change password"
            to="/profile/password"
          />
          <Row
            icon={<Type aria-hidden />}
            title="Text size"
            value={TEXT_SIZES.find((t) => t.value === text)?.label}
            onClick={() => setTextOpen(true)}
          />
          {fm && (
            <Row
              icon={<Bell aria-hidden />}
              title="Notification inbox"
              value={unread ? `${unread} new` : undefined}
              to="/notifications"
            />
          )}
        </RowGroup>
        {!fm && (
          <RowGroup title="My work">
            <Row
              icon={<Tractor aria-hidden />}
              title="Bookings"
              to="/bookings"
            />
            <Row
              icon={<Wallet aria-hidden />}
              title="My transactions"
              to="/transactions"
            />
            <Row
              icon={<Trophy aria-hidden />}
              title="Leaderboard"
              to="/leaderboard"
            />
            <Row
              icon={<Bell aria-hidden />}
              title="Notification inbox"
              value={unread ? `${unread} new` : undefined}
              to="/notifications"
            />
          </RowGroup>
        )}
        <RowGroup title="Help">
          <Row
            icon={<CircleHelp aria-hidden />}
            title="FAQs"
            to="/profile/faqs"
          />
          <Row
            icon={<Phone aria-hidden />}
            title="Contact us"
            to="/profile/contact"
          />
        </RowGroup>
        <RowGroup title="About">
          <Row
            icon={<Info aria-hidden />}
            title="About us"
            to="/profile/info/about"
          />
          <Row
            icon={<FileText aria-hidden />}
            title="Privacy policy"
            to="/profile/info/privacy"
          />
          <Row
            icon={<FileText aria-hidden />}
            title="Terms & conditions"
            to="/profile/info/terms"
          />
        </RowGroup>
        <RowGroup>
          <Row
            icon={<LogOut aria-hidden />}
            title="Log out"
            danger
            onClick={() => setLogout(true)}
            chevron={false}
          />
        </RowGroup>
        <p className={s.version}>Kisani Partner · Version 1.0</p>
      </div>

      <Sheet
        open={textOpen}
        onClose={() => setTextOpen(false)}
        kicker="Display"
        title="Text size"
      >
        <div className="fj3-stack" style={{ ["--gap" as string]: "16px" }}>
          <Toggle
            label="Text size"
            value={text}
            onChange={(t: TextSize) => didi.setText(t)}
            options={TEXT_SIZES}
          />
          <p className={s.preview}>
            Tasks, farmers and attendance will use this size.
          </p>
          <Button block onClick={() => setTextOpen(false)}>
            Done
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={logout}
        onClose={() => setLogout(false)}
        variant="dialog"
        tone="danger"
        icon={<LogOut aria-hidden />}
        title="Log out?"
        description="Your saved progress stays on this phone. You’ll need your User ID and password, or an OTP, to log in again."
        footer={
          <div className="fj3-stack" style={{ ["--gap" as string]: "8px" }}>
            <Button
              block
              variant="danger"
              onClick={() => (
                didi.signOut(),
                setLogout(false),
                nav("/login", { replace: true })
              )}
            >
              Log out
            </Button>
            <Button block variant="ghost" onClick={() => setLogout(false)}>
              Cancel
            </Button>
          </div>
        }
      />
    </Screen>
  );
}
