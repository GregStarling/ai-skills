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
| `1000x` | `sha256:c15123e932af52fff7482878dacda5bf056f090384d035ff1143821e0b874c73` |
| `catchup` | `sha256:b8310bbf79ef160d193ac39423e5f566e0942569577c6ea75d6fbf091860eb2b` |
| `checklist` | `sha256:b6b9e00e54899d82cec54123e09977380d8836491cb4404b7c2031c143c12ade` |
| `cto` | `sha256:e43c8cefda54fff636b412bcabdb11ff9db923ef83cf7d07ab846fec391527e6` |
| `debug` | `sha256:0a465e896c9c1a359b013222d7759b7e4edd6cff48d49cf8939fe497afbf0788` |
| `design-director` | `sha256:a9c58443ac5854a41261f499498b461027c7fb8768f786ca3fc55620bf9f0455` |
| `focus` | `sha256:69e8ae22a2212fcf1d97294eafa7908db428ce99013c341b125d1d04a2a01c7a` |
| `impact` | `sha256:40b9340a9303ff69a05397b7c77fe23c6c10692778bcbf29591ad0609e03653d` |
| `orchestrator` | `sha256:adcde1db1eece0abd439550050f894b7125b1e8f0f2b207bb8726c1b0cb175e5` |
| `prompt-improve` | `sha256:7f3dadd128f3e3e2e41fd1778117e44458f82ea6f2655cae68b4f901df8679c2` |
| `readback` | `sha256:8201a2291b19746759f252b980367ec47a27dc36c36b254091a7552002da5f3a` |
| `repo-audit` | `sha256:df09900c68e5721cc0bba3e83900a7d3cb3c89fc924f3dd10fb207673defe6f5` |
| `ship` | `sha256:f6e5cf5888b37aca8c12b337963ff27473aaaaaa5319bd5b615b4db43c7b106b` |
| `skill-audit` | `sha256:370456c5d708cfe2bba6eabc2267e35660658ca7b15338678f49d51082d13a08` |
| `spec` | `sha256:b603577168c23a659a2c7f8e9a3ac0f9e91713160050c7e87d139cfb3cee5bb7` |
| `verify` | `sha256:68e42b2c9527273d5047add8c24160d021c20d46216b1ebfe352bc153a37f2a6` |
