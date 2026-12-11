# Onboard and manage OCE users on OpenShift

Use individual OpenClaw Enterprise (OCE) accounts for people who use or manage
Agents. OpenClaw Control Plane (OCC) authorizes each person on the requested
resource. For browser access, start from the OCC Console and use the native
Agent launcher. Pilot this path with the controller and runtime images you
intend to deploy.

## Choose the person's access

| Task                                                                                          | Access required                | Grants or scope                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Create or disable an OCC account, or link a Keycloak identity                                 | OCC Installation administrator | `installation:administer`. Linking and disabling also require authority over the target account's grants.                                                                                                                                        |
| Share an Agent or manage IAM in its Namespace                                                 | OCC Installation administrator | `installation:administer` and `namespace:read`. Creating a binding also requires `read` on its target.                                                                                                                                           |
| Enable **Policy editing** on an Agent                                                         | OCC Installation administrator | `installation:administer` and `agent:administer` on that Agent.                                                                                                                                                                                  |
| Install or upgrade OCE and OpenShell, configure OCC SSO, or change the network policy ceiling | OpenShift cluster access       | Access to update the Helm release, its startup configuration and the affected cluster resources.                                                                                                                                                 |
| Prepare a backing Kubernetes namespace or admit an Agent Gateway                              | OpenShift cluster access       | Apply the tenant RoleBindings, Gateway ServiceAccount permissions, and required network policies.                                                                                                                                                |
| Check a Kubernetes namespace stuck terminating                                                | OpenShift cluster access       | Read the backing namespace's status, finalizers, and remaining resources.                                                                                                                                                                        |
| Find and inspect an Agent                                                                     | Regular OCC user               | `namespace:read` and `agent:read`.                                                                                                                                                                                                               |
| Use **Open chat**, edit workspace files, or stop an Agent                                     | Regular OCC user               | `namespace:read`, `agent:read`, and `agent:operate`.                                                                                                                                                                                             |
| Use **Open Agent UI** to administer one Agent's native Gateway                                | Regular OCC user               | `namespace:read`, `agent:read`, and `agent:administer`.                                                                                                                                                                                          |
| Create a Namespace and deploy your own Agent                                                  | Regular OCC user               | `namespace:create` and the configured [Owner Role](dedicated-namespaces.md#2-grant-namespace-creation-to-the-teammates). The Owner Role grants `agent:create` and access to Configurations, Presets, and model credentials in the new Namespace. |
| Edit an Agent's Configuration and deploy a new version                                        | Regular OCC user               | `agent:update`, `agent:deploy`, `agent_revision:read`, `configuration:read`, `configuration:update`, and `credential_source:operate` on Sources in use. See [maintainer grants](#give-a-maintainer-control-of-one-agent) for dependencies.       |
| Save or apply OpenShell network rules within the Installation ceiling                         | Regular OCC user               | `agent:manage_policy`, `sandbox_policy:read`, and `sandbox_policy:update`, after an OCC Installation administrator enables editing on the Agent.                                                                                                 |
| Delete an Agent or an empty OCC Namespace                                                     | Regular OCC user               | `agent:delete` or `namespace:delete` on the target. OCC handles teardown of resources it owns.                                                                                                                                                   |

Manage Keycloak users, group membership, and passwords with an administrator
account for the Keycloak realm.

For an existing Agent, bind `namespace:read` to its Namespace for discovery
and `agent:read` to the Agent. Use the
[IAM grant procedure](../../../../docs/guides/topics/iam.md#add-a-person) with
the person's Principal ID to add grants on their exact targets. Prefer a human
OCC session for attributable grants.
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

### Give teammates native administration of a shared Agent

For a team that shares responsibility for one Agent, grant each named member
`agent:administer` on that Agent. In OCC, an Installation administrator can
use [**Access → Share Agent**](../../../../docs/guides/console/agent-sharing.md)
with each member's Principal ID. This creates the exact Namespace discovery
and Agent read and admin bindings. Keep the member's existing `agent:operate`
binding for OCC operating actions. Use the IAM grant procedure above to add
it if needed.

The teammate signs in to OCC and selects **Open Agent UI**. OCC delegates
`operator.admin` for the shared Agent's Gateway. The grant includes its
conversations, native settings, tools, accessible credentials, and shared
automations. Keep [Gateway managed mode](../../../../docs/reference/agents/gateway-managed-mode.md)
enabled to restrict native configuration changes. OCC Configuration,
deployment, sandbox policy, and Installation administration each require
separate permissions.

### Give creators native administration of their Agents

On OpenShift, follow [Let existing users create and own Namespaces](dedicated-namespaces.md)
to grant a teammate access to create, deploy, and administer Agents under their
own account. Installation administration requires its own grant.

In `installation.yaml`,
set `iam.ownerRole` to the configured Owner Role. Include `agent:read`,
`agent:operate`, and `agent:administer` in that Role and preserve the other
permissions creators need on their resources. The
[IAM configuration example](../../../../docs/reference/authorization/default-users.md#installation-iam-configuration)
defines an `owner` Role with these permissions.

[Roll out the startup configuration](../../../../docs/guides/deploy/production-installation-changes.md)
to the API and worker. When a person creates an Agent, OCC binds the Owner
Role to that person on the exact Agent. After deployment, the creator can
select **Open Agent UI**. Give the creator `namespace:read` for discovery and
[enable browser access](native-admin.md) on the Agent.

Keep `agent:administer` out of Namespace-wide creator Group bindings for
per-Agent access. OCC applies the Owner Role across a Namespace when a person
creates that Namespace. If users create their own Namespaces and native admin
must stay scoped to individual Agents, use the
[per-Agent grants in the self-service workflow](dedicated-namespaces.md#give-the-person-native-administration-of-the-agent).
Before changing an existing Role, check its current bindings because OCC
updates the permissions for all of them. For an existing Agent whose owner
lacks the grant, [share that Agent](../../../../docs/guides/console/agent-sharing.md).
See [creator binding scopes](../../../../docs/reference/authorization/default-users.md#creators-own-what-they-create).

### Give a maintainer control of one Agent

Use a Configuration dedicated to that Agent. Changes to a shared Configuration
can affect every Agent that uses it on its next deployment. Give the maintainer
the Agent permissions above and the following resource permissions.

| Target                                                       | Permissions                                                                                           |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| The Agent's Configuration                                    | `configuration:read` and `configuration:update`                                                       |
| The Agent's versions and deployment status                   | `agent_revision:read`                                                                                 |
| The Agent's SandboxPolicy                                    | `sandbox_policy:read` and `sandbox_policy:update`                                                     |
| Credential Sources the maintainer must use to save or deploy | Exact `credential_source:operate`. Add `read` when the maintainer needs metadata or selection in OCC. |
| A ServiceAccount associated with the Agent                   | Exact `service_account:read`, when applicable                                                         |
| A Preset the maintainer must inspect                         | Exact `preset:read`, when applicable                                                                  |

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
checks the current ceiling again before live application. Changing the ceiling
requires access to the Installation startup configuration.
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
3. Verify grants after each recipient signs in again. Check that a chat-only
   teammate sees **Open chat** and that shared Agent teammates and creators see
   **Open Agent UI** on the intended Agent. On a disposable shared Agent, have
   two teammates verify that both can manage the same automation. Check a
   second Agent outside their grants. Verify that a maintainer can save and
   deploy the dedicated Configuration, apply an approved network addition, and
   gets a refusal for a rule outside the approved scope. Check that the named
   administrator can perform the assigned operations and confirm the expected
   identity in the audit log.
4. For an Agent reassignment, remove the recorded bindings and check other
   direct and Group grants. For offboarding, [disable the OCC account](../../../../docs/guides/topics/iam.md#remove-a-person),
   remove its identity-provider access and revoke any separately issued service
   keys. Removing an identity-provider group membership alone does not remove
   existing OCC grants or end active sessions. Recheck browser access after
   revocation.

## Prepare the OpenShift access path

Viewers, teammates, maintainers and named Installation administrators can use
OCE with a local or OIDC identity. They need network access to the Console and
Agent HTTPS endpoints. The OpenShift administrator publishes those endpoints
and applies the [tenant RoleBindings](../../README.md#5-grant-tenant-access) for OCC's
API and worker ServiceAccounts. A person needs OpenShift access when their job
includes managing cluster resources.

For the pilot, follow [Enable OCC browser access](native-admin.md) to publish
Agent HTTPS endpoints through the OCC API and enable browser access on the
Agent. Verify delegated chat and administration from the Agent's OCC page.
Keep the OpenShell dashboard's login and role assignments separate from OCC
Agent grants.
