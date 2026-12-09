// Prints a reviewable Management API payload. No network calls or credentials.
import { readFile } from "node:fs/promises";
import { providerTemplate } from "./render.mjs";
const origin = process.argv[2] ?? "";
if (!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)) throw Error("Supply the exact isolated HTTPS preview origin.");
const template = name => readFile(new URL("../../staging/auth-mail/" + name + ".html", import.meta.url), "utf8");
const settings = {
  site_url: origin,
  uri_allow_list: origin + "/account/accept",
  disable_signup: true,
  external_anonymous_users_enabled: false,
  external_email_enabled: true,
  mailer_autoconfirm: false,
  mailer_otp_exp: 900,
  jwt_exp: 900,
  refresh_token_rotation_enabled: true,
  security_refresh_token_reuse_interval: 10,
  smtp_host: "smtp.gmail.com", smtp_port: "587", smtp_user: "contact@fakturas.com",
  smtp_admin_email: "contact@fakturas.com", smtp_sender_name: "FAKTURAS", smtp_max_frequency: 60,
  rate_limit_email_sent: 6, rate_limit_verify: 10, rate_limit_token_refresh: 60,
  rate_limit_otp: 10,
  mailer_subjects_invite: providerTemplate("confirmation", true, "subject"),
  mailer_templates_invite_content: await template("invite"),
  mailer_subjects_recovery: providerTemplate("recovery", true, "subject"),
  mailer_templates_recovery_content: await template("recovery"),
  mailer_notifications_password_changed_enabled: true,
  mailer_subjects_password_changed_notification: providerTemplate("security", true, "subject"),
  mailer_templates_password_changed_notification_content: await template("password_changed"),
};
process.stdout.write(JSON.stringify(settings, null, 2) + "\n");
