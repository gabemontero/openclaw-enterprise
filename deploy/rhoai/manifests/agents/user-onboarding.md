# Onboard and manage OCE users on OpenShift

Use individual OpenClaw Enterprise (OCE) accounts for people who use or manage
Agents. OpenClaw Control Plane (OCC) authorizes each person on the requested
resource. For browser access, start from the OCC Console and use the native
Agent launcher. Pilot this path with the controller and runtime images you
intend to deploy.

## Choose the person's access

| Access                     | Grants                                                                                                                              | What the person can do                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Agent viewer               | Exact `namespace:read` and exact `agent:read`.                                                                                      | Find and inspect one Agent in OCC.                                                                                             |
| Teammate                   | Exact `namespace:read` and exact Agent `read` and `operate`.                                                                        | Open chat as a personal Control UI profile and create or participate in sessions allowed by the Gateway.                       |
| Agent maintainer           | Teammate grants plus exact Agent `administer`, `update`, `deploy`, and `manage_policy`. Add the resource grants below.              | Open the native admin UI, edit and deploy the Agent's OCE Configuration, and manage its permitted OpenShell network additions. |
| Installation administrator | A named human account with `installation:read` and `installation:administer`. Add resource grants according to the person's duties. | Provision accounts and administer the Installation. Add Namespace and target access for delegated IAM administration.          |

