/**
 * In-memory User store — replaces Mongoose/MongoDB.
 * Data persists for the lifetime of the backend process only.
 */

const ADMIN_ADDRESS = '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266'; // Hardhat Account #0

const users = new Map(); // key: walletAddress (lowercase)

function makeDoc(addr, role, nonce) {
  return {
    walletAddress: addr,
    role,
    nonce,
    createdAt: new Date(),
    updatedAt: new Date(),
    // Mimic Mongoose's .save() so auth.js works without modification
    save() {
      this.updatedAt = new Date();
      users.set(this.walletAddress, this);
      return Promise.resolve(this);
    },
  };
}

const User = {
  findOne: ({ walletAddress }) => {
    const addr = (walletAddress || '').toLowerCase();
    return Promise.resolve(users.get(addr) ?? null);
  },

  findOneAndUpdate: ({ walletAddress }, update, opts = {}) => {
    const addr = (walletAddress || '').toLowerCase();
    const existing = users.get(addr);
    const flat = update.$set ?? update;
    if (existing) {
      Object.assign(existing, flat, { updatedAt: new Date() });
      return Promise.resolve(opts.new !== false ? existing : null);
    } else if (opts.upsert) {
      const role = addr === ADMIN_ADDRESS ? 'admin' : 'user';
      const doc = makeDoc(addr, flat.role ?? role, flat.nonce ?? null);
      Object.assign(doc, flat);
      users.set(addr, doc);
      return Promise.resolve(doc);
    }
    return Promise.resolve(null);
  },

  create: (data) => {
    const addr = (data.walletAddress || '').toLowerCase();
    const role = data.role ?? (addr === ADMIN_ADDRESS ? 'admin' : 'user');
    const doc = makeDoc(addr, role, data.nonce ?? null);
    users.set(addr, doc);
    return Promise.resolve(doc);
  },
};

export default User;
