# Create Team Claw in the OCC Console

Use a shared OpenClaw Control Plane (OCC) Namespace for a team Agent.
An Installation administrator prepares the Namespace, approves who can create
Agents there, and makes the Team Claw Preset available. A teammate creates the
Agent under their own account.

## Give teammates permission to create Agents

1. Create the shared Namespace in OCC and wait for **Ready**. If the cluster
   uses manual OpenShift preparation, follow
   [Prepare the backing namespace](dedicated-namespaces.md#prepare-the-backing-namespace).
2. Select a group for the people who will create Agents in this Namespace.
   On most clusters, give this access to the few teammates who maintain the
   team's Agents. On a shared development cluster, the administrator can give
   the same access to all current human teammates.
3. Merge this Role and binding into the
   [Installation IAM configuration](../../../../docs/reference/authorization/default-users.md#installation-iam-configuration).
   Replace `team-claw` with the exact OCC Namespace name. Use the group that
   [OIDC enrollment](../../../../docs/reference/authentication/team-enrollment.md#select-admission-and-initial-access)
   assigns to the intended accounts.

   ```yaml
   iam:
     roles:
       - id: team_claw_creator
         permissions:
           - namespace:read
           - agent:create
           - configuration:create
           - credential_source:create
           - preset:read
     roleBindings:
       - group: team-claw-creators
         role: team_claw_creator
         scope: { namespace: team-claw }
   ```

   Follow the [Installation rollout procedure](../../../../docs/guides/deploy/production-installation-changes.md).
   Have teammates sign in through Keycloak so OCC can apply their group membership.
   OCC's configured Owner Role controls access to each Agent the teammate creates.
   Keep grants to use an existing shared Agent separate.

4. [Create the **Team Claw** Preset](../../../../docs/guides/topics/agent-presets.md#create-a-preset)
   in the shared Namespace. Start with the installed **Standard Codex** template
   and copy `template.agent.initialWorkspaceFiles` from the
   [team workspace example](../presets/software-eng-team.json). Keep the
   model credential selection in the Console.

## Create the Agent

1. Sign in through **Continue with Keycloak**. Select the shared Namespace,
   then go to **Agents → Create Agent**.
2. In **Basics**, choose the **Team Claw** Preset. Fill in the requested
   variables and select **Use Preset** if the form shows that button.
3. Choose the provider and model. Under **Model credential**, select a
   Credential Source you can operate in this Namespace or choose
   **Add new credential…** and paste your provider key into the masked field.
4. Select **Create Agent**. If OCC saves a draft, follow
   [Create and deploy your Agent](create-agent-in-dedicated-namespace.md#create-and-deploy-your-agent)
   for the per-Agent Gateway setup and deployment.
5. After deployment succeeds, follow the
   [per-Agent browser access step](create-agent-in-dedicated-namespace.md#create-and-deploy-your-agent)
   before opening **Open Agent UI**.
