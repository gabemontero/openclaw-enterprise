<a id="give-a-user-a-dedicated-namespace"></a>

# Create an Agent in a dedicated Namespace

Use your own OpenClaw Control Plane (OCC) account to create and administer
Agents in a dedicated Namespace. You can edit their OpenClaw Configuration,
deploy new versions, and manage OpenShell network rules within the Installation
policy ceiling after an administrator enables policy editing on the Agent.
Installation settings and user administration require a separate
`installation:administer` grant. Each OCC Namespace has its own backing
Kubernetes namespace on OpenShift.

If your OCC account already has Namespace creator access,
[start at step 3](#3-sign-in-as-yourself-and-create-the-namespace) and sign in
as yourself. Steps 1–2 are administrator setup for the creator group. For a
Namespace that an administrator sets up for a new account, follow
[Create a Namespace for a new OCC account](#create-a-namespace-for-a-new-occ-account).
See [which access each task requires](user-onboarding.md#choose-the-persons-access).

## Let existing users create their own Namespace

### 1. Sign in as the OCC administrator

Sign in to OCC with the Installation administrator account. Confirm each
teammate in the creator group has an OCC account. For any account that still
needs Keycloak sign-in, [attach its Keycloak identity](../../../../docs/guides/deploy/oidc-sign-in.md#attach-and-detach)
and have the teammate verify sign-in.

### 2. Grant Namespace creation to the teammates

The OpenShift administrator sets up creator access once for the intended group.

1. In the saved `installation.yaml`, merge the `namespace_creator` Role and
   Group binding below with the existing `iam` settings.

   ```yaml
   iam:
     roles:
       - id: namespace_creator
         permissions: [namespace:create]
     roleBindings:
       - group: namespace-creators
         role: namespace_creator
         scope: installation
   ```

   The Installation scope lets members request new Namespaces. The Role grants
   only `namespace:create`.

2. Set `iam.ownerRole` to the configured Owner Role. Use `owner` from the
   [IAM configuration example](../../../../docs/reference/authorization/default-users.md#installation-iam-configuration)
   when you need to define it. The Role grants access in the Namespace the
   teammate creates, including access to Presets and Credential Sources. Keep
   `configuration:read`, `configuration:update`, `agent:update`,
   `agent:deploy`, and `agent_revision:read` for configuration changes and
   deployment. Keep `agent:manage_policy`, `sandbox_policy:read`, and
   `sandbox_policy:update` for network rules, and `agent:administer` for
   **Open Agent UI**. Review existing Owner bindings before changing their Role.
3. In Keycloak, put the intended teammates in a group and
   [include its full path in the signed ID token](../../../../docs/guides/deploy/oidc-keycloak.md#create-the-oce-client).
   Configure [OIDC group enrollment](../../../../docs/reference/authentication/team-enrollment.md#select-admission-and-initial-access)
   in the OCC Helm values. This example uses the `/oce-namespace-creators`
   Keycloak group. Merge it into the provider's existing settings.

   ```yaml
   auth:
     oidc:
       enrollment:
         admission:
           groupsClaim: groups
           anyOf: [/oce-namespace-creators]
         createAccount:
           enabled: false
         groupIds: [group_config_namespace-creators]
   ```

   Every account admitted by this provider receives the creator Group at
   sign-in. To make Namespace creation available to all OCC teammates, add
   them to the Keycloak group. Check membership before enabling this policy
   because the group requirement also applies to existing users' sign-ins.
   Members can create more than one Namespace.

4. [Roll out the Installation configuration](../../../../docs/guides/deploy/production-installation-changes.md)
   and the [OIDC settings](../../../../docs/guides/deploy/oidc-sign-in.md#configure-the-chart).
   Verify the new Group applies on a fresh Keycloak sign-in.

### 3. Sign in as yourself and create the Namespace

1. Open OCC, select **Continue with Keycloak**, and sign in with your own
   account. OCC adds the creator Group at sign-in.
2. Open **Namespaces → Create Namespace** and enter a unique name, for
   example `alex-agents`. By creating the Namespace under your own account,
   you receive the configured Owner Role throughout that Namespace.
3. Send the new OCC Namespace ID to the OpenShift administrator, who
   [prepares its backing namespace](#prepare-the-backing-namespace).
   Refresh **Namespaces** and wait for the Namespace to show **Ready**.

### 4. Create and deploy your Agent

1. In your Namespace, open **Agents → Create Agent**. Choose the Harness,
   model, and a model Credential Source from this Namespace. Use
   **Add new credential…** to register your model key when needed.
   Select **Enable browser chat** if the Installation has
   [OCC browser access](native-admin.md) enabled.
2. Select **Create Agent**. If the form offers **Save Agent draft**, save
   the draft. Send the Agent ID to the OpenShift administrator so they can
   [admit its Gateway ServiceAccount](README.md#admit-the-agent-gateway).
   Use the [ServiceAccount names derived from the Agent ID](README.md#create-the-configuration-and-agent)
   and set `GATEWAY_NAMESPACE` to this Agent's backing Kubernetes namespace.
3. If first-time provisioning starts, watch the **Deployment** tab. For a
   saved draft, choose **Open draft → Deploy new version** after the OpenShift
   administrator admits the Gateway and helps set up any required
   [model endpoint access](README.md#allow-the-model-endpoint-for-the-agent).
   For a failed first deployment, follow
   [the recovery guidance for the existing Agent](../../../../docs/reference/console/create-and-deploy.md#create-an-agent).
4. After deployment succeeds and browser access is available, select
   **Open Agent UI** and send a test message. OCC uses your Owner Role's
   `agent:administer` permission to grant native Agent access.

For a custom model endpoint, use the settings in
[Native Agent with a custom model endpoint](native-custom-endpoint.md).

For an Installation that grants native administration per Agent, use
an Owner Role without `agent:administer`. An Installation administrator
uses [Share Agent](../../../../docs/guides/console/agent-sharing.md) to give
the teammate **Open Agent UI** on each intended Agent.

### 5. Manage your Agent

- To change OpenClaw settings, open the Agent's draft **Configuration**, save
  your changes, and select **Deploy new version**. Use a Configuration
  dedicated to your Agent so the change affects only your Agent.
- To review and allow OpenShell network requests, ask an OCC Installation
  administrator with `agent:administer` on your Agent to turn on **Policy
  editing** in **Policy denials**. Then use **Manage rules** to review,
  validate, and save rules under your own account. Apply them to the running
  version when OCC offers that action, or deploy a new version to apply saved
  rules. Each rule must fit the Installation's `sandboxNetworkPolicyCeiling`.
  See [Review policy denials and change network access](../../../../docs/guides/topics/agent-sandbox-policy.md#network-denials).

## Create a Namespace for a new OCC account

1. As an Installation administrator, follow [Create a Namespace in the console](../../../../docs/guides/console/create-namespace.md).
   [Prepare the backing namespace](#prepare-the-backing-namespace) as soon as it appears.
2. In `installation.yaml`, define `dedicated_namespace_owner` using the `owner`
   permissions from the
   [IAM configuration example](../../../../docs/reference/authorization/default-users.md#installation-iam-configuration).
   Omit `agent:administer` and `namespace:delete` from this Namespace-wide
   Role. Keep the permissions for editing Configurations, deploying Agents,
   managing policies, and using model credentials. Bind the Role to a Group in
   the intended Namespace. For `alex-agents`, add this entry under
   `iam.roleBindings` and preserve the other entries.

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
6. Have the person sign in with their own account, select the ready Namespace,
   and follow [Create and deploy your Agent](#4-create-and-deploy-your-agent).
   Grant native administration as described below before they check **Open
   Agent UI**. Have them follow [Manage your Agent](#5-manage-your-agent).

For an existing OCC account in an administrator-created Namespace, use
[OIDC group enrollment](../../../../docs/reference/authentication/team-enrollment.md#select-admission-and-initial-access)
to add the intended member to its dedicated Group. Every identity admitted
by that policy receives the Group's grants. Use
[the self-service path](#let-existing-users-create-their-own-namespace) when
each admitted teammate needs a Namespace of their own.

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

## Prepare the backing namespace

From an administrator shell with the correct cluster selected, set the
server-assigned OCC Namespace ID and run the tenant grant helper as soon as OCC
creates the backing namespace.

```bash
export OCC_NAMESPACE='<OCC Namespace ID>'
deploy/rhoai/scripts/grant-tenant-access
deploy/rhoai/bin/occ namespace get "$OCC_NAMESPACE"
```

Wait for `ready` before deploying an Agent. Run the private Gateway
[routing-label commands](README.md#select-the-tenant) for this Namespace.
Use the new OCC Namespace ID and its backing Kubernetes namespace in place of
the example's `default` Namespace.

If the Installation uses per-Agent browser endpoints, follow
[Publish the Agent's browser endpoint](native-admin.md#publish-the-agents-admin-endpoint)
for the new Agent after OCC assigns its ID.
