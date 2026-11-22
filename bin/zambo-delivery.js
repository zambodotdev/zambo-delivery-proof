#!/usr/bin/env node
"use strict";
/**
 * zambo-delivery: print the 5-minute path from reading to a
 * delivered, signed-off job, and where the package contents are
 * installed.
 */
process.exit(require("../index.js").main(process.argv.slice(2)));
