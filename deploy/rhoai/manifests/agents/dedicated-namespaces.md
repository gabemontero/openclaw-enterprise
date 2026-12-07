# Give a user a dedicated Namespace

Use a dedicated OpenClaw Control Plane (OCC) Namespace to keep one person's
Agents, Configurations, and model credentials in a separate backing Kubernetes
namespace. An Installation administrator sets up the Namespace and its IAM
grants. The person uses their own non-administrator account to create and
operate Agents. The tenant RoleBindings give OCC's service accounts access
to the backing namespace.

The Namespace policy API grants access to existing resources. Agent creation
requires a Namespace-wide grant, which the administrator configures in the
Installation startup configuration. The Console also provides no way to
transfer Namespace ownership or add an existing account to a Group.

## Create a Namespace for a new OCC account

1. As an Installation administrator, follow [Create a Namespace in the console](../../../../docs/guides/console/create-namespace.md).
   [Prepare the backing namespace](#prepare-the-backing-namespace) as soon as it appears.
2. In `installation.yaml`, define `dedicated_namespace_owner` using the `owner`
   permissions from the
   [IAM configuration example](../../../../docs/reference/authorization/default-users.md#installation-iam-configuration).
   Omit `agent:administer` and `namespace:delete` from this Namespace-wide
   Role. Keep `namespace:read`, `agent:create`, `agent:operate`, and the other
   permissions the person needs to manage Agents, Configuration, and model
   credentials. Bind the Role to a Group in the intended Namespace. For a
   Namespace named `alex-agents`, add this entry under `iam.roleBindings` and
   preserve the other entries.

   ```yaml
   - group: alex-agents-owner
     role: dedicated_namespace_owner
     scope: { namespace: alex-agents }
   ```

3. Add `alex-agents-owner` to `iam.defaultUserGroups` for this account creation.
   [Roll out the updated startup configuration](../../../../docs/guides/deploy/production-installation-changes.md)
   to the API and worker. For an [immutable Installation Secret](../../UPGRADE.md#immutable-installation-secrets),
   stage a successor Secret, retain the `openclaw.dev/installation-id` annotation,
   and update `installation.secretName`. Create only the intended account while
   the dedicated Group is a default. Keep OIDC
   enrollment unset for explicit linking. If enrollment is already
   enabled, set its `groupIds` explicitly to its existing Groups before changing
   the defaults. This prevents other users joining the dedicated Group at sign-in.
4. [Create the account](../../../../docs/guides/topics/iam.md#add-a-person).
   Account creation adds it to the dedicated Group. Skip the exact-resource
   grant step. For Keycloak sign-in, [attach the user's OIDC identity](../../../../docs/guides/deploy/oidc-sign-in.md#attach-and-detach).
5. Remove `alex-agents-owner` from `iam.defaultUserGroups` and roll out the
   configuration again. Keep its Role and Namespace binding. The user keeps
   their membership and future accounts skip the dedicated Group.
6. Have the person sign in with their regular account, select the ready
   Namespace, and choose [**Agents → Create Agent**](../../../../docs/guides/topics/agent-presets.md#use-it-in-the-console).
   Register or select a model credential in that Namespace, create the Agent,
   and deploy it to verify access.

For an existing OCC account, use [OIDC group enrollment](../../../../docs/reference/authentication/team-enrollment.md#select-admission-and-initial-access)
to add the intended member to the configured Group. Select this Group in the
enrollment policy only if all identities admitted by that policy can access
the Namespace. Changing `iam.defaultUserGroups` does not update existing accounts.

### Give the person native administration of the Agent

Use [the Owner Role setup](user-onboarding.md#give-creators-native-administration-of-their-agents)
to grant `agent:administer` automatically on Agents the person creates in an
administrator-created Namespace. OCC delegates `operator.admin` when the person
selects **Open Agent UI**.

Have the person create the Agent with their regular account so OCC assigns
the Owner binding to that Principal. Verify **Open Agent UI** on the intended
Agent. For an existing Agent whose owner lacks the grant, use
[**Access → Share Agent**](../../../../docs/guides/console/agent-sharing.md)
with their Principal ID.

## Let existing users create their own Namespace

Use the `namespace_creator` and `owner` Roles from the
[IAM configuration example](../../../../docs/reference/authorization/default-users.md#installation-iam-configuration).
Set `ownerRole: owner` and bind `namespace_creator` at Installation scope to
the chosen creator Group. The member who creates a Namespace receives the
Owner Role across that Namespace. Members can create multiple Namespaces.
If this Installation requires native administration on individual Agents,
omit `agent:administer` from the Owner Role and use **Share Agent** for each
Agent. Before changing the Role, review existing bindings and grant exact
replacement access where needed.

For existing Keycloak accounts, use
[OIDC group enrollment](../../../../docs/reference/authentication/team-enrollment.md#select-admission-and-initial-access)
with an admission claim that matches the intended members and a `groupIds`
entry for the configured creator Group. For example, use
`group_config_namespace-creators` for a configured Group named `namespace-creators`.
Every identity admitted under that policy receives the selected Groups at sign-in.
Have each member sign in through OIDC again, [create their Namespace in OCC](../../../../docs/guides/console/create-namespace.md),
and ask the operator to prepare its backing namespace. Once ready, the member
can select it and choose **Agents → Create Agent**.

## Prepare the backing namespace

From an administrator shell with the correct cluster selected, set the
server-assigned OCC Namespace ID and run the tenant grant helper as soon as OCC
creates the backing namespace.

```bash
export OCC_NAMESPACE='<OCC Namespace ID>'
deploy/rhoai/scripts/grant-tenant-access
deploy/rhoai/bin/occ namespace get "$OCC_NAMESPACE"
```

Wait for `ready` before deploying an Agent. Model credentials and their grants
are selected within the Namespace that will run the Agent.
