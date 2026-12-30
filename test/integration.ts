import path from 'node:path';
import { tests } from '@iobroker/testing';

tests.integration(path.join(__dirname, '..'), { defineAdditionalTests() {} });