Keep a binding to the exact Namespace for discovery and a separate binding to
the exact Agent. Namespace `read` does not grant access to its Agents. Use the
[IAM grant procedure](../../../../docs/guides/topics/iam.md#add-a-person) with
the person's Principal ID. Prefer a human OCC session for attributable grants.
The `occ` CLI uses a service key, so its calls are attributed to the
ServicePrincipal. Use [configured Roles and Group bindings](../../../../docs/reference/authorization/default-users.md)
for broader access such as creation in one Namespace.

### Give a teammate a Control UI profile

Have the teammate sign in to OCC and select **Open chat** on a running Agent.
OCC grants `operator.sessions.write` to the person's native profile. The
profile supports personal display settings. Session visibility, sharing and
participation follow the Gateway's session rules. Have two teammates verify
that each can start a session and contribute to a session shared with them.
The Agent uses its configured model credential for ordinary shared use.
Keep individual model credentials and unrelated work in
[dedicated Namespaces](dedicated-namespaces.md) where isolation is required.

Omit Agent `administer`, Configuration `update`, Agent `manage_policy`, and
SandboxPolicy `update` for this tier. `operate` also permits OCC actions such
as stopping the Agent, editing workspace files, and managing its automations.
Choose this tier for trusted teammates who can exercise those actions. Native
chat scope limits the Gateway connection. People using a shared Agent can use
its tools and workspace through the Agent. See
[native scope and profiles](../../../../docs/reference/agent-native-admin.md#native-authority-and-drift)
and the [permission reference](../../../../docs/reference/cheatsheets/permissions.md#actions).

### Give a maintainer control of one Agent

Use a Configuration dedicated to that Agent. Changes to a shared Configuration
can affect every Agent that uses it on its next deployment. Give the maintainer
the Agent permissions above and the following resource permissions.

| Target                                                                   | Permissions                                                                                                                |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| The Agent's Configuration                                                | `configuration:read` and `configuration:update`                                                                            |
| The Agent's versions and deployment status                               | `agent_revision:read`                                                                                                      |
| The Agent's SandboxPolicy                                                | `sandbox_policy:read` and `sandbox_policy:update`                                                                          |
| Secrets and Credential Sources the maintainer must use to save or deploy | Exact `secret:operate` and `credential_source:operate`. Add `read` when the maintainer needs metadata or selection in OCC. |
| A ServiceAccount associated with the Agent                               | Exact `service_account:read`, when applicable                                                                              |
| A Preset the maintainer must inspect                                     | Exact `preset:read`, when applicable                                                                                       |

With native IAM, put `agent_revision:read` and the SandboxPolicy permissions in
the same Role as the Agent permissions and bind it once to the Agent. OCC uses
that Agent binding for those child resources, including future revisions. Use
exact bindings for the Configuration and dependencies. Grant `agent:delete`
on the Agent only when the maintainer is also responsible for removing it.
See [scopes and deployment checks](../../../../docs/reference/cheatsheets/permissions.md#resources-and-scopes).

**Share Agent** in the Console creates discovery and native admin grants. Use
the IAM API or CLI to add the other maintainer permissions. Keep Gateway
managed mode enabled. The maintainer edits the native Configuration in the
OCC draft and selects **Deploy new version** to apply it. The native admin UI
opens through **Open Agent UI** and uses `operator.admin`. See
[Gateway managed mode](../../../../docs/reference/agents/gateway-managed-mode.md).

For OpenShell networking, an Installation administrator first enables policy
editing for the Agent. It requires `administer` on the Installation and the
Agent. The maintainer can then review recommendations, validate and save
additions, and apply them to a supported running version. OCC checks the full
requested rule against `sandboxNetworkPolicyCeiling` at admission. The worker
checks the current ceiling again before live application. Only an operator
with access to the Installation startup configuration changes the ceiling.
See [policy authority and admission](../../../../docs/reference/sandbox-policies.md#authority-and-admission).

## Provision and retire named accounts

1. Configure [Keycloak or another OIDC provider](../../../../docs/guides/deploy/oidc-sign-in.md)
   for OCC. Create each person's OCC account and attach the provider's immutable
   subject. For automated onboarding, use [OIDC enrollment](../../../../docs/reference/authentication/team-enrollment.md)
   with an explicit admission group and review the initial grants. Record the OCC
   user ID, Principal ID, selected access, target IDs and binding IDs in your
   access inventory.
2. Give each daily administrator a named sign-in. Follow
   [Appoint an administrator](../../../../docs/guides/topics/iam.md#appoint-an-administrator).
   A named administrator appointed through account creation receives the exact
   Installation grant. The bootstrap administrator's grant covers a wider set
   of resources. Give named administrators the Namespace and resource grants
   their duties require. Keep the designated local recovery account in a
   restricted credential vault for recovery and verify it before switching to
   `auth.passwordSignIn: recovery-only`.
3. Verify grants with a fresh sign-in by the recipient. A teammate can chat and
   has read-only Configuration and policy access at most. A maintainer can save
   and deploy the dedicated Configuration, apply an approved network addition,
   and sees a ceiling refusal for a rule outside the approved scope. Use a
   disposable Agent for these writes. Test both accounts against a second Agent
   outside their grants. Check the named
   administrator can perform their assigned operations and use the audit log
   to confirm the expected identity.
4. For an Agent reassignment, remove the recorded bindings and check other
   direct and Group grants. For offboarding, [disable the OCC account](../../../../docs/guides/topics/iam.md#remove-a-person),
   remove its identity-provider access and revoke any separately issued service
   keys. Removing an identity-provider group membership alone does not remove
   existing OCC grants or end active sessions. Recheck browser access after
   revocation.

## Prepare the OpenShift access path

Viewers, teammates, maintainers and named Installation administrators can use
OCE with a local or OIDC identity. They need network access to the Console and
Agent HTTPS endpoints. The cluster operator uses OpenShift access to publish
those endpoints and apply the [tenant RoleBindings](../../README.md#5-grant-tenant-access) for OCC's
API and worker ServiceAccounts. A person needs OpenShift access when their job
includes managing cluster resources.

For the pilot, follow [Deploy native admin UI access](../../../../docs/guides/deploy/native-admin.md)
to enable Agent browser access, route Agent hosts to the OCC API, and opt the
Agent into browser access. Verify the installed controller and Gateway support
delegated chat and admin profiles. The [direct Control UI Route](../openshift/README.md#control-ui-route)
uses OpenShift OAuth and requires its OpenShift user grant. The separate
team-claw OAuth2 Proxy path uses Keycloak directly. Each ingress has its own
admission policy. Verify the OCC route with both tiers before retiring a
separate ingress. Keep the OpenShell dashboard's login and role assignments
separate from OCC Agent grants.
