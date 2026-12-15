import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  // below: first is path, and second is file
  route("/auth", "routes/auth.tsx"),
  layout("routes/protected.tsx", [
    route("/upload", "routes/upload.tsx"),
    route("/resume/:id", "routes/resume.tsx"),
    route("/wipe", "routes/wipe.tsx"),
  ]),
] satisfies RouteConfig;
