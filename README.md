# optimly (TypeScript)

Read-only client for the public [Optimly Brand Index](https://optimly.ai).

Status: **scaffold**. The HTTP client lands next; today the package only
exports `hello()`, `BASE_URL` and `VERSION` so the build and test pipeline is
exercisable.

## Development

The host needs Docker and nothing else — no Node, no `node_modules`:

```sh
make check     # type-check, build, and run the suite in the image
make test      # the suite only
make shell     # interactive shell in the image
```
