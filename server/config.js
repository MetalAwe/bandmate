const dotenv = require('dotenv');

dotenv.config();

// Signs and verifies login tokens. There is deliberately no default:
// a known fallback would let anyone forge a token for any user.
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error(
    'JWT_SECRET is not set. Add it to server/.env, for example:\n' +
    '  JWT_SECRET=<output of: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))">'
  );
  process.exit(1);
}

module.exports = { JWT_SECRET };
