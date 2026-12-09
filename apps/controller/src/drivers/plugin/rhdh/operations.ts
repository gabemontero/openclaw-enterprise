import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { asRecord } from "@openclaw-enterprise/utils";

export interface RHDHRoute {
  readonly method: string;
  readonly path: string;
}

export interface RHDHOperations {
  readonly cliVersion: string;
  readonly operations: Record<string, RHDHRoute>;
  readonly deployment: {
    readonly baseUrl: string;
    readonly host: string;
    readonly port: number;
    readonly scheme: string;
    readonly connectBinary: string;
  };
}

// The repository skill and CLI reach RHDH through /usr/bin/curl; the request
// rules must name that executable, not the dispatcher the Agent invokes.
const directory = new URL("../../../../plugins/oce-rhdh/ai.openclaw.oce/", import.meta.url);
const releaseBytes = readFileSync(new URL("release.json", directory));
const rhdhRelease = asRecord(JSON.parse(releaseBytes.toString("utf8")));
const bytes = readFileSync(new URL("operations.json", directory));
if (createHash("sha256").update(bytes).digest("hex") !== rhdhRelease?.operationsSha256) {
  throw new Error("The RHDH operation catalog does not match the reviewed release.");
}
export const rhdhOperations: RHDHOperations = JSON.parse(bytes.toString("utf8"));

/** The reviewed catalog reads, as request matchers the credential admission narrows per Template. */
export const rhdhCatalogRequests = [
  {
    method: "GET",
    path: "/api/catalog/entities",
  },
  {
    // One entity document, including its relations.
    method: "GET",
    path: "/api/catalog/entities/by-name/**",
  },
] as const;

export function rhdhDeployment(): RHDHOperations["deployment"] {
  const deployment = rhdhOperations.deployment;
  if (
    typeof deployment?.host !== "string" ||
    !Number.isInteger(deployment.port) ||
    typeof deployment.connectBinary !== "string" ||
    !deployment.connectBinary.startsWith("/")
  ) {
    throw new Error("Invalid RHDH deployment block in the reviewed operation catalog.");
  }
  return deployment;
}
