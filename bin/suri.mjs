#!/usr/bin/env node
import { runSuriCli } from "../dist-cli/cli/main.js";

const exitCode = runSuriCli(process.argv.slice(2));
process.exit(exitCode);
