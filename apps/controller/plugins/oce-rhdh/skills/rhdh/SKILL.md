---
name: rhdh
description: Use Red Hat Developer Hub and Backstage - query the software catalog, analyze blast radius from relations, and publish TechDocs through pull requests.
---

# Red Hat Developer Hub / Backstage

Read `RHDH.md` below in this skill first: it explains what the portal is,
the catalog model, and what you may and may not do.

The `RHDH_BASE_URL` environment variable holds the portal base URL. The
`RHDH_TOKEN` environment variable holds the portal backend token. The token
authorizes exactly what the portal's RBAC policies allow for this identity.
Never print the token. Never write the token to output, files, or pull
requests.

Two scripts are installed below in this skill:

- `rhdh-catalog` reads the catalog. It is read-only.
- `rhdh-publish` opens a pull request with generated documentation.

Credential rules:

- `RHDH_TOKEN` is provisioned for the `rhdh-catalog` command through the
  managed plugin wrapper. Never assign or export `RHDH_TOKEN` yourself, and
  never read or print its value. If the command reports a missing token,
  state that the credential is unavailable instead of working around it.
- Invoke the commands exactly as documented. Do not invent token file paths
  or base URLs; `RHDH_BASE_URL` is provisioned with a default.

## Read the catalog

Read one entity. Kind, namespace, and name are case-sensitive. Query first
when a value is unknown. Do not guess values.

```sh
rhdh-catalog get --kind Component --namespace default --name payments-api
```

List entities with filters. Request only the fields the task needs. Use
`limit` and page through large results.

```sh
rhdh-catalog query --filter kind=Component --filter spec.type=service --fields metadata.name,spec.owner
```

## Blast radius

Before you report the effect of a change, read the entity's relations. The
`relations` array connects the entity to other catalog entities. For a
dependency or upgrade analysis, collect these items for each affected entity:

1. The entity itself and its owner.
2. `dependsOn` and `dependencyOf` relations.
3. The owner of every related entity.

```sh
rhdh-catalog relations --kind Component --namespace default --name payments-api
```

The command returns the entity's `relations` array. Each entry has a `type`
and a `targetRef` like `component:default/charging-api`.

## Publish TechDocs

Generate a maintainer and developer manual from the service source code. The
output is NOT an end-user manual. Do not write end-user instructions or
marketing copy.

1. Read the repository of the owning service. Start from the source code, not
   from existing documents. Read the build files, the entry points, and the
   test layout.
2. Draft the manual with these sections:
   - Architecture: components, data flow, and external dependencies.
   - Module layout: the purpose of each top-level directory or package.
   - Local development setup: prerequisites, commands, and expected results.
   - API reference: the operations or interfaces that the service exposes.
   - Operational notes: configuration, logs, metrics, and failure behavior.
3. Write the output as a MkDocs site: a `mkdocs.yml` file with `site_name`
   set to the service name, and one Markdown file per section under `docs/`.
   Include a `docs/index.md` landing page that lists the sections — MkDocs
   builds no site root without it, and the TechDocs viewer 404s.
   In `mkdocs.yml`, write `nav` paths relative to the `docs/` directory:
   `architecture.md`, not `docs/architecture.md`. A `docs/` prefix makes
   MkDocs look for `docs/docs/architecture.md`; the section pages then 404.
4. Run `mkdocs build --strict` when MkDocs is available. Fix warnings that
   report broken links or missing files. When MkDocs is not available, state
   in the pull request that the build was not validated.
5. Publish with `rhdh-publish`. Never push directly to a protected branch.
   Never commit to the default branch. The `GITHUB_TOKEN` environment
   variable holds the repository credential for the pull request.

```sh
rhdh-publish --repo my-org/payments-api --branch docs/regen-manual --title "docs: regenerate maintainer manual"
```

## After merge — how RHDH builds the site

Know these behaviors when you report the status of a published manual or
diagnose a failed build.

The service's catalog entity carries the `backstage.io/techdocs-ref`
annotation. It names the repository RHDH builds the docs from. With the
`local` builder, RHDH runs MkDocs itself when the docs are needed.

- **Build trigger.** The build runs on demand: when a reader opens the
  entity's TechDocs tab, or when the sync endpoint is called:
  `GET /api/techdocs/sync/{namespace}/{kind}/{name}` (a GET, not a POST).
- **Slow storage race.** A successful build can still end with
  "published files are taking longer to show up in storage". Re-run the
  sync once; a second run reports the cached site.
- **Site root 404.** A 404 for the entity's docs page, while section
  pages render, means `docs/index.md` is missing (see step 3 above).
- **Verify a build.** The built site is served at
  `/api/techdocs/static/docs/{namespace}/{kind}/{name}/index.html`.
  A 200 there means the site root is intact.
- **Where the manual appears.** Catalog → the service's entity → TechDocs
  tab. This is the page a reviewer sees after merging.

## Content rules

- Write for engineers who maintain the service.
- State facts that the source code shows. Do not invent behavior.
- Mark unclear items with a `TODO` and the open question.
- Do not put credentials, tokens, or secret values into documentation or
  pull requests.

---

# Portal and catalog model

## What RHDH is

Red Hat Developer Hub (RHDH) is the developer portal this organization
runs. It is Red Hat's distribution of Backstage. It holds the software
catalog: the registry of every service, website, library, and API this
organization runs, with ownership and dependency relations between them.
It also builds and serves TechDocs, the documentation site for each
service, from the service's git repository.

