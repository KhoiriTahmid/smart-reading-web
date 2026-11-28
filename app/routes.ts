import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  index("routes/landing.tsx"),
  route("about", "routes/about.tsx"),
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),
  route("forgot-password", "routes/forgot-password.tsx"),
  route("reset-password", "routes/reset-password.tsx"),
  route("logout", "routes/logout.tsx"),
  layout("routes/_layout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("history", "routes/history.tsx"),
    route("ocr-tts", "routes/ocr-tts.tsx"),
    route("devices", "routes/devices.tsx"),
    route("users", "routes/users.tsx"),
    route("roles", "routes/roles.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
] satisfies RouteConfig;
