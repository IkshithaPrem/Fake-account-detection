import hre from "hardhat";
import { writeFileSync, mkdirSync } from "fs";
import path from "path";

async function main() {
  const IdentityRegistry = await hre.ethers.deployContract("IdentityRegistry");
  await IdentityRegistry.waitForDeployment();

  const address = await IdentityRegistry.getAddress();
  console.log("IdentityRegistry deployed to:", address);

  const artifactDir = path.join(__dirname, "..", "artifacts");
  const abiPath = path.join(artifactDir, "IdentityRegistry.abi.json");

  mkdirSync(artifactDir, { recursive: true });
  const artifact = await hre.artifacts.readArtifact("IdentityRegistry");
  writeFileSync(
    abiPath,
    JSON.stringify(artifact.abi, null, 2),
    "utf-8",
  );

  const metadataPath = path.join(artifactDir, "last-deployment.json");
  writeFileSync(
    metadataPath,
    JSON.stringify({ address }, null, 2),
    "utf-8",
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

