# House Variants Implementation Plan

**Goal:** Newly painted cabins mix three deterministic silhouettes, while cabins saved before this field keep the original cottage.

**Architecture:** Persist optional `variant` 0, 1, or 2 on house objects. Missing variant and variant 0 share the existing cottage mesh. Variants 1 and 2 are a round hut and a long barn, partitioned by `assetKey`. Schema 1 and non-house objects reject the field.

**Evidence:** Node 24 `npm test` 187/187. Production Chromium 13/13: real stroke mixes three saved variants, legacy frame matches variant 0, three hashes differ, schema1 stays untagged, offline HTML has zero HTTP.

- [x] Failing tests, implementation, full suite, build, whitespace, local browser.
- [ ] Exact SHA deployment and live browser acceptance, then publish the daily report.
