import { defineRailway, project, service } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "backend";
export default defineRailway(() => {
  const backend = service("backend", {
    build: { buildEnvironment: "V3", builder: "DOCKERFILE", dockerfilePath: "docker/production/Dockerfile" },
    healthcheck: "/up",
    healthcheckTimeout: 120,
    preDeploy: "php artisan migrate --force",
    replicas: { "iad": 1 },
  });

  return project("reloop-tech", {
    variables: { managed: false },
    resources: [backend],
  });
});
