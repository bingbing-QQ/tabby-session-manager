'use strict';
console.error('STOP: Direct directory publication is disabled because it would create a new unverified tarball. Run prepare:release, release:check, then release:publish with the explicit version confirmation.');
process.exitCode=1;
