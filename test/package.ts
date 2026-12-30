import path from 'node:path';
import { tests } from '@iobroker/testing';

// Validate adapter metadata and package structure with the standard ioBroker suite.
tests.packageFiles(path.join(__dirname, '..'));
