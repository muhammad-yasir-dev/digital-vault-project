const axios = require('axios');

const CRYPTO_SERVICE_URL = process.env.CRYPTO_SERVICE_URL || 'http://127.0.0.1:7000';

// Split a secret into N shares, M required to reconstruct
const splitSecret = async (secretBytes, threshold, totalShares) => {
  const res = await axios.post(`${CRYPTO_SERVICE_URL}/split`, {
    secret: Array.from(secretBytes),
    threshold,
    shares: totalShares
  });
  return res.data.shares; // array of arrays (byte arrays)
};

// Reconstruct secret from collected shares
const reconstructSecret = async (sharesArray) => {
  const res = await axios.post(`${CRYPTO_SERVICE_URL}/reconstruct`, {
    shares: sharesArray
  });
  return res.data.secret; // byte array
};

module.exports = { splitSecret, reconstructSecret };