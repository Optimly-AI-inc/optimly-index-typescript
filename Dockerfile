# syntax=docker/dockerfile:1
#
# Build and test image for the TypeScript client. The host needs only Docker.
#
# The Node line is pinned to the current LTS (26 "Lithium"). Node 26 runs
# TypeScript directly, so the suite needs no transpile step and no test runner.
FROM node:26-alpine

ENV npm_config_update_notifier=false \
    npm_config_fund=false \
    npm_config_audit=false

WORKDIR /src

# Dependency layer first, keyed on the manifests alone.
COPY package.json ./
RUN npm install

COPY . .

# Type-check the sources, build the declarations, then run the tests from the
# TypeScript sources — a stale `dist/` cannot make the suite pass.
RUN npm run typecheck && npm run build

CMD ["node", "--test", "test/*.test.ts"]
