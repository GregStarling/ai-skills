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
| `checklist` | `sha256:0787bff6e7ace6c3988d98fa1224480cb6e55e41e8a7beb2ce823951da9afa01` |
| `cto` | `sha256:e5a8f96ce09625e8752f67534f58de9b3e0ec759e2291573e2702ef05d87c7de` |
| `debug` | `sha256:0a465e896c9c1a359b013222d7759b7e4edd6cff48d49cf8939fe497afbf0788` |
| `design-director` | `sha256:a9c58443ac5854a41261f499498b461027c7fb8768f786ca3fc55620bf9f0455` |
| `focus` | `sha256:69e8ae22a2212fcf1d97294eafa7908db428ce99013c341b125d1d04a2a01c7a` |
| `impact` | `sha256:40b9340a9303ff69a05397b7c77fe23c6c10692778bcbf29591ad0609e03653d` |
| `orchestrator` | `sha256:d9b803b4d87dcf2b53a8d110be5da84a461d7c513aa92f655385d37793f1185e` |
| `prompt-improve` | `sha256:ed224144eadcf767ec48f28db6835958ce4c500b2a0a8960dcb07501542109ce` |
| `repo-audit` | `sha256:df09900c68e5721cc0bba3e83900a7d3cb3c89fc924f3dd10fb207673defe6f5` |
| `ship` | `sha256:0f864d925d43fe8b2d07b3e0f9a949853c70951c3ca70309cc694ffddc0f1d56` |
| `skill-audit` | `sha256:370456c5d708cfe2bba6eabc2267e35660658ca7b15338678f49d51082d13a08` |
| `spec` | `sha256:b603577168c23a659a2c7f8e9a3ac0f9e91713160050c7e87d139cfb3cee5bb7` |
| `verify` | `sha256:68e42b2c9527273d5047add8c24160d021c20d46216b1ebfe352bc153a37f2a6` |
