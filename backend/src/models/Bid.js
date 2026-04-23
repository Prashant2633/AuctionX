/**
 * In-memory Bid store — replaces Mongoose/MongoDB.
 * Data persists for the lifetime of the backend process.
 */

const bids = []; // simple array, indexed on demand
let idCounter = 1;

const Bid = {
  find: (query = {}) => {
    const results = bids.filter(b =>
      Object.entries(query).every(([k, v]) => b[k] == v)
    );
    const chainable = {
      _data: results,
      sort: (s) => {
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
    const count = bids.filter(b =>
      Object.entries(query).every(([k, v]) => b[k] == v)
    ).length;
    return Promise.resolve(count);
  },

  create: (data) => {
    const doc = {
      _id: `bid_${idCounter++}`,
      phase: '', metadata: {},
      createdAt: new Date(), updatedAt: new Date(),
      ...data,
      auctionAddress: (data.auctionAddress || '').toLowerCase(),
      bidder: (data.bidder || '').toLowerCase(),
    };
    bids.push(doc);
    return Promise.resolve(doc);
  },
};

export default Bid;
