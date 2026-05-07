/**
 * In-memory Auction store — replaces Mongoose/MongoDB.
 * Data persists for the lifetime of the backend process.
 */

const auctions = new Map(); // key: contractAddress (lowercase)

let idCounter = 1;

function makeId() { return `auction_${idCounter++}`; }

const Auction = {
  findOne: (query) => {
    const addr = query.contractAddress?.toLowerCase?.();
    if (addr) return Promise.resolve(auctions.get(addr) ?? null);
    // fallback: scan
    for (const a of auctions.values()) {
      if (Object.entries(query).every(([k, v]) => a[k] == v)) return Promise.resolve(a);
    }
    return Promise.resolve(null);
  },

  find: (query = {}) => {
    const results = [];
    for (const a of auctions.values()) {
      if (Object.entries(query).every(([k, v]) => a[k] == v)) results.push(a);
    }
    const chainable = {
      _data: results,
      sort: (s) => {
        // basic sort support
        const [key, dir] = Object.entries(s)[0] ?? ['createdAt', -1];
        chainable._data.sort((a, b) => dir === -1 ? (b[key] > a[key] ? 1 : -1) : (a[key] > b[key] ? 1 : -1));
        return chainable;
      },
      limit: (n) => { chainable._data = chainable._data.slice(0, n); return chainable; },
      skip: (n) => { chainable._data = chainable._data.slice(n); return chainable; },
      lean: () => chainable,
      then: (res, rej) => Promise.resolve(chainable._data).then(res, rej),
    };
    return chainable;
  },

  countDocuments: (query = {}) => {
    let count = 0;
    for (const a of auctions.values()) {
      if (Object.entries(query).every(([k, v]) => a[k] == v)) count++;
    }
    return Promise.resolve(count);
  },

  findOneAndUpdate: (query, update, opts = {}) => {
    const addr = query.contractAddress?.toLowerCase?.();
    let doc = addr ? auctions.get(addr) : null;
    const flat = update.$set ?? update;
    if (doc) {
      Object.assign(doc, flat, { updatedAt: new Date() });
    } else if (opts.upsert) {
      const newAddr = (flat.contractAddress || addr || makeId()).toLowerCase();
      doc = {
        _id: makeId(),
        contractAddress: newAddr,
        assetName: '', auctionType: 'DUTCH', creator: '', status: 'ACTIVE',
        assetURI: '', assetImage: '', ipfsHash: '', factoryId: 0, metadata: {},
        createdAt: new Date(), updatedAt: new Date(),
        ...flat,
      };
      doc.contractAddress = doc.contractAddress.toLowerCase();
      auctions.set(doc.contractAddress, doc);
    }
    return Promise.resolve(opts.new !== false ? doc : null);
  },

  create: (data) => {
    const addr = (data.contractAddress || makeId()).toLowerCase();
    const doc = {
      _id: makeId(),
      status: 'ACTIVE', assetURI: '', assetImage: '', ipfsHash: '', factoryId: 0, metadata: {},
      createdAt: new Date(), updatedAt: new Date(),
      ...data,
      contractAddress: addr,
    };
    auctions.set(addr, doc);
    return Promise.resolve(doc);
  },
};

export default Auction;
