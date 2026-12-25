# Timing of the API and the ELN

Measured on 2026-12-25 with `npm run api-timing` and `npm run eln-timing`. Raw data: `captures/timing/` (7.1.0), `captures-2010/timing/` (20.10.13.1), VM facts and calls timed on the VM in `captures/timing/environment.json`.

Conditions: e2-standard-4 VM (4 CPUs, 16 GB), one user, 22 objects plus up to 4000 test objects with 7 short properties. The times contain about 40 ms network per call (Mac, IAP tunnel). They say how calls compare, not how fast a large instance with many users is.

## API

| Action | 7.1 | 20.10 |
| --- | --- | --- |
| Open an object with everything a page needs | 106 ms | 82 ms |
| Full history after 200 saves | 83 ms | 84 ms |
| Save 3 properties | 178 ms, up to 1.6 s | 103 ms, up to 1.1 s |
| Compare, write, reload (3 calls) | 303 ms | 248 ms |
| Move an object to the trash | 1.0 s | 0.5 s |
| Create 200 objects in one call | 3.5–5.3 s | 3.7–4.8 s |
| 50 of 4000 rows | 194 ms | 166 ms |
| All 4000 rows (6–8 MiB) | 1.1 s | 1.0 s |
| Global search, 1000 / 4000 hits | 0.7 s / 4.0 s | 0.12 s / 0.18 s |

- **Writes scatter, reads do not.** Identical writes take 0.1 to 3 s, also directly on the VM. A pause before the write does not explain it; the cause is unknown.
- The first writes on 7.1 ran minutes after the server start and are too slow: creating one object took 1.9 s then and 127 ms on the warm server.
- The global search term matched every test object, so its time grows with the number of hits. A rare term was not measured.
- 20.10 has no `propertiesHistory` in its fetch options, ignores it silently and needs `history`.
- The history grows with the size of the values, because every version holds the whole value. Large texts and spreadsheets were not measured.

## ELN

Median of 5 runs until the page is usable.

| Action | 7.1 | API request running | no request | 20.10 | API request running | no request |
| --- | --- | --- | --- | --- | --- | --- |
| Open an object | 0.49 s | 0.42 s | 0.07 s | 0.58 s | 0.51 s | 0.07 s |
| Save | 7.2 s | 4.8 s | 2.4 s | 4.2 s | 1.8 s | 2.4 s |
| Show the history | 0.19 s | 0.09 s | 0.10 s | 0.20 s | 0.10 s | 0.10 s |
| Collection of 4000 objects | 0.74 s | 0.70 s | 0.05 s | 0.65 s | 0.59 s | 0.06 s |
| Start, empty cache | 6.5 s | 4.7 s | 0.6 s | 11.2 s | 5.5 s | 0.5 s |

- Scripts use at most 0.2 s of CPU per action, 0.5–0.6 s at the start. The ELN is slow because of the way it calls the API, not because of computing.
- Save sends `executeOperations`, `updateSamples` and a storage service one after the other, waits 2.4 s until the success message is gone, then loads the page with more calls in sequence.
- The start sends 56 (7.1) and 68 (20.10) API calls, mostly in sequence, so every call adds the network latency. Start times of the two versions are not comparable: 7.1 ran through the HTTPS ingress, 20.10 over plain HTTP with 526 instead of 49 other requests.

## Consequences for NextLaBIS

- Reads: show a loading state only after about 300 ms, else it flickers.
- Writes: show the running state at once and lock the button, because single writes take seconds.
- Global search: always a loading state.
- Few combined calls instead of sequences; page tables on the server.
- No waiting for a success message before the page updates.
