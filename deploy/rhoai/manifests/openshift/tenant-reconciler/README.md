# Automate preparation for OCC-managed Namespaces

Enable this add-on on an OpenShift development cluster to prepare every backing
namespace that OCC creates and manages. It checks once per minute and applies
the four
[tenant RoleBindings](../../agents/dedicated-namespaces.md#prepare-the-backing-namespace)
and sets the label required by the private Gateway's HTTPS listener.

## Enable the reconciler

Use a cluster administrator account. The cluster needs the
`admissionregistration.k8s.io/v1` ValidatingAdmissionPolicy API, the `oce` Helm
release in `openclaw-system`, and [private Agent routing](../README.md#enable-private-agent-routing).
The OCC worker image must write `openclaw.dev/namespace-name` when it reconciles
a managed Namespace.

From the repository root, review the target and install the add-on.

```bash
oc config current-context
addon=deploy/rhoai/manifests/openshift/tenant-reconciler
oc kustomize "$addon"
oc apply --dry-run=server -k "$addon"
oc apply -f "$addon/admission.yaml"
oc apply -k "$addon"
```

The admission policy reserves the managed Namespace markers for the OCC worker.
It restricts the reconciler to the routing label and the four standard bindings
on eligible namespaces. The workload runs as a dedicated ServiceAccount in
`openclaw-system`. OCC grants still control human access. The
[Agent Gateway SCC step](../../agents/dedicated-namespaces.md#prepare-the-agent-gateway)
remains per Agent.

## Check preparation

Create a managed Namespace with a name such as `alex-claw` in OCC. After the
next run, check that its status becomes **Ready**. To run a check immediately
and view its logs, use these commands.

```bash
job=oce-tenant-reconciler-$(date +%s)
oc -n openclaw-system create job "$job" --from=cronjob/oce-tenant-reconciler
oc -n openclaw-system wait --for=condition=complete "job/$job" --timeout=120s
oc -n openclaw-system logs "job/$job"
```

If a Namespace stays **Provisioning**, check the Job logs and the backing
namespace's `openclaw.dev/namespace-name` annotation. Use
[manual preparation](../../agents/dedicated-namespaces.md#prepare-the-backing-namespace)
for Namespaces backed by an existing OpenShift namespace selected during
creation. For an OCC-managed Namespace without the annotation, use manual
preparation until the updated worker reconciles its backing namespace.

## Disable the reconciler

Suspend the CronJob to pause automatic runs. To remove the add-on, delete its
ClusterRoleBinding first, then delete the manifests. The tenant RoleBindings
and labels already applied to the backing namespaces remain in place.

```bash
oc -n openclaw-system patch cronjob oce-tenant-reconciler --type=merge -p '{"spec":{"suspend":true}}'
oc delete clusterrolebinding oce-tenant-reconciler
oc delete --ignore-not-found -k deploy/rhoai/manifests/openshift/tenant-reconciler
```
