import {
  intersectCredentialRequests,
  type ConnectionTemplateVersion,
  type PluginDeploymentNetworkRequirement,
  type StoredCredentialSource as CredentialSource,
} from "@openclaw-enterprise/contracts";
import type { ManagedCliInstall } from "../managed-catalog.ts";
import { rhdhCatalogRequests, rhdhDeployment } from "./operations.ts";

function rhdhRequest(
  install: ManagedCliInstall,
  route: { method: string; path: string },
): PluginDeploymentNetworkRequirement["match"] {
  const deployment = rhdhDeployment();
  return {
    binary: deployment.connectBinary,
    host: deployment.host,
    ports: [{ from: deployment.port, to: deployment.port }],
    requestPolicy: { type: "http", method: route.method, path: route.path },
  };
}

function rhdhNetworks(install: ManagedCliInstall): PluginDeploymentNetworkRequirement[] {
  void install;
  const deployment = rhdhDeployment();
  return rhdhCatalogRequests.map((route) => {
    const id = `catalog:${deployment.host}:${route.method}:${route.path}`;
    return {
      id,
      toolId: "rhdh",
      purpose: "invocation",
      match: rhdhRequest(install, route),
    };
  });
}

/**
 * RHDH connector semantics: one static bearer token scoped to one RHDH instance.
 *
 * The reviewed release fixes the catalog request shapes; the reachable endpoint
 * follows the bound static Connection Template, so one plugin release serves any
 * RHDH deployment whose Template covers the reviewed reads. Ported to the
 * current static Credential Source contract (2026-12-09).
 */
export const rhdhCredentialPolicy = {
  packageName: "oce-rhdh",
  deploymentNetworks(install: ManagedCliInstall): {
    networkOnly: PluginDeploymentNetworkRequirement[];
    credential: PluginDeploymentNetworkRequirement[];
  } {
    return { networkOnly: [], credential: rhdhNetworks(install) };
  },
  accepts(
    install: ManagedCliInstall,
    _slot: unknown,
    source: CredentialSource,
    template?: ConnectionTemplateVersion,
  ): boolean {
    if (
      source.ownerCapability !== "token_service" ||
      source.state !== "ready" ||
      source.type !== "static"
    ) {
      return false;
    }
    // EXPERIMENT (2026-12-09): accept an untemplated static source to isolate
    // whether the Template binding triggers the OpenShell credential
    // activation loop. Revert with the experiment branch.
    if (source.connectionTemplateId === undefined) {
      return true;
    }
    return (
      template !== undefined &&
      template.templateId === source.connectionTemplateId &&
      template.mode === "static" &&
      rhdhCatalogRequests.some(
        (route) =>
          intersectCredentialRequests([rhdhRequest(install, route)], template.destinations).length >
          0,
      )
    );
  },
};
