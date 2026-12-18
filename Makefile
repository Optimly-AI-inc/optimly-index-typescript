# Every target runs in Docker. The host needs Docker and nothing else — no
# Node, no node_modules, no global tooling. That keeps the build reproducible
# and stops this repository from writing anything outside the checkout.
IMAGE  := optimly-index-typescript-dev
DOCKER := docker
# The anonymous volume keeps the image's node_modules visible after the
# checkout is bind-mounted over /src; without it the host's (absent) directory
# would mask the dependencies the image installed.
NODE   := $(DOCKER) run --rm -v "$(CURDIR)":/src -v /src/node_modules -w /src $(IMAGE)

.PHONY: help build test typecheck pack publish check shell clean

help: ## Show this help
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk -F':.*?## ' '{printf "  %-10s %s\n", $$1, $$2}'

build: ## Build the Docker image (type-check and library build happen in it)
	$(DOCKER) build -t $(IMAGE) .

test: build ## Run the test suite
	$(NODE) node --test test/*.test.ts

typecheck: build ## Type-check without emitting
	$(NODE) npm run typecheck

pack: build ## Build the npm tarball; verifies dist/ is included
	$(NODE) npm pack --dry-run --json

# Publishing must run in the image: the host has no node_modules (by design), so
# a host `npm publish` fails at prepack with "tsc: command not found". The
# mounted ~/.npmrc supplies the token for the bootstrap publish; once Trusted
# Publishing is configured, the CI workflow publishes without one.
publish: build ## Publish the package to npm (needs ~/.npmrc; pass ARGS=--dry-run to test)
	$(DOCKER) run --rm -v "$(CURDIR)":/src -v /src/node_modules -v "$(HOME)/.npmrc":/root/.npmrc:ro -w /src $(IMAGE) npm publish $(ARGS)

check: build ## The full gate CI runs: type-check, build, tests
	$(NODE) sh -c 'npm run typecheck && node --test test/*.test.ts'

shell: build ## Interactive shell in the image
	$(DOCKER) run --rm -it -v "$(CURDIR)":/src -v /src/node_modules -w /src $(IMAGE) sh

clean: ## Remove the local image
	-$(DOCKER) rmi $(IMAGE)
