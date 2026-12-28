# RadioManager architecture

Status: pre-alpha.

Use the official ioBroker adapter creator with TypeScript, adapter-core, native jsonConfig and a React admin tab. Keep device discovery, station catalog and playback separate. Discover Alexa2 instances and TuneIn-capable devices dynamically. Use Music-Provider.TuneIn for playback and verify actual player status, not command acknowledgement. Multiroom control remains experimental. Radio Browser catalog entries require a user-confirmable TuneIn search phrase. Never embed personal device IDs or credentials. Add unit and integration tests and CI before production installation.
