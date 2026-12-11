import type { PluginDeploymentNetworkRequirement } from "@openclaw-enterprise/contracts";

import { rhdhCatalogRequests, rhdhDeployment } from "./operations.ts";

type Executable = { executable: string; binaryPath: string };

function rhdhRequest(route: {
  method: string;
  path: string;
}): PluginDeploymentNetworkRequirement["match"] {
  const deployment = rhdhDeployment();
  return {
    binary: deployment.connectBinary,
    host: deployment.host,
    ports: [{ from: deployment.port, to: deployment.port }],
    requestPolicy: { type: "http", method: route.method, path: route.path },
  };
}

function rhdhNetworks(): PluginDeploymentNetworkRequirement[] {
  const deployment = rhdhDeployment();
  return rhdhCatalogRequests.map((route) => {
    const id = `catalog:${deployment.host}:${route.method}:${route.path}`;
    return {
      id,
      toolId: "rhdh",
      purpose: "invocation",
      match: rhdhRequest(route),
    };
  });
}

/**
 * RHDH connector semantics: the reviewed catalog reads, authenticated with one
 * static bearer token scoped to the bound RHDH instance. The reviewed release
 * fixes the request shapes; the reachable endpoint follows the Credential
 * Source's Connection Template. Ported to the operation-map contract
 * (2026-12-11): the catalog owns source acceptance, so the policy only maps
 * the executable's routes.
 */
export const rhdhCredentialPolicy = {
  packageName: "oce-rhdh",
  deploymentNetworks(_install: Executable) {
    return { networkOnly: [], credential: rhdhNetworks() };
  },
};
