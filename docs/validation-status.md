# Validation status

The table tracks the complete contents of each installed skill. Update the
affected rows whenever files change. Run `node scripts/verify/skills.mjs` to
check the inventory and get the expected digest for a changed folder.

Each digest hashes the compact JSON object mapping sorted relative paths
(with `/` separators) to the SHA-256 hashes of the raw file bytes. Both file
and folder hashes use the `sha256:` prefix. These checks establish package
identity. See [collection checks](skills-collection.md) for installation
and behavior testing.

| Skill folder | Folder digest |
| --- | --- |
| `1000x` | `sha256:bef537d52ddd819ba57bf7480fbb068083481c6bcae388cd51818c886ddd1768` |
| `catchup` | `sha256:7ecbfabf50aa8cd66cbf1aa4d7b03a6056769adb8e4fef59b6927254ac2d9620` |
| `checklist` | `sha256:437f064aefd5e03cc5e740223be3eb6cd47da205a38af151e6c906427518a9bb` |
| `cto` | `sha256:821b19b750b61a3ba662bafb1ee0393962a9336341e7384de676a9aa7c6a8fa7` |
| `debug` | `sha256:66f4d80b5507ecb6b1a88c0ff89a94d1387d655717489da7cf545f5e7403f61b` |
| `design-director` | `sha256:debdef93daa8cfdf31d7722c61ac43164880a4abee9d9856008af2ea5d5f2d96` |
| `focus` | `sha256:bcca6dae89101bb2d9c51e1699d552c61efb26484801aae42c7eb845f2056007` |
| `orchestrator` | `sha256:1e8b1762813ac7e3a3018492039fdb63ab8f5f7a590d2df35fdc1622533afde4` |
| `prompt-improve` | `sha256:aec638f4e361dd98d4111c68b80d585e5fede0fd0a9cc9dd6549fa98939a3bac` |
| `readback` | `sha256:b0017d44e06e9aa672511ba21656a07472a56b722b16d7842819202e207bc67b` |
| `repo-audit` | `sha256:6c5b10d9310661b60151ba97710dbb13f526e5109ed2e94a7acf32f62231a128` |
| `ship` | `sha256:a46a465e43c493c86e622947deb804b0c2c059ba3bb943543f34169d00d7d244` |
| `skill-audit` | `sha256:6ac53f1b975065019d90a1710a4225fa366a89ccc60c7a2e1fe11d27ab68a186` |
| `spec` | `sha256:40acc7ec111c6a79bfab8684078a18f69d2b5cdd5bb9d114633ef1991b45cef3` |
| `verify` | `sha256:0359a864d31438768d74a3eb8a256cc1b2b7d3c3a484e90f824fd1eedc0911f0` |
