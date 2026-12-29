#!/usr/bin/env node
import { readdir } from "fs/promises";
import { join, extname } from "path";
import { execSync } from "child_process";

const examplesDir = "examples";
const schemaFile = "schema.json";

async function runTests() {
  console.log("🧪 Running validation tests...\n");

  try {
    const files = await readdir(examplesDir);
    const jsonFiles = files.filter((file) => extname(file) === ".json");

    if (jsonFiles.length === 0) {
      console.log("⚠️  No JSON files found in examples directory");
      process.exit(1);
    }

    let passed = 0;
    let failed = 0;

    for (const file of jsonFiles) {
      const filePath = join(examplesDir, file);
      process.stdout.write(`Testing ${file}... `);

      try {
        execSync(`node validate.js ${schemaFile} ${filePath}`, {
          stdio: "pipe",
          encoding: "utf8",
        });
        console.log("✅ PASSED");
        passed++;
      } catch (error) {
        console.log("❌ FAILED");
        console.log(error.stdout || error.message);
        failed++;
      }
    }

    // Examples in "examples/invalid" must fail validation
    const invalidDir = join(examplesDir, "invalid");
    const invalidFiles = (await readdir(invalidDir)).filter((file) => extname(file) === ".json");
    for (const file of invalidFiles) {
      process.stdout.write(`Testing invalid/${file}... `);
      try {
        execSync(`node validate.js ${schemaFile} ${join(invalidDir, file)}`, { stdio: "pipe", encoding: "utf8" });
        console.log("❌ FAILED (validated but should not)");
        failed++;
      } catch (error) {
        // Only validation errors count, not a failure to run the validator
        if (error.stdout && error.stdout.includes('"message"')) {
          console.log("✅ PASSED (rejected)");
          passed++;
        } else {
          console.log("❌ FAILED (not validated)");
          console.log(error.stderr || error.message);
          failed++;
        }
      }
    }

    console.log("\n" + "=".repeat(50));
    console.log(
      `Total: ${jsonFiles.length + invalidFiles.length} | Passed: ${passed} | Failed: ${failed}`,
    );
    console.log("=".repeat(50));

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error("Error running tests:", error.message);
    process.exit(1);
  }
}

runTests();
