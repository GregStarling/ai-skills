import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

// Every version of each retired skill that this repository published, as the git tree id of
// its folder. To check one: git rev-parse <commit>:skills/<name>
const published = {
  delegate: [
    'cb065031bedd24e36003ee10d1d8a496a303579d',
    'f6a9a3cd09749a8961c6e05849e6e31b5a7fb9ba',
    'a3d762fe08a962ecb1e1a002d0b30114013d4d3a',
    '5ea1d22f73ea5d78cdab2f65f71790b810af467e',
    'd69a367ada6e07394d0a42a40586afce62cd00fb',
    'eba3f092f17c6b63ce3f692303554f519adaac4d',
    '0c6743bb4eced05ce9bd326c84aad0d9e58be0ba',
    '2d7f6c2b3497ae8ffc4071bcf814321e1ef05c38',
    '523511f41f02ead64144eb6b52f914b50bb61d93',
    '21afcdbe8b013793fbdaca855f07f24f8ea72c0d',
    'f41adbb0f05fae0c0f7a820372f31df7a203aa16',
    '49d9cd3a534a3633e40185538b074905fd097c86',
    '2e5fb5c04fdd72621adfd3791a834653227b7439',
    '02d51680f27102337cd3575d5e6ed58c6e7da31a',
    '6d7edeca08fbb0356270e34941bdc0d48e60d483',
    'e10a8b800191a799dd494c0917164b86b2ed5f2e',
    'fe43919d9efd672ff08ee31a591617098372d114',
    '5a3e25365951e536456c3b161b79f58b43ddaa14',
    'a9c9abfed696590546f0185aaaf25668ef445807',
    '929752954310655538e6b41a19ffb80cbf7f9d8d',
    'b680bebd267dd3f8b1d9067825bceeb1fbd8e5ee',
    'd5f8a4c8cffd5b6e85b76718c2b0438e48d4c8ba',
    'ff64c8eedf5e651232d06d9200ebff607b6aed5c',
    '9b822c90106cc18e1f14657caf16590cfa0f4971',
    '2ca10d8c51c95b178767fcc43dfc4d269e0b1274',
    '0407c1be727de78649d2d2d76baf6f3565f4c212',
    '4a2385e88cdabfc8afa9a9dffaee2957365cbf31',
    'c4494ee22974981145d36e85cc549d048d217cfb',
    'cff34d27dedbe37843256ff20bf05076f6aead62',
    '682fece50ac44bfa95563027332dde367449f16d',
    '3e3bda1679cda46f77b122d9420ebc507355b0e4',
    'd19522b567ea3fe6072444db798ddc5bdc87d30e',
    '94958ad13bb33d96ae6290494d12efe3e50f4cb3',
    'a822c664f14ed88ef905edc5342ba051f5866872',
    '4d5f9f7587d1018addfc8e8d257db18116bf3750',
    '3da3b671e2aa8364a49021d9703365840a68d9a4',
    '48c8cbd86d27fa4c3bfcc823db3d965949435e51',
    '766d16a99025424dcddefe71484dc763f2219577',
  ],
  'refresh-models': [
    'c806532944b403d28d530df664a705d2855f2f6e',
    'dfb351086bcce07ea9c9a0047d846beb98069d2c',
    '14d546173cc9c6434b9346ca9f46e2d2e9623c10',
    '5e3a1f4d4a1787f6ea737bd94fd932e559e296c6',
    '07e6647862638b1f6d9a5e2fd4d7e03385557d91',
    '7dcf71277b7f921a094fddc588f848f56adbed27',
    '2a2c03cfebc82c488269561289515d97d29f665c',
    'e99306fd1b48a231f16782295b63b81d235cb468',
    '7b8d11e8ca8c285e9ae5645266240ba8e00db5f1',
    '06fa77dbee426a61b28d2d507cf52527b1ad38a8',
  ],
  impact: [
    'fbed1898b2169487483f22b73f35d17df32e9231',
    'ff9320c1b1c0a4780a135a52c9486e059e903d86',
    'e117fc916616c2d7bbbb25f246feb5f760281f2b',
    'e9291fc278d4d482d8a6b18a6e06ac677898681b',
  ],
};

export const retired = Object.keys(published);

const gitHash = (type, content) =>
  createHash('sha1').update(`${type} ${content.length}\0`).update(content).digest();

// The id git gives this folder, covering every path and byte. Published copies hold only
// plain files and folders, so anything else, such as a link, is refused and never followed.
async function treeId(directory) {
  const entries = (await readdir(directory, { withFileTypes: true }))
    .map(entry => ({ entry, order: entry.isDirectory() ? `${entry.name}/` : entry.name }))
    .sort((a, b) => (a.order < b.order ? -1 : 1));
  const parts = [];
  for (const { entry } of entries) {
    const path = join(directory, entry.name);
    if (!entry.isDirectory() && !entry.isFile()) throw new Error(`${path} is not a plain file or folder.`);
    parts.push(Buffer.from(`${entry.isDirectory() ? '40000' : '100644'} ${entry.name}\0`),
      entry.isDirectory() ? await treeId(path) : gitHash('blob', await readFile(path)));
  }
  return gitHash('tree', Buffer.concat(parts));
}

// True only for an unedited published copy. Anything unreadable is not recognizably ours.
export async function isPublishedCopy(name, directory) {
  try {
    return published[name].includes((await treeId(directory)).toString('hex'));
  } catch {
    return false;
  }
}