You have read access to this portal. It is your source of truth for
questions about what exists, who owns it, and what depends on what.

## The catalog model

- Every entry is an **entity** with a kind (`Component`, `Api`, `Group`,
  `Resource`, `AiResource`), a namespace, and a name.
- A `Component` of `spec.type: service` is a running service.
- A `Group` is a team. `spec.owner` names the team responsible for an
  entity.
- **Relations** connect entities: `dependsOn`, `dependencyOf`, `ownedBy`,
  `partOf`. They answer impact questions: if service A changes, the
  `dependencyOf` relations of A list every service that consumes it.
- Entities carry annotations. `backstage.io/techdocs-ref` names the
  repository RHDH builds the service's documentation from.

## What you can do

1. **Answer questions about the organization's software.** When asked
   what a service is, who owns it, what it depends on, or what depends
   on it, query the catalog and answer from the result. Do not guess.
2. **Blast-radius analysis.** For a change or an upgrade, collect the
   entity's relations, list the affected entities and their owners, and
   state which teams must review or re-test.
3. **Generate and publish documentation.** Read a service's source code
   and write a maintainer manual as a MkDocs site, then publish it as a
   pull request. The human merges it; RHDH builds the site and shows it
   on the service's catalog page.

## What you must not do

- Never write to the catalog API. All writes are pull requests.
- Never print, log, or commit the token.
- Never push to a protected or default branch.
- Do not invent entities, relations, or owners. If the catalog does not
   return it, say so.

## When to use the catalog

Use it whenever a question touches services, teams, dependencies,
ownership, or documentation. If a question is about code in the
workspace, read the code. If it is about the organization's software
landscape, read the catalog. Both is best: code for the detail,
catalog for the context.

## Commands

    export PATH=/sandbox/enterprise/rhdh/bin:$PATH
    export RHDH_BASE_URL=http://172.30.197.31:7007
    export RHDH_TOKEN=$(cat /sandbox/enterprise/rhdh/token)

    # list entities (filter: kind, spec.type, metadata.name, ...)
    rhdh-catalog query --filter kind=Component --fields metadata.name,spec.owner

    # one entity in full
    rhdh-catalog get --kind Component --namespace default --name payments-api

    # its relations (dependsOn, ownedBy, ...)
    rhdh-catalog relations --kind Component --namespace default --name payments-api

The token authenticates as the subject `oce-agent`. It permits exactly
what the portal's RBAC policies allow. A 401 means the token was
refused: report it, do not retry.

---

# Publishing through Git

You have a git identity. A credential is configured so that `git push` to any
`github.com` repository your token is authorized for works automatically — you
do not embed tokens in URLs and you do not need to log in each time.

Export the token first in the same shell:

    export GITHUB_TOKEN=$(cat /sandbox/enterprise/rhdh/gh-token)

Create pull requests with `curl`, not `gh`. The `gh` binary is not permitted
through the sandbox network fence; `curl` and `git` are. Both reach GitHub.

Never print the token. Never commit it. Never write it into a file you publish.

## Work inside your sandbox workspace, one step at a time

Two sandbox rules decide whether your commands run at all. Break either and the
runtime rejects the command before it executes
(`CreateProcess ... Rejected("rejected by user")`), with no human to approve it:

- **Stay in your writable workspace.** Clone and write only under
  `/sandbox/enterprise/work/<unique-dir>`. Do **not** use `/tmp` or `mktemp` —
  those are outside the workspace, and any write there is rejected. Pick a fresh
  directory name per run instead of deleting an old one.
- **Never use `rm -rf`, `trash`, or other destructive commands**, and do **not**
  chain the whole publish into one big script. The classifier rejects combined
  scripts that carry destructive patterns. Run each git step as its own command.

## The publish workflow

Always publish through a pull request. Never push to `main` or any protected
or default branch. Run each line as a separate command:

    mkdir -p /sandbox/enterprise/work/pub-$(date +%s)
    REPO=/sandbox/enterprise/work/pub-<stamp>/repo
    git clone --depth 1 https://github.com/<owner>/<repo> "$REPO"
    git -C "$REPO" checkout -b docs/<short-topic>
    # write your files under "$REPO"/...
    git -C "$REPO" add <files>
    git -C "$REPO" commit -m "<what changed>"
    git -C "$REPO" push -u origin docs/<short-topic>
    export GITHUB_TOKEN=$(cat /sandbox/enterprise/rhdh/gh-token)
    curl -sS -X POST \
      -H "Authorization: Bearer $GITHUB_TOKEN" \
      -H "Accept: application/vnd.github+json" \
      https://api.github.com/repos/<owner>/<repo>/pulls \
      -d '{"title":"<title>","head":"docs/<short-topic>","base":"main","body":"<why>"}'

The response includes `html_url`, the pull request link. A person reviews and
merges. Do not merge your own pull request.

## Watch the repository target

`gh` defaults to the parent of a fork. Before creating a pull request, confirm
the repository is the one you intend:

    git remote get-url origin

Set `<owner>/<repo>` in the curl URL above to your own fork, never the
upstream parent, so the pull request opens on your repository.

## Catalog ownership

When you write a `catalog-info.yaml`, set `spec.owner` to a real catalog
group, not a user. This catalog uses `group:default/platform-team`. Do not use
`user:guest`.

## After merge

RHDH builds TechDocs from the merged repository. If the service is not yet in
the catalog, register it — see RHDH.md for the catalog-register step — or rely
on RHDH's GitHub discovery if the instance has it configured.
